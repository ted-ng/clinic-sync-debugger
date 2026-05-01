import type { SyncEvent } from "../domain/types.js";

const event = (
  traceId: string,
  clinicId: string,
  clinicName: string,
  integration: string,
  offsetSeconds: number,
  source: SyncEvent["source"],
  action: string,
  outcome: SyncEvent["outcome"],
  options: Partial<SyncEvent> = {}
): SyncEvent => ({
  id: `${traceId}-${offsetSeconds}-${action}`,
  traceId,
  clinicId,
  clinicName,
  integration,
  occurredAt: new Date(Date.UTC(2026, 5, 10, 9, 41, 58 + offsetSeconds)).toISOString(),
  source,
  action,
  outcome,
  durationMs: options.durationMs ?? 240,
  message: options.message ?? `${action} ${outcome}`,
  metadata: options.metadata ?? {},
  statusCode: options.statusCode,
  attempt: options.attempt
});

const upstreamFailure = (
  traceId: string,
  clinicId: string,
  clinicName: string,
  integration: string
): SyncEvent[] => [
  event(traceId, clinicId, clinicName, integration, 0, "api", "appointment.created", "success", { statusCode: 201, durationMs: 182 }),
  event(traceId, clinicId, clinicName, integration, 1, "worker", "sync.queued", "success", { durationMs: 12 }),
  event(traceId, clinicId, clinicName, integration, 2, "webhook", "delivery.failed", "failed", {
    statusCode: 500, attempt: 1, durationMs: 879, message: "Database temporarily unavailable", metadata: { requestId: "req_7d2f9b3a" }
  }),
  event(traceId, clinicId, clinicName, integration, 7, "webhook", "retry.scheduled", "scheduled", { attempt: 2, durationMs: 4 }),
  event(traceId, clinicId, clinicName, integration, 8, "webhook", "delivery.failed", "failed", {
    statusCode: 500, attempt: 2, durationMs: 643, message: "Database temporarily unavailable"
  }),
  event(traceId, clinicId, clinicName, integration, 18, "webhook", "delivery.failed", "failed", {
    statusCode: 500, attempt: 3, durationMs: 612, message: "Database temporarily unavailable"
  }),
  event(traceId, clinicId, clinicName, integration, 38, "webhook", "delivery.failed", "failed", {
    statusCode: 500, attempt: 4, durationMs: 598, message: "Database temporarily unavailable"
  }),
  event(traceId, clinicId, clinicName, integration, 68, "webhook", "delivery.failed", "failed", {
    statusCode: 500, attempt: 5, durationMs: 601, message: "Database temporarily unavailable"
  }),
  event(traceId, clinicId, clinicName, integration, 69, "worker", "delivery.exhausted", "failed", {
    attempt: 5, durationMs: 22, message: "Retry policy exhausted"
  })
];

export const seedEvents: SyncEvent[] = [
  ...upstreamFailure("trace-northfield-001", "clinic-001", "Northfield Animal Hospital", "PawTrack → PetDesk"),
  ...[
    event("trace-lakeside-002", "clinic-002", "Lakeside Veterinary Clinic", "VetSuite → Pets Portal", 500, "api", "token.refresh", "failed", { statusCode: 401, message: "Access token expired" }),
    event("trace-lakeside-002", "clinic-002", "Lakeside Veterinary Clinic", "VetSuite → Pets Portal", 501, "worker", "sync.paused", "failed", { message: "Authentication required" })
  ],
  ...[
    event("trace-greenfield-003", "clinic-003", "Greenfield Veterinary Center", "PawTrack → Booking Hub", 800, "api", "availability.read", "success", { statusCode: 200 }),
    event("trace-greenfield-003", "clinic-003", "Greenfield Veterinary Center", "PawTrack → Booking Hub", 801, "worker", "sync.completed", "success")
  ],
  ...[
    event("trace-bayview-004", "clinic-004", "Bayview Animal Hospital", "VetSuite → Reminder Cloud", 1000, "webhook", "delivery.failed", "failed", { statusCode: 429, attempt: 1, message: "Rate limit exceeded" }),
    event("trace-bayview-004", "clinic-004", "Bayview Animal Hospital", "VetSuite → Reminder Cloud", 1010, "webhook", "delivery.failed", "failed", { statusCode: 429, attempt: 2, message: "Rate limit exceeded" })
  ]
];
