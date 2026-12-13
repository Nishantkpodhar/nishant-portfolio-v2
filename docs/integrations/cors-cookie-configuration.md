# CORS and authentication cookies

This section describes the existing BFF architecture. Production origins and
cookie headers have not been verified.

## Actual request paths

- Portfolio page → same-origin Portfolio server route → Backend public API.
- Portfolio contact/analytics browser request → same-origin Portfolio route →
  Backend API.
- Admin browser → same-origin Admin BFF → Backend authenticated API.

The Admin BFF forwards the request's `Origin` to the Backend for protected
state-changing auth/Admin calls. The Backend requires an exact value in
`CORS_ORIGINS`. The BFF separately rejects cross-origin mutations. Browser
pages do not need to make direct cross-origin requests to the Backend.

## Production settings

- Set `CORS_ORIGINS` to exact HTTPS origins actually required by the deployed
  browser clients (at minimum the Admin origin for forwarded Admin mutations).
  Add another origin only if a verified browser path calls the Backend
  directly or forwards it for a trusted mutation.
- Do not use wildcard origins or enable credentialed CORS. Backend CORS uses
  explicit methods/headers and does not allow credentials.
- Keep preflight and allowed headers as implemented: API methods are
  allowlisted; headers include `Content-Type`, `Idempotency-Key`, and
  `X-Analytics-User-Agent`.
- Backend auth unsafe methods reject missing/untrusted `Origin`; CORS and
  trusted-origin checks are separate controls.
- `TRUST_PROXY_HOPS` must match the verified Render ingress chain. Do not
  infer it from DNS or set it to `1` without evidence.

## Cookie model

Backend cookies are `portfolio_access` and `portfolio_refresh`, with
`HttpOnly`, `SameSite=Lax`, `Secure` in production, and short path scopes.
The BFF forwards Backend `Set-Cookie` to the Admin host. No `Domain` attribute
is configured, so cookies remain host-only. The access lifetime defaults to
15 minutes and refresh lifetime to 7 days.

Do not set a parent `Domain` attribute, enable `credentials: true`, or change
SameSite to `None` to work around an origin problem. There is no supported
`COOKIE_DOMAIN` environment variable. Fix the exact host/origin configuration
instead.

## Verification after deployment

Use staging first to check allowed and rejected origins, OPTIONS preflight,
login, cookie flags/host/path/expiry, refresh, browser reload, logout, and
unauthorized access. Use browser devtools without copying cookie values into
logs or reports. Production tests require an approved account and target.

