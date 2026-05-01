import cors from "@fastify/cors";
import staticPlugin from "@fastify/static";
import Fastify from "fastify";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import type { SyncEvent } from "../domain/types.js";
import type { DebuggerStore } from "./database.js";
import { createStore } from "./database.js";

const eventSchema = z.object({
  id: z.string().min(1),
  traceId: z.string().min(1),
  clinicId: z.string().min(1),
  clinicName: z.string().min(1),
  integration: z.string().min(1),
  occurredAt: z.iso.datetime(),
  source: z.enum(["api", "webhook", "worker"]),
  action: z.string().min(1),
  outcome: z.enum(["success", "failed", "scheduled"]),
  statusCode: z.number().int().optional(),
  durationMs: z.number().nonnegative(),
  attempt: z.number().int().positive().optional(),
  message: z.string(),
  metadata: z.record(z.string(), z.union([z.string(), z.number()]))
});

export const buildApp = async (store: DebuggerStore = createStore()) => {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });
  await app.register(cors, { origin: true });
  app.get("/health", async () => ({ status: "ok", service: "clinic-sync-debugger" }));
  app.get("/api/incidents", async () => store.listIncidents());
  app.get<{ Params: { traceId: string } }>("/api/incidents/:traceId", async (request, reply) =>
    store.getIncident(request.params.traceId) ?? reply.code(404).send({ message: "Trace not found" })
  );
  app.post("/api/events", async (request, reply) => {
    const parsed = z.array(eventSchema).min(1).safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ message: "Invalid event batch", issues: parsed.error.issues });
    return store.ingest(parsed.data as SyncEvent[]);
  });
  app.post("/api/reset", async () => {
    store.reset();
    return { status: "reset" };
  });
  const webRoot = resolve(process.cwd(), "dist/web");
  if (existsSync(webRoot)) {
    await app.register(staticPlugin, { root: webRoot });
    app.setNotFoundHandler((request, reply) => request.raw.url?.startsWith("/api/")
      ? reply.code(404).send({ message: "Not found" })
      : reply.sendFile("index.html"));
  }
  return app;
};
