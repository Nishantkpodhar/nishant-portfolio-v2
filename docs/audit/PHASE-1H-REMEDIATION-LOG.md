# Phase 1H — Remediation Log

| ID | Priority | Finding / evidence | Remediation | Validation / status |
|---|---|---|---|---|
| P1-SEC-001 | P0 Critical | Initial lock resolved MongoDB driver `6.20.0` through Mongoose `8.24.11`; affected by GHSA-qmhq-mh7j-xr7c, GHSA-77w5-j825-v4qm, and GHSA-c5cf-gf4q-92vj. | Upgraded backend to Mongoose `9.13.4` / driver `7.9.1`. Migrated removed `FilterQuery` type usage, Mongoose 9 schema hook typing and update return options; switched model tests to async validation. | `npm audit` zero vulnerabilities; 109 tests pass; all workspaces typecheck, lint, and build. **Resolved.** |
| P1-OPS-001 | P1 | Public contact/analytics and auth limits were process-local; they did not aggregate across replicas. | Added atomic MongoDB fixed-window counters with HMAC-hashed keys. Quotas: login 5/15m/IP; contact 5/hour/IP; public API 100/min/IP; authenticated Admin API 120/min/user. Added `Retry-After`, fail-closed login/refresh/contact/Admin behavior, and explicit `TRUST_PROXY_HOPS`. | Unit/route tests cover concurrent increments, expiry/reset, spoofed XFF chain, quotas, retry headers, and store failure. **Implemented; live proxy topology and MongoDB deployment remain unverified.** |
| P1-DATA-001 | P2 | PageView and VisitorSession retention was manual; no TTL policy was set. | Set TTL to 90 days from PageView `createdAt` and VisitorSession `lastSeenAt`. No TTL on messages or CMS content. | Schema-index tests verify analytics-only retention and counter TTL. Live MongoDB TTL monitor behavior is not tested. **Implemented; target index creation remains operational verification.** |
| P1-HEALTH-001 | P2 | Health endpoint reported liveness, not database readiness. | Preserved `/api/v1/health`; added `/api/v1/health/ready` with MongoDB connectivity status. | Route tests cover ready/not-ready outcomes without changing liveness contract. **Implemented; deployment health-check configuration remains open.** |
| P1-RUNTIME-001 | P2 | Mongoose 9 requires Node.js `20.19.0+`, higher than the previous documented minimum. | Updated root, Backend, Portfolio, and deployment requirement documentation to Node.js `20.19+`. | Confirmed from package metadata; builds pass on Node `24.21.0`. **Resolved.** |

No production data, secrets, or external service state was modified. No
deployment, push, merge, or commit was performed. Remaining operational
prerequisites include verifying the actual Render proxy-hop count, the
Portfolio BFF client-IP path, and TTL-index creation against the target
MongoDB deployment.
