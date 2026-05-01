import { describe, expect, it } from "vitest";
import { buildIncident, diagnose } from "../src/domain/diagnose";
import { seedEvents } from "../src/server/fixtures";

describe("diagnostic rules", () => {
  it("identifies exhausted upstream 5xx retries with evidence", () => {
    const events = seedEvents.filter((event) => event.traceId === "trace-northfield-001");
    const result = diagnose(events);
    expect(result.code).toBe("upstream_server_error");
    expect(result.confidence).toBeGreaterThan(90);
    expect(result.evidence.join(" ")).toContain("attempt 5");
  });

  it("classifies rejected credentials separately", () => {
    const events = seedEvents.filter((event) => event.traceId === "trace-lakeside-002");
    expect(diagnose(events).code).toBe("credentials_rejected");
  });

  it("produces customer-safe language without raw identifiers", () => {
    const events = seedEvents.filter((event) => event.traceId === "trace-northfield-001");
    const incident = buildIncident(events);
    expect(incident.customerReport).not.toContain("req_");
    expect(incident.customerReport).not.toContain("HTTP 500");
    expect(incident.technicalReport).toContain("Trace:");
  });
});
