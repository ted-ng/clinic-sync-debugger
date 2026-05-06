# Operations

## Health and startup

`GET /health` should return HTTP `200` with `service: clinic-sync-debugger`. Startup creates `data/debugger.sqlite` unless `DATABASE_PATH` points elsewhere.

## Investigation workflow

1. Identify the affected clinic and approximate incident window.
2. Open the correlated trace and verify event ordering.
3. Compare the diagnosis evidence with the raw timeline.
4. Review ruled-out alternatives before escalation.
5. Use the technical report for engineering or partner escalation.
6. Use the customer update only after confirming its scope matches the affected records.

## Common failure modes

### No incident appears after ingestion

- Confirm every event has the same intended `traceId`.
- Check the `POST /api/events` response for validation issues.
- Verify timestamps use ISO 8601 format.

### Diagnosis says insufficient evidence

This is an intentional safe fallback. Collect provider status codes, response bodies, retry attempts, and the terminal worker state before extending a rule.

### Clipboard action is denied

The UI reports the denied permission and leaves selectable report text visible. Copy manually or grant clipboard permission in the browser.

## Recovery

For the disposable demonstration only:

```bash
rm -f data/debugger.sqlite*
npm run seed
```

## Observability and privacy

Fastify emits structured request logs. Trace IDs are the primary correlation key. Avoid logging credentials, authorization headers, full customer payloads, or unredacted provider responses. A real deployment should apply redaction before both persistence and logging.
