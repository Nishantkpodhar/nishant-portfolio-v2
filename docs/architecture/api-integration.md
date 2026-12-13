# API and Integration Architecture

## Portfolio public content — Phase 4

The portfolio uses the Express backend's published-only, read-only API. The
client keeps the existing Redux Toolkit/RTK Query architecture and makes one
same-origin request:

```http
GET /api/portfolio?language_id=en
```

The Next.js Route Handler validates the requested `language_id`, then fetches these
backend endpoints in parallel:

| Backend request | Data used |
|---|---|
| `GET /api/v1/public/about?language_id=<language>` | Profile, hero, and About section content |
| `GET /api/v1/public/skills?language_id=<language>&page=1&limit=100` | Skills cards |
| `GET /api/v1/public/experiences?language_id=<language>&page=1&limit=100` | Experience cards |
| `GET /api/v1/public/projects?language_id=<language>&page=1&limit=100` | Project cards |
| `GET /api/v1/public/settings?language_id=<language>&page=1&limit=100` | Navigation, section configuration, contact, footer; only `portfolio-ui` is used |

Supported language IDs are `en`, `hi`, `de`, `fr`, and `es`. A missing
`language_id` defaults to `en`; unsupported values receive HTTP `400`. The
backend selects exactly one `translations` array entry matching
`language_id`, and the Next.js layout continues setting the HTML `lang`
attribute from the localized route.

The API client validates the response envelope, pagination shape, localized
content fields, and public allowlist. It rejects lifecycle/internal metadata
such as `status`, `pendingChanges`, MongoDB IDs, and version keys. Public
records are composed into the existing portfolio section/card interfaces.
Only published data can arrive from the backend API: its queries use
`findPublished()`, exclude drafts and archived records in MongoDB, and expose
allowlisted fields. No admin route or direct database connection is used by
the frontend.

If About or `portfolio-ui` Settings has no published record, the endpoint
returns a successful `data: null`; the page shows a localized empty state.
Sections without published cards remain visible with the section's configured
empty message. Backend connection failures return a safe HTTP `503`; malformed
or unsuccessful upstream responses return a safe `502`. The visitor sees the
existing localized unavailable-content state and can retry. No technical
details or stack traces are sent to the browser.

### Translation fallback policy

The backend models require exactly one translation for every supported
`language_id` and return the selected language. The frontend does **not**
substitute English or local mock content for an absent translation. If the
selected language's response is incomplete or
invalid, it fails closed into the unavailable-content state. This prevents
silently showing content in the wrong language.

### Freshness and request architecture

`BACKEND_API_BASE_URL` is a server-only origin, defaulting to
`http://localhost:4000`; it is not exposed as a `NEXT_PUBLIC_` variable. The
Next.js Route Handler uses `fetch(..., { cache: "no-store" })` and returns
`Cache-Control: no-store, max-age=0`. RTK Query uses no unused-data retention
and refetches on mount/locale changes. This intentionally favors immediate
visibility changes after unpublish over CDN/server/client caching. The
existing client-side RTK Query flow was retained to preserve the app's
state-management and loading/retry UI; the backend URL remains server-side and
one aggregate same-origin request is made by the browser.

The existing `portfolio.mock.json` is retained only as the explicit backend
seed input/migration reference. The public route and API client do not import
it, and an unavailable backend never falls back to mock content.

## Contact endpoint

`POST /api/contact` accepts JSON with this shape and an optional UUID
`Idempotency-Key` request header (the form supplies a stable key for retries):

```json
{
  "name": "Sender Name",
  "email": "sender@example.com",
  "subject": "Message subject",
  "message": "A message containing at least 10 characters."
}
```

The route trims and validates the name (1–100 characters), email (valid syntax,
at most 254 characters), subject (1–150 characters, no line breaks), and
message (10–5,000 characters). Request bodies are limited to 16 KiB, and
malformed JSON receives HTTP 400. The route forwards the normalized fields to
`POST /api/v1/public/contact`; the backend persists the Message before this
route can return success. A generated idempotency key is used if a caller does
not send one. Responses use `{ "success": true, "message": "..." }`; no
message body or database identifiers are returned. Resend is optional
best-effort email notification after persistence. Email HTML fields are
escaped, and provider logs include only the error type.
`Accept-Language` selects localized responses for `en`, `hi`, `de`, `fr`, or
`es`; unsupported values fall back to English.

| HTTP status | Meaning |
|---|---|
| `200` | The backend confirmed persistence; email notification may be disabled or may fail. |
| `400` | The request body or contact details are invalid. |
| `429` | The backend contact rate limit was reached. |
| `502` | The backend returned an invalid response. |
| `503` | Backend persistence is unavailable. |
| `413` | The request body exceeds 16 KiB. |

The localized ContactForm still sends the four fields to `/api/contact`, shows
the existing loading/success/error messages, resets only after success, and
retains input and its idempotency key after failure. Backend Messages start in
`new` status; retries with the same key return the existing record. The
backend's process-local public limiter is not a substitute for an edge limit,
particularly because BFF-originated requests share a backend-visible source
address. Configure and verify a platform/edge rate limit before public release.

The server-side route uses `resend@6.41.0`. Required server-only variables:
`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL` are required
only when email notifications are desired. Optional public
variables are `NEXT_PUBLIC_CONTACT_EMAIL` and `NEXT_PUBLIC_SITE_URL`. Private
credentials belong only in the ignored local `.env.local`; never expose the
Resend key through a `NEXT_PUBLIC_` variable.

## Visitor analytics and consent

The Portfolio privacy notice is opt-in. It respects browser Do Not Track and
Global Privacy Control, and the visitor can later change or revoke consent.
Page views are sent only after consent to same-origin
`POST /api/analytics/page-view`, then forwarded to
`POST /api/v1/public/analytics/page-view`. Events use random first-party
visitor/session/event IDs, a localized path, page title, locale, optional
referrer, and user-agent for coarse browser/device parsing. Query strings,
fragments, screen dimensions, and fingerprinting data are excluded.

The backend stores parsed browser/OS/device labels, referrer origin, and
optional local MaxMind location data; it does not persist raw IP addresses or
full user-agent strings. Location may be unavailable behind the Portfolio BFF
because the backend does not trust arbitrary forwarded IP headers. Analytics
endpoints are rate limited, and the Admin BFF requires an authenticated Admin
session for `GET /api/v1/admin/analytics/overview`. Analytics retention is
manual with no TTL index or automated cleanup; operators must define and carry
out a retention/deletion policy.

## Environment and validation

Set the backend origin in `apps/portfolio/.env.local`:

```dotenv
BACKEND_API_BASE_URL=http://localhost:4000
```

Automated client tests use mocked HTTP responses and do not require MongoDB.
This documentation audit did not access the configured database or perform
live persistence checks; prior database verification recorded elsewhere is
historical evidence, not a result of this audit.
