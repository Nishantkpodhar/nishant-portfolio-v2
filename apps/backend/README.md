# Portfolio Backend

Express and TypeScript API workspace for the portfolio. It includes versioned
health/version endpoints, MongoDB/Mongoose content models, authenticated admin
CRUD and publishing APIs, and published-only public read APIs.

## Requirements

- Node.js 20.19 or newer (required by Mongoose 9)
- npm 12 (use the root lockfile)

## Setup and commands

From the repository root:

```sh
cp apps/backend/.env.example apps/backend/.env
npm install
npm run backend:dev
```

The API listens on port `4000` by default. Available root commands:

```sh
npm run backend:dev
npm run backend:typecheck
npm run backend:lint
npm run backend:build
npm run backend:start
npm run backend:test
npm run backend:db:check
npm run backend:db:indexes
npm run backend:admin:status
npm run backend:seed -- --dry-run
```

`backend:start` runs the compiled build; run `backend:build` first.
`backend:db:check` requires a configured `MONGODB_URI` and performs only
database reads: it checks the selected database, model registration, readable
collections, collection/index inventory, TTL index and Date-field definitions,
Admin collection availability, and active Admin count. Optional
`--check-duplicates` and `--check-ttl-fields` flags perform bounded read-only
checks; values are not printed. It disables Mongoose automatic collection and
index creation for this process, does not print the URI or raw database
errors, and exits nonzero if a collection/index is missing or a check fails.
Empty/uninitialized collections are reported as partial rather than created.
`backend:db:indexes` prints a read-only index plan by default. Applying indexes
requires `--apply --confirm-database <name>` matching `MONGODB_DB_NAME`;
missing TTL indexes also require `--allow-ttl-indexes`. Unique-index duplicate
checks and TTL Date-field checks run before creation. See
[`docs/database/validation.md`](../../docs/database/validation.md).
`backend:admin:status` is a read-only check that reports the selected database,
whether the Admin collection exists, and the number of active Admin accounts.
It does not print user fields, hashes, tokens, or connection details.
The seed command defaults to dry-run. For a fresh database, the explicit
apply command is:

```sh
npm run backend:seed -- --apply --confirm-database nishant_portfolio --allow-ttl-indexes
```

`--allow-ttl-indexes` is required when the target is missing TTL indexes
because existing documents may expire.
Apply requires an exact explicit database confirmation, stops on conflicts,
preflights missing unique indexes, creates schema indexes for all 12 models,
and inserts only missing draft records. The dry run compares the planned
records against the configured database using reads only; it reports inserts,
unchanged records, and conflicts without creating collections or indexes.
Create the first administrator with `npm run backend:admin:create`. At the first
prompt, enter exactly `CREATE`; the email and display-name prompts follow. The
password and confirmation are read without echo, and the CLI verifies the
active Admin record after insertion before reporting success. Passwords must
be at least 12 characters and at most 72 UTF-8 bytes. There is no default
account or password. Disable an account with
`npm run backend:admin:disable -- --email admin@example.com`.
For local development only, reset an existing bootstrap Admin password with
`npm run backend:admin:password-reset`. It requires `NODE_ENV=development`,
an explicit `MONGODB_DB_NAME`, and interactive confirmation; it revokes that
account's active sessions. Verify `MONGODB_URI` targets the intended local
database before running it. Production mode is refused.

