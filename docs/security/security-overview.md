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
  for email content, and provider logs include only an error type.

## Findings and operational limits

| Severity | Finding | Release action |
|---|---|---|
| Moderate | The public contact endpoint has no application-level rate limiter. Repeated submissions can consume the configured email provider's quota. | Configure and verify an edge/platform rate limit before public release; monitor delivery volume and provider spend. |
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
- Apply platform-level request limits to contact delivery and protect Admin
  login at the edge if running multiple replicas.
- Configure backups, alerts, log retention, credential rotation, and a tested
  rollback procedure.
