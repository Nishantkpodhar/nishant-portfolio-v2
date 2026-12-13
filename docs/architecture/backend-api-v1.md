# Backend API v1

Base path: `/api/v1`. All responses are JSON. Success responses use
`{ "success": true, "message": "...", "data": ... }`; errors use
`{ "success": false, "message": "...", "code": "...?" }`. Zod errors include
an `errors` array with field paths and safe validation messages.

## Authentication API

The Admin BFF calls these endpoints server-to-server. Browser JavaScript never
receives access or refresh tokens; successful authentication sets HttpOnly
cookies instead.

| Method | Path | Request | Success |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | `{"email":"admin@example.com","password":"<entered-password>"}` | HTTP 200, user identity, and access/refresh `Set-Cookie` headers. |
| `POST` | `/api/v1/auth/refresh` | Refresh cookie only | HTTP 200, user identity, rotated cookies. |
| `POST` | `/api/v1/auth/logout` | Refresh cookie only | HTTP 200, `data: null`; session revoked and cookies cleared. |
| `GET` | `/api/v1/auth/me` | Access cookie | HTTP 200, current admin identity. |

Login failures always return HTTP 401 with `Invalid email or password`; the
response does not identify whether the account or password was incorrect.
Refresh-token reuse revokes that session. Missing/expired sessions return
HTTP 401. Authentication configuration or database failures return HTTP 503.
Login is limited to 5 requests per 15 minutes per backend-observed IP; refresh
is limited to 30 requests per minute. Public API requests are limited to 100
per minute per backend-observed IP, contact submissions to 5 per hour, and
authenticated Admin API requests to 120 per minute per user. Rate-limited
responses include `Retry-After`. Login, contact, and Admin API limits fail
closed when MongoDB is unavailable; public read limits fail open.

The limits use atomic MongoDB counters with HMAC-hashed identities and TTL
cleanup. The Backend trusts only an explicitly configured proxy hop count via
`TRUST_PROXY_HOPS`; production must set the exact verified topology and never
trust arbitrary `X-Forwarded-For` values. Requests forwarded by the Portfolio
BFF may share its backend-visible source IP unless a verified client-IP
forwarding chain is configured.

`GET /api/v1/health` is liveness-only. `GET /api/v1/health/ready` returns
HTTP 503 until MongoDB is connected.

Cookie names are `portfolio_access` and `portfolio_refresh`. Both are
HttpOnly, SameSite=Lax, host-only, and Secure in production. The access cookie
path is `/admin`; the refresh cookie path is `/admin/api/v1/auth`. Mutating
auth and admin requests require an exact `Origin` match in `CORS_ORIGINS`.

## Admin content API

All routes below are under `/api/v1/admin`. Supported collections:

| Resource | Collection path | Lifecycle |
|---|---|---|
| About | `/about` | Publishable |
| Skills | `/skills` | Publishable |
| Experiences | `/experiences` | Publishable |
| Projects | `/projects` | Publishable |
| Settings | `/settings` | Publishable |
| Media metadata | `/media` | Publishable |
| Messages | `/messages` | Inbox state, not publishable |

`Users` has no admin endpoint. The User model backs administrator
authentication and is managed only through the one-time bootstrap/disable
operator commands; there is no public registration or dashboard user
management.

| Method | Path | Behavior |
|---|---|---|
| `GET` | `/{resource}` | List records. Supports `page` (default 1), `limit` (default 20, max 100), `sortBy`, `sortOrder` (`asc`/`desc`), and supported resource filters (`status`, `language_id`, `slug`, `key`, `resourceType`, `search`). Messages additionally support inclusive UTC `from`/`to` dates. |
| `POST` | `/{resource}` | Create a record. Publishable content is always created as `draft`; Media creation is only available through the verified upload flow below. |
| `GET` | `/{resource}/:id` | Retrieve by 24-character MongoDB document ID. |
| `PATCH` | `/{resource}/:id` | Update a draft. On published content, stage validated changes without changing the public version. |
| `DELETE` | `/{resource}/:id` | Delete a record. |
| `POST` | `/{content}/:id/publish` | Publish a draft. |
| `POST` | `/{content}/:id/republish` | Apply staged edits to an already published record and publish the new version. |
| `POST` | `/{content}/:id/unpublish` | Immediately return published content to draft; staged edits are retained in the draft. |
| `POST` | `/{content}/:id/archive` | Archive a record so it is excluded from public reads. |
| `POST` | `/{content}/:id/draft` | Save/restore as draft, applying staged edits and clearing publication metadata. |

The publishing action routes apply to About, Skills, Experiences, Projects,
Settings, and Media. Contact messages support protected read/update/delete
operations and `status` filtering with `new`, legacy `unread`, `read`,
`replied`, and `archived` states. Filtering by `new` includes old `unread`
records.