## Configuration

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test`, or `production`. |
| `PORT` | `4000` | HTTP port from 1 through 65535. |
| `APP_NAME` | `nishant-portfolio-backend` | Public application name returned by the version endpoint. |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:3001` | Comma-separated allowed origins. Browser mutations require an exact allowed `Origin`; production requires HTTPS origins and the deployed Admin origin. CORS methods and request headers are explicit; credentialed cross-origin requests are disabled. |
| `TRUST_PROXY_HOPS` | unset | Required in production. Exact integer count of trusted reverse-proxy hops (1–10); confirm the Render/backend topology before setting. Never set Express trust proxy to `true`. |
| `MONGODB_URI` | unset/blank | Optional `mongodb://` or `mongodb+srv://` connection string in development. Required in production for persisted authentication sessions. |
| `MONGODB_DB_NAME` | unset | Optional app-connection database override; otherwise the URI database path is used. Index/seed apply requires it explicitly. Local migration target: `nishant_portfolio`. |
| `AUTH_ACCESS_TOKEN_SECRET` | unset/blank | Random signing secret of at least 32 bytes. Required for auth endpoints; mandatory in production. Generate with `openssl rand -base64 48`. |
| `AUTH_ACCESS_TOKEN_TTL_SECONDS` | `900` | Access-token lifetime, 300–3600 seconds. |
| `AUTH_REFRESH_TOKEN_TTL_DAYS` | `7` | Absolute refresh-session lifetime, 1–90 days. |
| `AUTH_ACCESS_COOKIE_PATH` | `/admin` | Host-only access-cookie path, scoped to the Admin UI and BFF. |
| `AUTH_REFRESH_COOKIE_PATH` | `/admin/api/v1/auth` | Host-only refresh-cookie path, restricted to authentication BFF routes. |
| `CLOUDINARY_CLOUD_NAME` | unset | Cloudinary cloud name; required only for media upload/deletion. |
| `CLOUDINARY_API_KEY` | unset | Cloudinary API key; required only for media upload/deletion. |
| `CLOUDINARY_API_SECRET` | unset | Server-only Cloudinary secret; never expose it to Admin or portfolio clients. |
| `CLOUDINARY_FOLDER` | `portfolio-media` | Allowed Cloudinary asset folder. |
| `GEOIP_DATABASE_PATH` | unset | Optional local MaxMind City database for coarse location enrichment. No external GeoIP lookup is used and raw request IPs are not stored. |

Configuration is validated at startup with Zod. Invalid configuration stops
startup and reports invalid variable names without printing values. Local
`.env` files are ignored by Git; `.env.example` contains placeholders only.
Do not log or commit `MONGODB_URI`; URL-encode special characters in credentials.
Leave it blank for offline development, or replace the example format with your
private Atlas connection string.
Without an Atlas URI, liveness/version endpoints remain available and
database-backed readiness/features are unavailable. Authentication and admin
APIs cannot be used without MongoDB and a configured signing secret.

## Foundation API

### `GET /api/v1/health`

```json
{
  "success": true,
  "message": "Backend is healthy",
  "data": {
    "status": "UP"
  }
}
```

### `GET /api/v1/version`

Returns the configured application name, API version (`v1`), and runtime
environment. It does not expose credentials or other environment values.

## CMS APIs

Admin CRUD APIs are mounted under `/api/v1/admin` for About, Skills,
Experiences, Projects, Messages, Settings, and Media metadata. Every admin
request requires a valid authenticated session. Collection routes support
pagination, allowlisted sorting, search, and resource-specific filters. No
public user-registration or user-management endpoints are exposed.

Authentication endpoints:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Validate email/password and issue HttpOnly session cookies. |
| `POST` | `/api/v1/auth/refresh` | Rotate the opaque refresh token and issue a new short-lived access cookie. |
| `POST` | `/api/v1/auth/logout` | Revoke the current refresh session and clear both cookies. |
| `GET` | `/api/v1/auth/me` | Return the active authenticated admin identity. |

Tokens are never returned in JSON. The Admin Next.js BFF forwards cookies to
these backend endpoints and relays `Set-Cookie` headers to the browser. The
access cookie is HttpOnly, SameSite=Lax, Secure in production, and scoped to
`/admin`; the refresh cookie is similarly protected and scoped to
`/admin/api/v1/auth`. Mutating requests require an allowed `Origin`.

The public, read-only portfolio endpoints are mounted under `/api/v1/public`.
They accept a `language_id` query parameter (`en`, `hi`, `de`, `fr`, or `es`):

- `GET /about?language_id=en`
- `GET /skills?language_id=en&page=1&limit=50`
- `GET /experiences?language_id=en&page=1&limit=50`
- `GET /projects?language_id=en&page=1&limit=50`
- `GET /settings?language_id=en&page=1&limit=50`

### Contact persistence and visitor analytics

`POST /api/v1/public/contact` accepts the validated contact fields and a valid
UUID `Idempotency-Key` header. The backend normalizes the email and persists
the Message before returning success; retries with the same key do not create
another record. New messages have status `new`; the protected Admin Messages
API supports `new`, legacy `unread`, `read`, `replied`, and `archived` states.
Date filters use inclusive UTC calendar dates (`from` and `to` together);
search text is escaped before it is used in MongoDB.

