# Admin authentication and authorization

This describes the source implementation. Production cookies, URLs, session
behavior, and account state have not been verified.

## Request flow

1. The browser sends same-origin requests to the Admin Next.js BFF under
   `/admin/api/v1/auth/*` or `/admin/api/v1/admin/*`.
2. The BFF allowlists supported methods, routes, query parameters, JSON
   shapes, and body sizes; it forwards cookies server-to-server to the
   backend.
3. The backend validates login input, rate-limits login, checks the active
   account, and returns only the public user identity in JSON.
4. The backend access and refresh tokens are set as host-only cookies by the
   Admin BFF. Protected pages call the backend session endpoint before loading
   Admin content.

Backend routes are `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`,
`POST /api/v1/auth/logout`, and `GET /api/v1/auth/me`. The Admin protected
layout redirects unauthenticated users to `/admin/login`; an unavailable
backend renders an explicit unavailable state.

## Controls present in source

- Password hashes use bcrypt with cost 12. Bootstrap input requires at least
  12 characters, at most 128 characters and at most 72 UTF-8 bytes.
- Missing-user login performs a dummy bcrypt hash to reduce account-enumeration
  timing differences. Login failures use a generic response.
- Access JWTs use HS256 with an issuer, audience, session ID, subject, and
  configured expiry. The signing secret must be at least 32 characters and
  is checked for at least 32 bytes by the service.
- Refresh tokens are opaque random values; only their SHA-256 hashes are
  stored. Refresh rotates tokens and detects reuse. Sessions are persisted in
  MongoDB, checked on requests, and revoked on logout or account disable.
- Default access lifetime is 15 minutes; refresh lifetime is 7 days. Config
  bounds access TTL to 5–60 minutes and refresh TTL to 1–90 days.
- Cookies are `HttpOnly`, `SameSite=Lax`, path-scoped, and `Secure` in
  production. The access cookie path defaults to `/admin`; the refresh cookie
  path defaults to `/admin/api/v1/auth`.
- Mutating backend auth/Admin requests require an exact trusted `Origin`.
  Admin BFF mutations also compare request origin to the same-origin Admin
  host. CORS credentials are disabled because the BFF forwards cookies.
- Protected routes are checked in the backend, not only in the frontend.
  Admin APIs are `no-store`.

## Authorization limitation

There is no `role` field or role-based permission matrix. The only account
bootstrap path creates one administrator, and no user-management or
self-registration route exists. Backend authorization treats any active User
with a valid session as an Admin. This is a single-admin model, not proof that
authenticated non-admins are denied. Do not introduce non-admin accounts or
multi-user access until role authorization is explicitly designed and tested.

## Not available / not verified

- No password-change/reset UI or production recovery CLI exists. A
  development-only recovery CLI requires explicit database and account
  confirmation and revokes active sessions; it has not been run against a
  database.
- No production account, login, rate limit, cookie, refresh, logout, disabled
  account, or protected-route behavior was tested.
- CSRF/CORS behavior depends on exact production Admin origin configuration,
  which does not exist yet.
- Database-backed rate limits and sessions require Atlas connectivity and
  verified indexes.

Do not weaken origin checks, cookie flags, token validation, or rate limits to
make an unconfigured deployment work.