### Visitor analytics

`GET /api/v1/admin/analytics/overview` is protected by the same Admin session,
origin, and no-store middleware as other Admin APIs. Supported query values:
`range=today|yesterday|7d|30d|custom` (default `7d`), optional custom UTC
`from`/`to` dates (inclusive, maximum 366 days), `countryCode`, `deviceType`,
`page`, and `limit`. It returns aggregate metrics, daily trends, top pages,
countries/cities, devices, browsers, operating systems, referrers, and a
paginated recent-session list.

### Example: create a draft Skill

Exactly one translation per supported language ID is required. The same
translation shape is used for About, Experiences, Projects, Settings, and
Media, with each model's fields.

```http
POST /api/v1/admin/skills
Content-Type: application/json
Cookie: portfolio_access=<HttpOnly-session-cookie>
```

```json
{
  "slug": "typescript",
  "order": 1,
  "translations": [
    { "language_id": "en", "title": "TypeScript" },
    { "language_id": "hi", "title": "TypeScript" },
    { "language_id": "de", "title": "TypeScript" },
    { "language_id": "fr", "title": "TypeScript" },
    { "language_id": "es", "title": "TypeScript" }
  ]
}
```

Response: HTTP `201`, with `success: true` and a data object whose `status`
is `draft`. `status`, `publishedAt`, and other lifecycle metadata are not
accepted in create/update request bodies.

### Example: stage an edit and republish

```http
PATCH /api/v1/admin/skills/0123456789abcdef01234567
Content-Type: application/json
Cookie: portfolio_access=<HttpOnly-session-cookie>
```

```json
{ "slug": "typescript-and-node" }
```

For a published record this writes to `pendingChanges`; the public response
continues serving the original fields. Call
`POST /api/v1/admin/skills/0123456789abcdef01234567/republish` to apply the
staged values. Ordinary create/update cannot publish content.

### Media upload and management

Media mutations require the authenticated Admin session and the same exact
Origin check as all other Admin writes. Cloudinary is configured on the backend
with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`,
and `CLOUDINARY_FOLDER`. The settings are resolved only when a media operation
needs Cloudinary, so health/version and unrelated backend routes remain
available without Cloudinary credentials.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/v1/admin/media/upload-signature` | Request `{ "filename": "portrait.jpg", "mimeType": "image/jpeg", "sizeBytes": 1234 }`; returns the Cloudinary upload URL, public API key, timestamp, folder/public ID, permitted formats, signature, limits, and short-lived `uploadIntent`. |
| `POST` | `/api/v1/admin/media/confirm-upload` | Request `{ "uploadIntent": "<signed-intent>", "altText": [{ "language_id": "en", "altText": "..." }, { "language_id": "hi", "altText": "..." }, { "language_id": "de", "altText": "..." }, { "language_id": "fr", "altText": "..." }, { "language_id": "es", "altText": "..." }] }`; fetches asset metadata directly from Cloudinary and persists only after verification. |
| `GET` | `/api/v1/admin/media` | Paginated/searchable listing; supports `resourceType=image|raw`. |
| `GET` | `/api/v1/admin/media/:id` | Retrieve media metadata. |
| `PATCH` | `/api/v1/admin/media/:id` | Update localized alt text only. |
| `DELETE` | `/api/v1/admin/media/:id` | Delete an unreferenced asset from Cloudinary and MongoDB. |

Supported uploads are JPEG, PNG, and WebP (10 MiB maximum) and PDF (20 MiB
maximum). The browser transfers files directly to Cloudinary using the
short-lived signature; the Cloudinary API secret never leaves the backend.
The signed intent binds a generated unique public ID, configured folder,
filename, MIME type, exact byte size, and resource type. Confirmation ignores
browser-provided asset metadata and queries Cloudinary by the server-generated
public ID. It verifies folder, ID, URL, resource type, format, exact size,
dimensions where applicable, and upload time before storing the Cloudinary
asset ID/public ID, URL, format, MIME type, resource type, size, dimensions,
original filename, five localized alt-text values, and timestamps. Invalid
assets are cleaned up when possible and never become Media records.

Media deletion is blocked when the URL or public ID appears in any About,
Project, or Settings translation or staged change, regardless of draft or
publication status. Cloudinary removal precedes MongoDB metadata removal; a
failed metadata deletion is reported and may be retried safely. Legacy records
without a verified generated public ID cannot be deleted. There is no public
Media endpoint: public responses only contain image URLs referenced by
published content. Draft and `pendingChanges` references remain excluded by
the existing public content serializer/query contract.

Create/update requests for About, Projects, and Settings validate referenced
image URLs against Media Library metadata. The Admin image pickers set only
existing schema fields (`Project.translations.*.image` and
`About.translations.*.section.items[].image`); media selection does not publish.

### Admin status codes

