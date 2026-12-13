# Admin production security

The checks below are source-code findings, not a live penetration test or
production security certification.

## Existing controls

| Area | Source behavior | Production evidence |
| --- | --- | --- |
| Passwords | bcrypt cost 12; bootstrap password 12–128 chars and ≤72 UTF-8 bytes; hashes are `select: false`. | No live account tested. |
| Access tokens | HS256 JWT with fixed issuer/audience, subject/session ID, expiry; secret required in production. | Secret and deployed configuration unavailable. |
| Refresh/session | Opaque refresh token; DB stores hash; rotation/reuse detection; session revocation and expiry. | Atlas/session indexes unavailable. |
| Cookies | HttpOnly, SameSite=Lax, Secure in production, scoped paths; tokens are not returned in JSON. | No deployed HTTPS origin to inspect. |
| CSRF/origins | Same-origin Admin BFF checks plus exact trusted-origin check for backend unsafe methods. | Production Admin origin not supplied. |
| Authorization | Backend authentication middleware protects Admin API, before Admin rate limit and origin checks. | No production protected-route test. |
| Input validation | Strict Zod schemas, model validation, bounded pagination/body/query allowlists; public API projects published fields only. | Local tests only. |
| Rate limits | Mongo-backed atomic buckets: login 5/15m/IP; refresh 30/min/IP; Admin 120/min/admin; public API 100/min/IP; contact 5/hour/IP. Protected/auth rate-limit store failures fail closed; public reads use the configured fail-open policy. | MongoDB and proxy chain not verified. |
| Uploads | Authenticated signed upload; format/extension/size limits; backend verifies Cloudinary metadata; referenced media cannot be deleted. | Cloudinary not configured. |
| Logging | Error responses/logs avoid password, token, body, and stack details in reviewed paths. | Provider log access/retention not reviewed. |

## Required production configuration

The backend production parser requires:

- `MONGODB_URI` and a verified `MONGODB_DB_NAME`.
- `AUTH_ACCESS_TOKEN_SECRET` of at least 32 characters/bytes as enforced by
  the config/service.
- Exact HTTPS `CORS_ORIGINS`, including the Admin origin.
- `TRUST_PROXY_HOPS` explicitly set to the observed Render ingress chain.

Cloudinary values are required only to activate media; `GEOIP_DATABASE_PATH`
is optional for location enrichment. Resend values belong to the Portfolio
server, not the backend or browser.

## Gaps and evidence limits

- User documents have `active`/`disabled` status but no role field. The system
  is currently single-bootstrap-admin; any active User accepted by backend
  auth is treated as an Admin. Add no non-admin users until RBAC exists.
- No password change/reset flow or recovery command exists.
- `TRUST_PROXY_HOPS` and the BFF-to-backend client-IP chain are unverified;
  per-IP limits may not represent the original visitor.
- No Vercel/Render/Atlas/Cloudinary/Resend configuration or external secret
  scan was verified. Local ignored `.env` files were not opened.
- No production auth, CSRF, CORS, security-header, cookie, or upload request
  was made. Do not weaken controls or infer a pass from unit tests.

