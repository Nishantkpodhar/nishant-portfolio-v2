# Admin Dashboard architecture — Phases 6–7

## Application boundary

`apps/admin` is a separate Next.js App Router application. Its protected UI is
under `/admin`; `/admin/login` is the unauthenticated sign-in page and `/`
redirects to `/admin`. The app uses the existing backend API contracts and
never connects to MongoDB.

The content modules remain Overview, About, Skills, Experiences, Projects,
Messages, Settings, and Media. The Admin API client calls only the
same-origin BFF routes under `/admin/api/v1/admin/*` and never uses the public
portfolio endpoints for writes.

## Authentication architecture

1. The login form sends email/password to the same-origin
   `/admin/api/v1/auth/login` Route Handler.
2. The BFF validates the method, request origin, bounded JSON body, and route,
   then forwards the request server-to-server to backend
   `/api/v1/auth/login`.
3. The backend validates the request, rate limits attempts, checks the
   normalized email and bcrypt password hash, creates a MongoDB session, and
   returns user identity plus HttpOnly `Set-Cookie` headers.
4. The BFF returns only the safe user identity in JSON and forwards the cookie
   headers. Access/refresh token values are never returned to browser
   JavaScript.
5. Before rendering dashboard content, the protected Server Component layout
   reads the HttpOnly access cookie and calls backend `/api/v1/auth/me` with
   `cache: "no-store"`. Missing/invalid sessions redirect to `/admin/login`;
   backend outages render a safe unavailable state without admin content.
6. Every Admin API BFF request forwards only the access cookie. The backend
   verifies JWT signature/expiry, the persisted session, and active account
   status before accessing `/api/v1/admin/*`.

The browser uses no localStorage/sessionStorage token storage. The access
cookie uses `HttpOnly`, `SameSite=Lax`, `Secure` in production, no `Domain`,
and `Path=/admin`. The refresh cookie has the same protections and the narrower
`Path=/admin/api/v1/auth`. Both cookies have explicit expiration. These paths
allow Server Components to protect the `/admin` page tree while restricting
refresh credentials to auth BFF routes.

All state-changing requests require a same-origin `Origin` check in the Admin
BFF and an exact allowlist match against backend `CORS_ORIGINS`. `SameSite=Lax`
is defense-in-depth, not the only CSRF control. Backend auth and admin
responses use `Cache-Control: no-store`.

## Backend session and account lifecycle

- Passwords use bcrypt cost 12; accepted passwords are at least 12 characters
  and at most 72 UTF-8 bytes.
- There is no public registration, default account, or user-management API.
- `npm run backend:admin:create` is an interactive one-time CLI. It requires a
  MongoDB URI and signing secret, verifies the first-admin constraint, and
  reads the password without terminal echo. A unique partial index on the
  bootstrap marker also prevents concurrent duplicate first-admin creation.
- `npm run backend:admin:disable -- --email admin@example.com` disables an
  account and revokes all persisted refresh sessions.
- Access tokens are HS256 JWTs with a 15-minute default lifetime. Every
  protected request also checks the session and user in MongoDB, so logout,
  expiry, revocation, and account disablement invalidate access.
- Refresh tokens are opaque 256-bit random credentials. Only SHA-256 hashes
  are stored in the `AuthSession` collection. Refresh rotates the token
  atomically; reuse of a previous token revokes the session. Sessions have a
  seven-day absolute expiry and a TTL index.
- Production backend startup requires both `AUTH_ACCESS_TOKEN_SECRET` (at
  least 32 bytes) and `MONGODB_URI`.
- No roles are introduced; every provisioned account is an administrator.

The Phase 5 `X-Admin-API-Key` mechanism, environment variables, BFF key
injection, status endpoint, and production locked state have been removed.

## Rate limiting and deployment

Backend login is limited to 5 requests per 15 minutes per backend-observed IP;
refresh is limited to 30 per minute. Authenticated Admin API traffic is limited
to 120 requests per minute per user. Atomic MongoDB counters aggregate across
Backend instances and fail closed when unavailable. Configure the exact
`TRUST_PROXY_HOPS` value for the deployed topology; do not trust arbitrary
forwarded headers. Production must use HTTPS and configure the Admin origin in
`CORS_ORIGINS`. Keep the JWT secret and MongoDB URI in server-side secret
management; do not put them in `NEXT_PUBLIC_*` variables.

The Admin BFF uses `BACKEND_API_BASE_URL` as a server-only origin, restricts
route resources/actions/query keys, scopes Settings to `portfolio-ui`, caps
request/response bodies at 1 MB, and normalizes backend failures without
exposing stacks or connection details. Admin list/API calls use `no-store`.

## API and content behavior

Authentication endpoints: `POST /api/v1/auth/login`,
`POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, and
`GET /api/v1/auth/me`. Admin resources stay under `/api/v1/admin`; CRUD,
publishing, localization, and response contracts are unchanged.

All localized content editors expose independent tabs for `en`, `hi`, `de`,
`fr`, and `es`. Missing locale data is displayed as blank, never filled from
English. Zod validates all locale entries and required fields before requests;
the backend remains authoritative.

Create calls omit lifecycle fields and rely on the backend draft default.
Ordinary updates on published records create staged changes. Republish applies
them explicitly. Publish, republish, unpublish, archive, save/restore as draft,
and delete actions require confirmation. Public reads remain protected by the
backend's `findPublished()` queries and serializers.

The Overview obtains counts from existing paginated admin list endpoints. The
backend has no aggregate activity endpoint, so it does not fabricate a recent
activity feed. The Media Library uses the authenticated media signing,
confirmation, listing, detail, and deletion endpoints documented in
[`media-architecture.md`](./media-architecture.md). Project and About image
fields select existing verified image URLs; localized editing and staged
publication behavior remain unchanged.

## Validation and known limitations

Automated tests cover login validation/API paths, session refresh retries,
cookie-only BFF forwarding, origin restrictions, path and payload allowlists,
token-field filtering, bcrypt hashing, bootstrap restrictions, session
rotation/reuse/logout/expiry, disabled accounts, admin route protection,
rate limiting, and production configuration requirements. Database-backed
session persistence still needs verification against a configured MongoDB
deployment; ordinary tests use repository fakes and do not require Atlas.

Live MongoDB index creation and readiness behavior still require deployment
verification.
The first-admin bootstrap is intentionally one-time; recover a lost
administrator through a separately controlled database-operator procedure.
