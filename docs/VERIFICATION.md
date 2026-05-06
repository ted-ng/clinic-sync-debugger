# Verification report

Verified locally on June 10, 2026 with Node.js `v20.20.2`, npm `10.8.2`, and Chromium `148.0.7778.96`.

## Acceptance criteria

| Requirement | Evidence | Result |
| --- | --- | --- |
| Ingest API, webhook, and synchronization logs | Validated `POST /api/events` and seeded event store | Pass |
| Correlate related events | Trace-indexed SQLite reads and ordered incident builder | Pass |
| Identify likely failures | Deterministic rules for 5xx, auth, rate limit, and safe fallback | Pass |
| Provide diagnosis evidence | Confidence, evidence, ruled-out causes, and next checks | Pass |
| Generate technical report | Incident-derived technical report and sample artifact | Pass |
| Generate customer-safe report | Redaction-focused unit and E2E assertions | Pass |
| Responsive React UI | Desktop `1440x1000` and mobile `390x844` screenshots | Pass |
| CI, license, ignore rules, and operational docs | `.github/workflows/ci.yml`, `LICENSE`, `.gitignore`, README and operations guide | Pass |

## Exact command results

### Complete suite

```text
$ npm run verify
lint: exit 0
typecheck: exit 0
Vitest: 2 files passed, 5 tests passed
Vite production build: 1,580 modules transformed
Web bundle: 202.02 kB JavaScript (63.74 kB gzip), 6.87 kB CSS (2.18 kB gzip)
API build: 12.66 kB ESM bundle with source map
Playwright: 1 Chromium test passed in 10.6s
overall exit: 0
```

### Dependency and privacy audit

```text
$ npm audit --audit-level=moderate
found 0 vulnerabilities

$ rg <credential and private-key patterns>
No credential-like values found.

$ find <forbidden local artifacts>
No forbidden artifacts found.

$ rg <prohibited branding and tooling terms>
No prohibited branding or tooling terms found in repository content.
```

`gitleaks` was not installed in the local environment, so the secret audit used explicit private-key, GitHub token, API-key, client-secret, cloud-key, and password assignment patterns.

### Screenshot evidence

```text
$ npm run evidence:screenshots
Wrote screenshots to docs/screenshots
exit: 0
```

- Desktop: `1440x1000`
- Mobile: `390x844` viewport, full-page capture

## Browser workflow QA

Flow: open incidents → select Northfield Animal Hospital → inspect the correlated trace and diagnosis → switch to customer update → copy the report.

- Page URL and title matched the intended application.
- The DOM contained incident filters, timeline, diagnosis evidence, alternatives, and reports.
- No framework error overlay appeared.
- Browser console contained no warnings or errors.
- The selected trace showed five HTTP `500` failures and retry exhaustion.
- The customer update omitted raw request IDs and internal response detail.
- Clipboard success feedback was confirmed; a deterministic denied-permission message is also implemented.

## Visual fidelity ledger

| Comparison point | Concept target | Rendered result |
| --- | --- | --- |
| Information architecture | Incidents, trace, diagnosis, and report on one screen | Preserved |
| Timeline anatomy | Source-specific events and highlighted failures | Preserved |
| Palette | Navy rail, white workspace, coral failures, source colors | Preserved |
| Typography | Compact operational console | Preserved with system and monospace stacks |
| Diagnosis evidence | Confidence, evidence, ruled-out causes, next checks | Preserved |
| Mobile behavior | Complete investigation remains readable | Preserved as stacked sections |

No material visual mismatches remain. The implementation omits non-functional settings and export menus from the concept to keep the repository focused on the verified investigation workflow.

## Residual risk

- Safari and Firefox were not exercised.
- Live event streaming, tenant authorization, and long-term retention are outside this vertical slice.
- Diagnostic confidence values are rule metadata, not measured production accuracy.
