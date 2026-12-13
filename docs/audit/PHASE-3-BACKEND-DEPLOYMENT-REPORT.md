# Phase 3 — Backend Deployment Readiness Report

**Status: PREPARED, NOT DEPLOYED**

**Assessment date:** 2026-12-13
**Target provider:** Render (operator setup documented; no service created)

## Executive summary

The backend now explicitly binds to `0.0.0.0`, pins Node.js to `24.24.0`,
and uses explicit CORS method/header allowlists. Render setup, environment,
security, testing, and rollback runbooks are documented. Backend tests,
typecheck, lint, build, and a local no-database HTTP smoke test pass.

**Production deployment remains blocked.** No Render service/account
authorization, approved paid plan, production Atlas URI/user/network access,
Admin or Portfolio domains, or verified ingress proxy-hop count were available.
No live provider or database verification was attempted. The current changes
are on an audit branch and are uncommitted; the GitHub default branch is
`main`. Do not deploy the current checkout.

## Work completed

- Reviewed Phase 1 security/deployment evidence, Phase 2 database guides, and
  backend runtime, environment validation, CORS, routes, health/readiness,
  authentication, BFF requests, rate limits, and package scripts.
- Added explicit `0.0.0.0` binding required for Render public web services.
- Pinned Render's current Node runtime in root `.node-version` to `24.24.0`;
  this satisfies the documented Mongoose 9 minimum of Node 20.19+.
- Made CORS methods, allowed headers, and disabled credentials explicit;
  added tests for approved preflight behavior and rejected origins.
- Created:
  - [Backend deployment runbook](../deployment/backend-deployment.md)
  - [Environment variables](../deployment/environment-variables.md)
  - [Security checklist](../deployment/security-checklist.md)
  - [Production testing plan](../deployment/production-testing.md)
  - [Rollback plan](../deployment/rollback-plan.md)
- Did not add `render.yaml`: service plan, region, production origins, Atlas
  network path, and deployment approval remain unresolved. Dashboard setup
  avoids selecting a paid service plan implicitly.

## Validation evidence

| Check | Result |
|---|---|
| `npm run backend:test` | Passed: 75 tests, 0 failures |
| `npm run backend:typecheck` | Passed |
| `npm run backend:lint` | Passed |
| `npm run backend:build` | Passed |
| Local toolchain | Node.js `24.21.0`, npm `12.2.0`; Render's pinned `24.24.0` was not installed locally |
| Local `/api/v1/health` | `200`, `UP` |
| Local `/api/v1/health/ready` | `503`, `DATABASE_UNAVAILABLE` as expected with MongoDB explicitly unset |
| Local `/api/v1/version` | `200` |
| Live Render/Atlas checks | Not performed |
| Production deployment or URL | None |

The local smoke test used the built server with `MONGODB_URI` unset and a
temporary local port; it did not read or connect to a production database.

## Required decisions and blockers

1. **Render access and spending approval:** no authorized Render dashboard
   access was available. Render Free instances are not appropriate for
   production. The lowest paid listed compute is $7/month; no plan was bought
   or selected.
2. **Atlas production setup:** no production URI, database user, project,
   allowlist, backup status, or restore evidence was available. No connection,
   seed, index apply, or write was performed.
3. **Origins and region:** production Admin/Portfolio domains and a Render
   region were not supplied. Render lists Singapore as its nearest region to
   India, but audience distribution/latency has not been measured.
4. **Proxy trust:** `TRUST_PROXY_HOPS` must be set to the observed Render
   ingress chain. Do not guess. Additionally, current BFFs do not forward a
   verified end-user IP, so backend per-IP contact/public quotas can aggregate
   traffic from a BFF egress address rather than enforce per-visitor limits.
5. **Branch readiness:** GitHub reports `main` as the default branch. The
   current checkout is `audit/phase-1-security-and-readiness` with
   uncommitted Phase 1/2/3 work. Review and merge approved changes before
   connecting production auto-deploy.
6. **Database indexes/admin:** inspect the actual Atlas state with the
   read-only commands first. Production index creation, TTL retention changes,
   or first-admin provisioning require explicit target/operator approval.

## Cost estimate

Render's published compute pricing checked 2026-12-13:

| Candidate | USD/month | Approx. INR/month |
|---|---:|---:|
| 0.5 CPU / 512 MB | $7 | ₹647 |
| 1 CPU / 2 GB | $25 | ₹2,311 |

Conversion uses Frankfurter's 2026-12-11 quote, ₹92.42/USD, rounded to the
nearest rupee. The Render Hobby workspace is $0 plus compute. The 512 MB
candidate is not load-validated; these are compute-only estimates, not an
approved plan or full production total. Atlas is additional and cannot be
estimated without region/tier selection. Taxes, bandwidth, backup/storage,
optional providers, domain, and dedicated-IP fees are excluded. Dedicated IPs
require a Pro workspace ($25/month) plus an additional fee.

## Phase 4 readiness

**Backend code and operational documentation are prepared for a reviewed
staging deployment. Production/Phase 4 integration is not ready until the
blockers above are resolved and a real Render service passes readiness,
Atlas validation, and the production smoke tests.** No production URL or live
success is claimed.
