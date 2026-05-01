import type { Diagnosis, Incident, SyncEvent } from "./types.js";

const sortEvents = (events: SyncEvent[]) =>
  [...events].sort((left, right) => left.occurredAt.localeCompare(right.occurredAt));

export const diagnose = (events: SyncEvent[]): Diagnosis => {
  const ordered = sortEvents(events);
  const failures = ordered.filter((event) => event.outcome === "failed");
  const serverErrors = failures.filter((event) => (event.statusCode ?? 0) >= 500);
  const authErrors = failures.filter((event) => event.statusCode === 401 || event.statusCode === 403);
  const rateLimits = failures.filter((event) => event.statusCode === 429);
  const exhausted = ordered.some((event) => event.action === "delivery.exhausted");
  const maxAttempt = Math.max(0, ...ordered.map((event) => event.attempt ?? 0));

  if (serverErrors.length >= 3 && exhausted) {
    return {
      code: "upstream_server_error",
      title: "Persistent upstream server errors",
      confidence: 94,
      summary: `${serverErrors.length} HTTP 5xx responses exhausted the configured delivery retries.`,
      evidence: [
        `${serverErrors.length} failed webhook responses returned HTTP ${serverErrors[0]?.statusCode ?? "5xx"}.`,
        `Failures continued through attempt ${maxAttempt}.`,
        `The final worker event marked delivery as exhausted.`,
        `Response evidence: ${serverErrors[0]?.message ?? "No response body captured."}`
      ],
      ruledOut: [
        "Authentication failure: no 401 or 403 response",
        "Invalid payload: upstream returned 5xx rather than 4xx",
        "Network outage: the upstream service returned HTTP responses"
      ],
      nextChecks: [
        "Check the upstream provider status page.",
        "Share the trace and request ID with the integration partner.",
        "Replay the failed delivery after the upstream service recovers."
      ]
    };
  }
  if (authErrors.length) {
    return {
      code: "credentials_rejected",
      title: "Integration credentials rejected",
      confidence: 98,
      summary: "The external API rejected the configured credentials.",
      evidence: authErrors.map((event) => `${event.action} returned HTTP ${event.statusCode}.`),
      ruledOut: ["Payload validation: authentication failed before processing"],
      nextChecks: ["Confirm credential rotation history.", "Reconnect the clinic integration.", "Retry a read-only API request."]
    };
  }
  if (rateLimits.length) {
    return {
      code: "rate_limited",
      title: "Upstream rate limit exceeded",
      confidence: 96,
      summary: "Requests were throttled by the integration partner.",
      evidence: rateLimits.map((event) => `${event.action} returned HTTP 429 on attempt ${event.attempt ?? 1}.`),
      ruledOut: ["Authentication failure: the provider accepted the credentials"],
      nextChecks: ["Inspect Retry-After values.", "Reduce concurrency.", "Confirm partner quota."]
    };
  }
  return {
    code: "insufficient_evidence",
    title: "No single cause established",
    confidence: 45,
    summary: "The trace does not contain enough consistent evidence for a high-confidence diagnosis.",
    evidence: failures.length ? failures.map((event) => event.message) : ["No failed events were recorded."],
    ruledOut: [],
    nextChecks: ["Collect the raw provider response.", "Confirm timestamps and trace propagation.", "Reproduce with debug logging enabled."]
  };
};

export const buildIncident = (events: SyncEvent[]): Incident => {
  if (!events.length) throw new Error("Cannot build an incident without events");
  const ordered = sortEvents(events);
  const first = ordered[0]!;
  const last = ordered.at(-1)!;
  const diagnosis = diagnose(ordered);
  const failed = ordered.filter((event) => event.outcome === "failed").length;
  const severity = failed >= 4 ? "high" : failed ? "medium" : "low";
  const status = failed ? "open" : "resolved";
  const technicalReport = [
    `Incident: ${diagnosis.title}`,
    `Trace: ${first.traceId}`,
    `Clinic: ${first.clinicName}`,
    `Integration: ${first.integration}`,
    `Window: ${first.occurredAt} to ${last.occurredAt}`,
    `Diagnosis (${diagnosis.confidence}%): ${diagnosis.summary}`,
    "",
    "Evidence:",
    ...diagnosis.evidence.map((item) => `- ${item}`),
    "",
    "Recommended checks:",
    ...diagnosis.nextChecks.map((item) => `- ${item}`)
  ].join("\n");
  const customerReport = failed
    ? `We identified delayed ${first.integration} updates for ${first.clinicName}. The receiving service returned repeated errors, and our automatic retries completed without delivering the update. No action is required from clinic staff right now. We are monitoring recovery and can replay the affected update once the receiving service is available.`
    : `The ${first.integration} connection for ${first.clinicName} is operating normally. We found no failed delivery events in the reviewed trace.`;
  return {
    traceId: first.traceId,
    clinicId: first.clinicId,
    clinicName: first.clinicName,
    integration: first.integration,
    startedAt: first.occurredAt,
    endedAt: last.occurredAt,
    severity,
    status,
    events: ordered,
    diagnosis,
    technicalReport,
    customerReport
  };
};