`POST /api/v1/public/analytics/page-view` accepts event, visitor, and session
UUIDs, a path without query/hash, page title, optional referrer, and locale. It
is used only after visitor opt-in. The backend stores coarse browser/OS/device
metadata, a normalized referrer origin, and optional offline MaxMind location
attributes. Raw IP addresses and full user-agent strings are not persisted.
Authenticated Admin reporting is available at
`GET /api/v1/admin/analytics/overview` with date range, country/device filters,
and pagination. PageView records expire 90 days after creation; VisitorSession
records expire 90 days after their last activity. MongoDB's TTL monitor removes
expired analytics documents asynchronously. Messages and CMS content have no
TTL index and are never deleted by this policy.

Portfolio `POST /api/contact` forwards to backend persistence first. Resend
configuration is optional and is used only for a best-effort notification
after a successful database write. MongoDB-backed atomic fixed-window limits
apply per backend-observed IP: public API 100/minute, contact 5/hour, login
5/15 minutes, and authenticated Admin API 120/minute per user. Responses
include `Retry-After` when limited. Login/refresh, contact, and Admin API
limits fail closed if MongoDB rate limiting is unavailable; public read limits
fail open. Because contact reaches the Backend through the Portfolio BFF,
the backend-observed IP may be the BFF egress address shared by its visitors.
Do not forward arbitrary client-supplied `X-Forwarded-For`; verify the
complete proxy chain before enabling any client-IP forwarding. Optional local
GeoIP lookup failure does not block contact or analytics writes.

Localized CMS documents store `translations` as an array of objects, each
with a `language_id` and that language's fields. Public responses select one
exact matching entry and include its `language_id`; a missing or duplicate
translation fails closed rather than falling back to English. Responses
contain only published content and allowlisted portfolio fields; MongoDB
internals, staged edits, messages, and user data are excluded. The public
Settings endpoint only exposes the `portfolio-ui` key.

See [`docs/architecture/backend-api-v1.md`](../../docs/architecture/backend-api-v1.md)
for method/path tables, request/response examples, errors, lifecycle actions,
and security limitations.

## Publishing workflow

New content is always a draft. `PATCH` updates drafts, while edits to published
records are staged in `pendingChanges`; the live fields are unchanged until
`POST /:id/republish`. Explicit `publish`, `unpublish`, `archive`, and `draft`
actions manage visibility. Public queries use the Phase 2 `findPublished()`
helper, so drafts and archived records are excluded at query time.

## Authentication and admin security

Passwords are hashed with bcrypt cost 12 and must be at least 12 characters
(maximum 72 UTF-8 bytes, the bcrypt input limit). There is no public
registration or default account. The interactive one-time bootstrap CLI
requires a database, signing secret, and hidden terminal password entry. A
unique partial index prevents a second bootstrap admin; account disabling
revokes all refresh sessions. A development-only password-recovery CLI changes
the existing password and revokes active sessions; no production recovery
workflow is available.

Access tokens are signed HS256 JWTs with a 15-minute default lifetime and are
checked against the persisted session and active account on every admin
request. Refresh credentials are opaque random tokens; MongoDB stores only
their SHA-256 hashes. Refresh rotation detects reuse and revokes the session.
Sessions have a seven-day absolute expiry and a TTL index.

Login requests are limited to 5 per 15 minutes per backend-observed IP;
refresh is limited to 30 per minute. MongoDB stores atomic counters with
HMAC-hashed identities and TTL cleanup. Admin API limits are keyed by the
authenticated user. Configure HTTPS, the exact Admin origin, and the verified
`TRUST_PROXY_HOPS` count in production. Production startup fails unless
`MONGODB_URI`, `AUTH_ACCESS_TOKEN_SECRET`, HTTPS-only `CORS_ORIGINS`, and
nonzero `TRUST_PROXY_HOPS` are configured. `/api/v1/health` remains a liveness
check; `/api/v1/health/ready` returns 503 when MongoDB is unavailable.

The temporary `X-Admin-API-Key` mechanism and its environment variable have
been removed. Admin routes return HTTP 401 without a valid session, HTTP 403
for rejected mutation origins, and HTTP 503 when auth or the database is
unavailable. The public portfolio API remains unauthenticated and read-only.

## Media management

