# Test Execution Report

## Date and environment

- Date: 2026-12-02
- Runtime: Node.js `v24.21.0`, npm `12.2.0`
- Environment: local workspace; tests use offline fixtures/mocks
- No live database, Cloudinary, Resend, production endpoint, or browser E2E was
  used. No database writes or external provider calls were made.

## Execution summary

| Result | Count |
|---|---:|
| Automated test functions passed | 109 |
| Automated test functions failed | 0 |
| Automated test functions skipped/cancelled | 0 |
| Test functions added | 0 |
| Existing test functions extended with an assertion | 1 |

The 109 passing test functions are the existing workspace suites, not a claim
that all 238 proposed checklist scenarios were executed. The checklist
coverage and unverified scenarios are recorded in [TEST_CASES.md](./TEST_CASES.md).

| Requested checklist scenario status | Count |
|---|---:|
| PASS (offline automated evidence; not necessarily live end-to-end) | 120 |
| FAIL | 0 |
| BLOCKED | 40 |
| NOT IMPLEMENTED | 78 |
| **Total requested scenarios** | **238** |

| Workspace | Tests | Result |
|---|---:|---|
| Backend | 55 | PASS |
| Admin | 38 | PASS |
| Portfolio | 16 | PASS |
| **Total** | **109** | **PASS** |

The backend mounted-API test was extended to verify status and the complete
response shape of `GET /api/v1/version`; the backend suite remained 55 test
functions and passed after the change.

## Coverage

Measured using Node.js's built-in test coverage reporter:

| Workspace | Line coverage | Branch coverage | Function coverage |
|---|---:|---:|---:|
| Backend | 86.83% | 77.35% | 66.88% |
| Admin | 74.33% | 72.61% | 74.62% |
| Portfolio | 95.60% | 84.07% | 94.78% |

These are instrumentation results over source files loaded by the current
test suites. They are not a coverage target, do not imply E2E coverage, and
were printed to the terminal rather than saved as HTML/LCOV artifacts. Notable
under-tested areas include backend auth repository/provider adapters and
visitor analytics branches, Admin shell/editor/media interactions, and
unexecuted live-service paths.

## Typecheck, lint, and build

| Workspace | Typecheck | Lint | Production build |
|---|---|---|---|
| Backend | PASS | PASS | PASS |
| Admin | PASS | PASS | PASS |
| Portfolio | PASS | PASS | PASS |

Executed commands:

```sh
npm run backend:typecheck
npm run backend:lint
npm run backend:build
npm run admin:typecheck
npm run admin:lint
npm run admin:build
npm run typecheck --workspace=@nishant-portfolio/portfolio
npm run lint --workspace=@nishant-portfolio/portfolio
npm run build --workspace=@nishant-portfolio/portfolio
```

The Next.js builds completed successfully. No new build warning was recorded
as a failure.

## Bugs discovered and changes

- Coverage showed the backend version handler had no exercised endpoint path.
  Added assertions for HTTP 200 and the complete configured version response
  to the existing mounted-API test in
  [`apps/backend/src/api.test.ts`](../apps/backend/src/api.test.ts).
- No implementation defect was reproduced by the executed tests.
- No production behavior was changed.

## Blocked and unverified checks

- MongoDB connection, persistence, index creation, reconnection, real bootstrap,
  and seed behavior against an isolated test database: **BLOCKED / NOT RUN**.
- Live Cloudinary uploads/deletions and Resend delivery: **BLOCKED / NOT RUN**.
- Browser E2E, mobile/desktop layout, hydration/console checks, actual
  authenticated Admin UI sessions, and visual locale switching: **BLOCKED /
  NOT RUN**; no configured E2E runner or isolated services are available in
  the workspace scripts.
- Production startup, deployment configuration, deployed health checks, and
  generated-client-bundle secret scanning: **NOT RUN**.
- AI chatbot scenarios: **NOT IMPLEMENTED**; no chatbot source or dependency
  was found.

## Security findings and remaining risks

