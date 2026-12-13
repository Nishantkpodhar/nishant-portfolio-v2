# Analytics management

The Admin's **Website visitors** page reads the protected
`GET /api/v1/admin/analytics/overview` endpoint through the same-origin Admin
BFF. It supports `today`, `yesterday`, `7d`, `30d`, and bounded custom date
ranges, plus country/device filters and paginated recent visitors.

## Data collection

The Portfolio asks for analytics consent. It respects browser DNT and Global
Privacy Control, and sends page-view events only after consent. Event and
session IDs are random UUIDs; events are idempotent. The schema does not store
raw IP addresses. It stores page path/title, normalized referrer, language,
browser/OS/device, and optional geographic fields. GeoIP fields are null when
`GEOIP_DATABASE_PATH` is unset or lookup is unavailable.

The protected dashboard aggregates visitors, unique/returning visitors, page
views, date trends, pages, countries/cities, devices, browsers, operating
systems, referrers, and recent visitor-session summaries. These are source
capabilities only; no production metrics are available and no values should
be fabricated. With no consented events, empty/zero results are expected.

## Retention and Atlas verification

| Collection | Policy |
| --- | --- |
| `pageviews` | `createdAt` TTL, 90 days |
| `visitorsessions` | `lastSeenAt` TTL, 90 days after last activity |
| `authsessions` | Expires at each session's `expiresAt` |
| `rate_limit_counters` | Expires at the counter's `resetAt` |

Messages, CMS content, media metadata, and users have no TTL deletion. MongoDB
TTL cleanup is asynchronous. Source schemas define the indexes, but Atlas
index existence and TTL monitor behavior have not been checked.

Before production analytics activation, follow
[`docs/database/validation.md`](../database/validation.md) using an approved
read-only target. Do not create TTL indexes or alter retention on production
without data-volume review, backup confidence, and explicit approval.

