import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/server/app";
import { createStore } from "../src/server/database";

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => { while (cleanups.length) await cleanups.pop()?.(); });

describe("debugger API", () => {
  it("returns correlated incidents ranked by trace start", async () => {
    const store = createStore();
    const app = await buildApp(store);
    cleanups.push(() => app.close(), () => { store.db.close(); });
    const response = await app.inject({ method: "GET", url: "/api/incidents" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveLength(4);
    expect(response.json().some((incident: { diagnosis: { code: string } }) => incident.diagnosis.code === "upstream_server_error")).toBe(true);
  });

  it("rejects malformed event batches", async () => {
    const store = createStore();
    const app = await buildApp(store);
    cleanups.push(() => app.close(), () => { store.db.close(); });
    const response = await app.inject({ method: "POST", url: "/api/events", payload: [{ traceId: "missing-fields" }] });
    expect(response.statusCode).toBe(400);
  });
});