The initial audit identified process-local rate limits, liveness-only health,
and manual analytics retention. The follow-up hardening and its remaining live
deployment verification are summarized below. This audit did not conduct a
penetration test or independently verify production controls.

No Critical or High application issue was found in the executed offline test
run; that statement does not include dependency advisories. This is not a
security certification. Live integration and deployment risks remain until
the release prerequisites in
[`deployment/production-readiness.md`](./deployment/production-readiness.md)
and [`releases/phase-8-release-checklist.md`](./releases/phase-8-release-checklist.md)
are completed.

## Revalidation on 2026-12-13

The three workspace test suites were rerun with the repository scripts:

| Workspace | Tests passed | Failed |
|---|---:|---:|
| Backend | 55 | 0 |
| Admin | 38 | 0 |
| Portfolio | 16 | 0 |
| **Total** | **109** | **0** |

All three workspaces also passed typecheck, lint, and production build. The
first Portfolio typecheck encountered a stale generated `.next/types` route
entry for an already-removed empty source page; rebuilding regenerated the
route types, after which typecheck and lint passed. No source code or
dependency files were changed for this revalidation.

`npm audit --workspaces --include-workspace-root` exited nonzero and reported
two Critical findings in the transitive MongoDB driver locked at `6.20.0`
under Mongoose `8.24.11`. See the current
[security overview](./security/security-overview.md). No dependency upgrade
was made because dependency changes are outside this documentation audit.

No live MongoDB diagnostic, seed apply, admin bootstrap, Cloudinary operation,
Resend delivery, production deployment, or browser E2E was performed.

## Recommended next steps

1. Provision a dedicated isolated MongoDB test database and add persistence
   integration tests without using the developer database.
2. Expand tests for auth repository/provider failure branches, analytics
   lifecycle/filtering and Admin error/loading/interaction branches.
3. Decide whether to add a browser E2E framework; if approved, add it as a
   direct development dependency and build tests around isolated test data.
4. Perform production configuration checks and bundle secret scanning in CI.
5. Verify the Render proxy hop count, Portfolio BFF client-IP path, TTL index
   creation, and readiness monitoring before production.

## Phase 1 dependency remediation revalidation

The backend dependency was updated from Mongoose `8.24.11` / MongoDB driver
`6.20.0` to Mongoose `9.13.4` / driver `7.9.1`. Mongoose 9 type changes and
deprecated update return options were migrated; model validation tests now use
the asynchronous validation API.

Post-upgrade results on 2026-12-13:

- Portfolio: 16/16 tests, typecheck, lint, and production build passed.
- Admin: 38/38 tests, typecheck, lint, and production build passed.
- Backend: 55/55 tests, typecheck, lint, and production build passed.
- `npm audit --workspaces --include-workspace-root`: zero vulnerabilities.
- No live database, provider, or deployment validation was performed.

## Follow-up hardening revalidation

The follow-up implementation adds MongoDB-backed rate limits, explicit proxy
trust configuration, analytics TTL indexes, and database readiness. The full
workspace validation was rerun after these changes:

| Workspace | Tests passed | Failed | Typecheck | Lint | Production build |
|---|---:|---:|---|---|---|
| Backend | 67 | 0 | PASS | PASS | PASS |
| Admin | 38 | 0 | PASS | PASS | PASS |
| Portfolio | 18 | 0 | PASS | PASS | PASS |
| **Total** | **123** | **0** | **PASS** | **PASS** | **PASS** |

`npm audit --workspaces --include-workspace-root` reports zero vulnerabilities.
Focused coverage verifies the configured quotas, HMAC-obscured counter keys,
concurrent increments through an atomic fake, logical expiry/reset, fail-closed
store errors, `Retry-After`, trusted/untrusted XFF behavior, TTL index scope,
and readiness/liveness response contracts. No live MongoDB counter-pipeline
concurrency, TTL monitor timing, Render proxy chain, or provider/deployment
verification was performed; the in-memory fake is not a substitute for those
integration checks.
