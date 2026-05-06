# Sample technical report

Incident: Persistent upstream server errors
Trace: `trace-northfield-001`
Clinic: Northfield Animal Hospital
Integration: PawTrack → PetDesk
Diagnosis confidence: 94%

Five HTTP `5xx` responses exhausted the configured delivery retries.

## Evidence

- Five failed webhook responses returned HTTP `500`.
- Failures continued through attempt 5.
- The final worker event marked delivery as exhausted.
- Response evidence: `Database temporarily unavailable`.

## Recommended checks

- Check the upstream provider status page.
- Share the trace and request ID with the integration partner.
- Replay the failed delivery after the upstream service recovers.

This report contains synthetic demonstration data only.