| Status | Meaning |
|---|---|
| `200` | Read, update, transition, or delete succeeded. |
| `201` | Created (as draft for publishable content). |
| `400` | Invalid body, query, language ID, sort/filter, or document ID. |
| `401` | Missing, expired, revoked, or invalid admin session. |
| `403` | Mutation origin is missing or not allowlisted. |
| `404` | Unknown resource or record. |
| `409` | Duplicate unique value or invalid lifecycle transition. |
| `413` | Request body exceeds the existing 1 MB JSON limit. |
| `502` | Cloudinary upload verification or provider operation failed. |
| `503` | Authentication is not configured or the database is unavailable. |
| `500` | Unexpected failure; details and stack traces are not returned. |

## Public content and event APIs

Public content endpoints are read-only and use only the Phase 2
`findPublished()` query helper. Draft and archived records are excluded in
the database query, not filtered after retrieval. The requested `language_id`
selects exactly one translation from the `translations` array, keyed by
`language_id`. A missing or duplicate matching translation is rejected; the
API does not fall back to another language. Public serializers allowlist
fields and omit MongoDB IDs/version keys, publication state/metadata, and
staged edits.

| Method | Path | Empty state |
|---|---|---|
| `GET` | `/api/v1/public/about?language_id=en` | `data: null` |
| `GET` | `/api/v1/public/skills?language_id=en&page=1&limit=50` | Empty `items` and zero totals |
| `GET` | `/api/v1/public/experiences?language_id=en&page=1&limit=50` | Empty `items` and zero totals |
| `GET` | `/api/v1/public/projects?language_id=en&page=1&limit=50` | Empty `items` and zero totals |
| `GET` | `/api/v1/public/settings?language_id=en&page=1&limit=50` | Empty `items` and zero totals |

The public write endpoints are limited to contact persistence and
consent-gated page-view recording:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/v1/public/contact` | Validate and persist a Message. Requires a UUID `Idempotency-Key` header; repeated keys return the prior persistence result without inserting another document. |
| `POST` | `/api/v1/public/analytics/page-view` | Store an event UUID, visitor/session UUIDs, localized path/title, optional referrer, and coarse request metadata. Duplicate event IDs are idempotent. |

The Portfolio server forwards contact submissions only after form submission.
The backend normalizes email and stores no raw IP. Resend is optional
Portfolio-server notification after persistence; email failure does not undo a
persisted message. Visitor tracking is opt-in in the Portfolio UI, respects Do
Not Track/Global Privacy Control, and can be revoked. Event paths exclude
query/hash, referrers are reduced to origin, and user-agent values are parsed
rather than persisted. Optional location enrichment uses a local MaxMind
database. Analytics retention is manual; no TTL index or automated cleanup is
configured.

`language_id` accepts only `en`, `hi`, `de`, `fr`, or `es` and defaults to
`en`. List endpoints include the selected `language_id` on each translated
record:

```json
{
  "success": true,
  "message": "Published content retrieved",
  "data": {
    "items": [{ "language_id": "en", "slug": "typescript", "order": 1, "title": "TypeScript" }],
    "pagination": { "page": 1, "limit": 50, "total": 1, "pages": 1 }
  }
}
```

Public Settings currently allowlist the `portfolio-ui` key; other settings
cannot be exposed through this endpoint. Messages, Users, and Media are not
public API resources. Published About/Project/Settings records may contain
their referenced Cloudinary image URLs; drafts and staged image references
are excluded. The API does not configure a response cache, so
unpublishing removes a record from subsequent successful public reads.

## Account provisioning and session security

There is no public registration endpoint or default credential. Create the
initial administrator using the interactive, hidden-password CLI:

```sh
npm run backend:admin:create
```

The CLI requires `MONGODB_URI` and `AUTH_ACCESS_TOKEN_SECRET`, validates a
12-character minimum password, and refuses provisioning after any user exists.
The unique `bootstrapAdmin` index prevents concurrent initial-admin creation.
Disable an account and revoke its sessions with:

```sh
npm run backend:admin:disable -- --email admin@example.com
```

Passwords use bcrypt cost 12; access tokens are short-lived HS256 JWTs;
refresh tokens are opaque random values stored only as SHA-256 hashes. Refresh
sessions are persisted in MongoDB, expire after seven days by default, rotate
on use, and revoke on logout, reuse detection, or account disablement.
Production startup requires both the database URI and signing secret.

The temporary `X-Admin-API-Key`/`ADMIN_API_KEY` mechanism has been removed.
The Admin BFF uses the cookie session and the backend verifies the account and
session for every admin request. Public endpoints remain unauthenticated and
read-only. Rate-limit counters are shared through MongoDB, so quotas aggregate
across Backend instances. The configured window resets logically on the next
atomic request; MongoDB TTL deletion is asynchronous and is only storage
cleanup.
