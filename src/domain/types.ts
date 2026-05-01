export type EventSource = "api" | "webhook" | "worker";
export type EventOutcome = "success" | "failed" | "scheduled";

export interface SyncEvent {
  id: string;
  traceId: string;
  clinicId: string;
  clinicName: string;
  integration: string;
  occurredAt: string;
  source: EventSource;
  action: string;
  outcome: EventOutcome;
  statusCode?: number;
  durationMs: number;
  attempt?: number;
  message: string;
  metadata: Record<string, string | number>;
}

export interface Diagnosis {
  code: string;
  title: string;
  confidence: number;
  summary: string;
  evidence: string[];
  ruledOut: string[];
  nextChecks: string[];
}

export interface Incident {
  traceId: string;
  clinicId: string;
  clinicName: string;
  integration: string;
  startedAt: string;
  endedAt: string;
  severity: "high" | "medium" | "low";
  status: "open" | "investigating" | "resolved";
  events: SyncEvent[];
  diagnosis: Diagnosis;
  technicalReport: string;
  customerReport: string;
}
