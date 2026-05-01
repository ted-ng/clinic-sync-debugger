import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { buildIncident } from "../domain/diagnose.js";
import type { Incident, SyncEvent } from "../domain/types.js";
import { seedEvents } from "./fixtures.js";

export interface DebuggerStore {
  db: Database.Database;
  reset(): void;
  listIncidents(): Incident[];
  getIncident(traceId: string): Incident | undefined;
  ingest(events: SyncEvent[]): Incident[];
}

export const createStore = (filename = ":memory:"): DebuggerStore => {
  if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true });
  const db = new Database(filename);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS sync_events (
      id TEXT PRIMARY KEY,
      trace_id TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      payload TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sync_events_trace ON sync_events(trace_id, occurred_at);
  `);

  const insert = db.prepare("INSERT OR REPLACE INTO sync_events (id, trace_id, occurred_at, payload) VALUES (?, ?, ?, ?)");
  const ingest = (events: SyncEvent[]) => {
    db.transaction(() => events.forEach((item) => insert.run(item.id, item.traceId, item.occurredAt, JSON.stringify(item))))();
    const traces = [...new Set(events.map((item) => item.traceId))];
    return traces.map((traceId) => getIncident(traceId)).filter((item): item is Incident => Boolean(item));
  };
  const getIncident = (traceId: string) => {
    const rows = db.prepare("SELECT payload FROM sync_events WHERE trace_id = ? ORDER BY occurred_at").all(traceId) as { payload: string }[];
    return rows.length ? buildIncident(rows.map((row) => JSON.parse(row.payload) as SyncEvent)) : undefined;
  };
  const reset = () => {
    db.exec("DELETE FROM sync_events");
    ingest(seedEvents);
  };
  if ((db.prepare("SELECT COUNT(*) AS count FROM sync_events").get() as { count: number }).count === 0) reset();

  return {
    db,
    reset,
    ingest,
    getIncident,
    listIncidents: () => {
      const traces = db.prepare("SELECT trace_id, MIN(occurred_at) AS started FROM sync_events GROUP BY trace_id ORDER BY started DESC").all() as { trace_id: string }[];
      return traces.map((row) => getIncident(row.trace_id)).filter((item): item is Incident => Boolean(item));
    }
  };
};