Cloudinary is configured only when a media operation needs it; health,
version, content, and authentication startup do not require Cloudinary
credentials. Copy the placeholders in `apps/backend/.env.example` and set
Cloudinary's cloud name, API key, API secret, and optional folder in the
backend's ignored `.env`.

For account setup, create a Cloudinary account, retrieve the cloud name and
API credentials from the account dashboard, and configure the asset folder
for this application. Keep the API secret in backend-only environment/secret
management; never put it in `NEXT_PUBLIC_*`, Admin, or Portfolio environment
variables. Use HTTPS and a dedicated Cloudinary account/API key for production.

The authenticated Media API is:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/v1/admin/media/upload-signature` | Validate a filename, MIME type, and size; return short-lived signed upload parameters and an upload intent. |
| `POST` | `/api/v1/admin/media/confirm-upload` | Verify the signed intent and fetch authoritative Cloudinary metadata before storing the Media record. |
| `GET` | `/api/v1/admin/media` | Paginated/searchable listing; supports `resourceType=image|raw`. |
| `GET` | `/api/v1/admin/media/:id` | Retrieve Media metadata. |
| `PATCH` | `/api/v1/admin/media/:id` | Update localized alt text only. |
| `DELETE` | `/api/v1/admin/media/:id` | Delete an unreferenced asset from Cloudinary and MongoDB. |

Supported files are JPEG, PNG, and WebP (10 MiB maximum each) and PDF
(20 MiB maximum). The browser uploads directly to Cloudinary with a short-lived
signature; the Cloudinary API secret never leaves the backend. The backend
binds the intent to a generated public ID, configured folder, file name, MIME
type, resource type, and exact byte size. Confirmation queries Cloudinary and
checks those fields, URL, format, dimensions, and upload time before persisting
asset ID, public ID, URL, format, type, size, dimensions, filename, localized
alt text, and upload timestamp. Failed verification attempts remote cleanup.

Deletion is denied if a URL or public ID is referenced by any About, Project,
or Settings translation, including drafts and staged `pendingChanges`; this
prevents breaking current or future content. Cloudinary is deleted before the
metadata record. If the Mongo delete fails, the API reports the partial failure
and a retry treats Cloudinary's `not found` response as already removed.
Legacy metadata without a verified generated Cloudinary public ID cannot be
deleted through this operation. There is no public Media endpoint: public
content responses expose only image URLs already present in published
About/Project/Settings records. Draft and staged edits remain hidden under the
existing publishing contract.

Content create/update operations for About, Projects, and Settings validate
image URLs against Media Library metadata. The Admin Project image and About
card image editors select from verified image records; selecting a file never
publishes content, and edits to published records remain staged until explicit
Republish. Cloudinary and MongoDB live behavior still requires configured
credentials; automated media tests use mocks.
There are no role distinctions: all provisioned accounts are administrators.

Unknown routes and errors return JSON with `success: false`. Invalid JSON
returns HTTP 400. Internal errors are logged without request payloads,
environment values, or stack traces, and responses never contain stack traces
or MongoDB credentials.

## Database models and seed

The Mongoose models are under `src/models/`. Content records require
translations for `en`, `hi`, `de`, `fr`, and `es`, and use `draft`,
`published`, or `archived` lifecycle states. Public content queries should use
the `findPublished()` helper. The current portfolio frontend remains connected
to the published public APIs through a server-side Next.js route; it does not
call admin APIs or connect directly to MongoDB.

The `User` model stores normalized email, display name, bcrypt hash, account
status, bootstrap marker, and authentication timestamps. Refresh sessions are
stored in the `AuthSession` collection; token hashes and expiration/revocation
metadata are persisted, never plaintext refresh credentials.

The seed reads only `apps/portfolio/src/data/portfolio.mock.json`; the public
portfolio runtime no longer imports that file. The source fixture keeps its
original locale-keyed layout and is transformed into the database's
`translations` arrays with `language_id` by the seed builder. Dry-run connects
to the configured database for read-only conflict detection and does not
create collections or indexes. Applying requires explicit `--apply`; it stops
on conflicts, inserts only missing records, leaves existing records untouched,
and creates required indexes before writing. See
[`docs/architecture/database-architecture.md`](../../docs/architecture/database-architecture.md)
for collection shapes, index rationale, migration inventory, and
connection/testing limits.
