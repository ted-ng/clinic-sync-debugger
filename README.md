# Clinic Sync Debugger

An evidence-first investigation tool for failed veterinary integrations. It correlates synthetic API, webhook, retry, and worker logs by trace, applies deterministic diagnostic rules, and produces both technical and customer-safe incident reports.

![Correlated incident and customer report](docs/screenshots/incident-customer-report-desktop.png)

## Problem and user context

Integration failures rarely arrive as one clean error. A support engineer may need to connect the original API write, queued work, webhook attempts, backoff, provider responses, and the final worker state before explaining what happened.

This project turns that data trail into one reviewable incident:

- ingest validated structured events;
- correlate events by trace and order them by timestamp;
- identify likely causes with explicit evidence and ruled-out alternatives;
- keep the raw timeline visible beside the diagnosis;
- generate an engineer-facing report and a customer-safe update from the same facts.

All clinics, providers, identifiers, and log events are synthetic.

## Features

- Deterministic rules for persistent upstream `5xx`, rejected credentials, rate limiting, and insufficient evidence.
- Confidence, evidence, ruled-out causes, and recommended checks for every diagnosis.
- Fastify ingestion and incident APIs backed by SQLite.
- React incident list, severity/source filters, correlated timeline, diagnosis panel, and report tabs.
- Customer-safe wording that omits request IDs, stack detail, and raw provider payloads.
- Clipboard action with permission-aware fallback feedback.
- Structured request logging, health endpoint, seeded reset, and repeatable evidence capture.
- Unit, API integration, and Playwright workflow tests.

## Architecture

```mermaid
flowchart LR
  L[API, webhook, and worker events] --> V[Zod validation]
  V --> DB[(SQLite event store)]
  DB --> C[Trace correlation]
  C --> R[Deterministic diagnosis rules]
  R --> API[Fastify incident API]
  API --> UI[React investigation console]
  R --> T[Technical report]
  R --> S[Customer-safe update]
```

Correlation and diagnosis are framework-independent domain functions. New event sources can use the ingestion contract without changing the UI.

## Data model

Each `sync_events` row stores:

| Field | Meaning |
| --- | --- |
| `id` | Idempotency key for the event. |
| `trace_id` | Correlation key across API, webhook, and worker activity. |
| `occurred_at` | ISO timestamp used for timeline ordering. |
| `payload` | Validated structured event, including clinic, source, outcome, duration, and metadata. |

Incidents and reports are derived from the event trail, so the diagnosis can always be inspected against its source evidence.

## Setup and usage

Requirements: Node.js 20+, npm 10+, and a Chromium runtime for Playwright.

```bash
npm install
npx playwright install chromium
npm run dev
```

Open `http://127.0.0.1:4273`. The API runs on `http://127.0.0.1:4274`.

Useful commands:

```bash
npm run seed
npm test
npm run test:e2e
npm run lint
npm run typecheck
npm run build
npm run verify
npm run evidence:screenshots
```

## API surface

| Method | Route | Behavior |
| --- | --- | --- |
| `GET` | `/health` | Service health and identity. |
| `GET` | `/api/incidents` | All correlated and diagnosed traces. |
| `GET` | `/api/incidents/:traceId` | One incident with timeline and reports. |
| `POST` | `/api/events` | Validate and ingest a batch of structured events. |
| `POST` | `/api/reset` | Restore the seeded scenarios. |

## Seeded scenarios

- Northfield: five upstream HTTP `500` responses followed by retry exhaustion.
- Lakeside: expired credentials rejected with HTTP `401`.
- Greenfield: successful API and worker completion path.
- Bayview: repeated HTTP `429` rate limiting.

## Testing strategy

- `tests/diagnose.test.ts` covers rule selection, evidence, and customer-safe output.
- `tests/api.test.ts` verifies correlation and malformed-ingestion rejection.
- `e2e/investigate.spec.ts` opens the Northfield trace and checks the customer update for safe wording.
- CI runs lint, type-check, unit/integration tests, production build, and Chromium E2E.

## Operational considerations

- Event IDs are inserted with replace semantics to make replayed demo batches idempotent.
- Raw events remain the source of truth; incidents are rebuilt so diagnoses never drift from their evidence.
- Rules intentionally return low-confidence `insufficient_evidence` rather than inventing a cause.
- Real deployments should enforce retention, redact secrets before storage, authenticate ingestion, and separate clinics by tenant.
- A production rules engine should be versioned so reports record which diagnostic policy produced them.

See [OPERATIONS.md](docs/OPERATIONS.md) for investigation and recovery steps.

## Evidence

- [Desktop incident workflow](docs/screenshots/incident-customer-report-desktop.png)
- [Mobile incident workflow](docs/screenshots/incident-customer-report-mobile.png)
- [Sample technical report](docs/sample-technical-report.md)
- [Sample customer update](docs/sample-customer-update.md)
- [Final verification report](docs/VERIFICATION.md)

## Limitations and future work

- Rules cover four focused patterns rather than an open-ended inference system.
- The local demo does not stream events or display live updates.
- There is no authentication, tenant authorization, or retention scheduler.
- Customer-safe language uses deterministic templates; a provider-independent optional LLM layer could propose edits but should never replace evidence or the local fallback.
- Confidence values are rule metadata, not measured production accuracy.

## License

[MIT](LICENSE)
