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
  production Admin/Portfolio servers reject insecure backend URLs.
- Zod validates API and environment input. Mongo query fields, sort keys, and
  filters are allowlisted; user search text is escaped before regex use.
- Helmet protects the Express API. Request logs omit query strings and error
  messages; application error responses do not include stack traces.
- Media uploads use short-lived signed intents, generated public IDs, strict
  MIME/extension/size rules, authoritative Cloudinary metadata checks, and
  reference checks before deletion.
- Contact input is capped at 16 KiB, validated before delivery, HTML-escaped
  for optional email content, and persisted idempotently before success.
  Resend is optional best-effort notification; provider logs include only an
  error type.
- Visitor analytics is opt-in, respects Do Not Track and Global Privacy
  Control, supports revocation, and sends only random first-party IDs, a
  localized path/title, locale, optional referrer, and user-agent for coarse
  parsing. Raw IP addresses and full user-agent strings are not persisted.
- Analytics location enrichment uses an optional local MaxMind database. No
  external GeoIP provider receives visitor addresses. Analytics has no TTL;
  retention is a manual operational responsibility.

## Findings and operational limits

| Severity | Finding | Release action |
|---|---|---|
| Moderate | Backend contact/page-view rate limits are process-local. Requests proxied by the Portfolio share the backend-visible source address, so the built-in per-IP limit is not a reliable per-visitor abuse control and can throttle legitimate users together. | Configure and verify edge/platform rate limits; monitor contact volume and optional email provider spend. |
| Low | Backend login/refresh rate limits use the process-local memory store. Limits do not aggregate across replicas and reset on restart. | Use a shared rate-limit store or edge controls before running multiple backend instances. |
| Low | `/api/v1/health` is a liveness check and can return HTTP 200 without a usable database. | Configure separate database dependency monitoring/readiness checks; do not treat this route as proof that CMS operations work. |
| Informational | This audit uses static review, offline tests, and builds; it is not a penetration test or a live provider/database verification. | Complete isolated end-to-end testing and consider an independent security assessment before production. |

No Critical or High findings were identified in the reviewed source paths.
`npm audit` reported zero known dependency vulnerabilities during this audit.

## Production requirements

- Use HTTPS for all public sites and server-to-server backend URLs.
- Set exact production Admin origins in backend `CORS_ORIGINS`; production
  rejects HTTP origins.
- Provide strong backend-only `AUTH_ACCESS_TOKEN_SECRET` and `MONGODB_URI`
  through the deployment platform's secret manager.
- Keep Cloudinary and Resend credentials server-side. Scan CI artifacts and
  deployment bundles for accidental environment injection.
- Apply platform-level request limits to contact and analytics ingestion and
  protect Admin login at the edge if running multiple replicas.
- Publish an accurate analytics consent/privacy notice and define a manual
  analytics retention/deletion schedule before enabling production collection.
- Configure backups, alerts, log retention, credential rotation, and a tested
  rollback procedure.
