# Security overview

## Trust boundaries

- The Portfolio and Admin are separate Next.js applications. Admin writes go
  through the Admin server-side BFF to the Express API; browser code does not
  connect to MongoDB.
- Public content reads are limited to published About, Skills, Experiences,
  Projects, and the `portfolio-ui` setting. The API selects one locale and
  omits identifiers, publication state, and staged changes.
- Cloudinary signing credentials and the MongoDB URI belong only in the
  backend's secret manager. The Cloudinary API secret must never be exposed in
  either Next.js application.

## Implemented controls

- Passwords use bcrypt hashing. HS256 access tokens have short lifetimes and
  are checked against persisted sessions and active users. Refresh tokens are
  random, rotated, persisted only as SHA-256 hashes, and revoked on reuse.
- Session cookies are host-only, HttpOnly, SameSite=Lax, Secure in production,
  and path-scoped. The Admin BFF allowlists upstream routes, forwards only
  required cookies, validates request origins, and filters auth response data.
- Admin mutations require exact allowed origins at both the BFF and backend.
  Production backend configuration rejects non-HTTPS CORS origins, and the
  production Admin/Portfolio servers reject insecure backend URLs. Backend
  CORS methods and request headers are explicit, and credentialed cross-origin
  requests are disabled.
- Zod validates API and environment input. Mongo query fields, sort keys, and
  filters are allowlisted; user search text is escaped before regex use.
- Helmet protects the Express API. Request logs omit query strings and error
  messages; application error responses do not include stack traces.
- Media uploads use short-lived signed intents, generated public IDs, strict
  MIME/extension/size rules, authoritative Cloudinary metadata checks, and
  reference checks before deletion.
- Contact input is capped at 16 KiB, validated before delivery, HTML-escaped
  for email content, and provider logs include only an error type.

## Findings and operational limits

The initial `npm audit --workspaces --include-workspace-root` on 2026-12-13
found advisories in MongoDB Node.js driver `6.20.0`, transitive through
Mongoose `8.24.11`. Mongoose was upgraded to `9.13.4`, which resolves driver
`7.9.1`; the current audit reports zero vulnerabilities. The three reviewed
advisories concern SRV validation redirecting database traffic, timeout
handling exposing another user's database reply, and OIDC environment
confusion exposing human-callback bearer tokens:
[GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c),
[GHSA-77w5-j825-v4qm](https://github.com/advisories/GHSA-77w5-j825-v4qm), and
[GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).
Applicability of the original driver findings depended on connection and
authentication configuration. The compatibility review covered Mongoose 9's
documented breaking changes; the codebase's update return options and query
filter types were migrated, and all workspace checks passed after the upgrade.
No database schema or API contract was intentionally changed.

| Severity | Finding | Affected location | Release action |
|---|---|---|---|
| Resolved (P0) | The prior lockfile resolved MongoDB driver `6.20.0` through Mongoose `8.24.11`, which was affected by the advisories above. | `apps/backend/package.json`; `package-lock.json` | Upgraded to Mongoose `9.13.4` / MongoDB driver `7.9.1`; `npm audit` reports zero vulnerabilities and all workspace validations pass. |
| Resolved (P1) | Contact, public API, login, and authenticated Admin API limits previously used process-local storage. | `apps/backend/src/services/rate-limit.store.ts`; `apps/backend/src/middlewares/rate-limit.middleware.ts` | Replaced with atomic MongoDB counters keyed by HMAC hashes; quotas are 5/15m login, 5/hour contact, 100/min public API per observed IP, and 120/min Admin API per user. Login/refresh/contact/Admin fail closed; public read limit fails open. BFF visitors may share its backend-visible source IP until the trusted chain is verified. |
| Resolved (P2) | `/api/v1/health` was liveness-only and could return HTTP 200 without a usable database. | `apps/backend/src/routes/health.routes.ts` | Preserved liveness and added `/api/v1/health/ready` with MongoDB readiness. |
| Resolved (P2) | Analytics records had no TTL retention policy. | `apps/backend/src/models/page-view.model.ts`; `apps/backend/src/models/visitor-session.model.ts` | PageView expires 90 days after creation and VisitorSession 90 days after last activity. No TTL was added to Message or CMS content. |
| Operational prerequisite | Render/proxy hop count and the Portfolio BFF client-IP path are deployment-specific and have not been verified against live topology. | `TRUST_PROXY_HOPS`; `apps/portfolio/src/app/api/contact/route.ts` | Set only the exact verified proxy-hop count; do not trust arbitrary XFF or assume backend-observed IP equals the end visitor. |
| Informational | This audit uses source review, offline tests/builds, and npm advisory data; it is not a penetration test or live-provider/database verification. | Audit scope and offline test suites | Complete isolated end-to-end testing and consider an independent security assessment before production. |

No application-level Critical/High exploit path was reproduced. The original
dependency finding is remediated and verified. The runtime MongoDB URI and DNS
configuration, live database behavior, and production deployment were not
inspected or tested; no penetration test was performed.

## Production requirements

- Use HTTPS for all public sites and server-to-server backend URLs.
- Set exact production Admin origins in backend `CORS_ORIGINS`; production
  rejects HTTP origins.
- Provide strong backend-only `AUTH_ACCESS_TOKEN_SECRET` and `MONGODB_URI`
  through the deployment platform's secret manager.
- Keep Cloudinary and Resend credentials server-side. Scan CI artifacts and
  deployment bundles for accidental environment injection.
- Configure and verify the exact `TRUST_PROXY_HOPS` value before production;
  database-backed limits aggregate across replicas but may see the Portfolio
  BFF as the client.
- Configure backups, alerts, log retention, credential rotation, and a tested
  rollback procedure.
