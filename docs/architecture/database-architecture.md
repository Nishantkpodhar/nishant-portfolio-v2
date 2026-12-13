# Backend Database Architecture

## Scope and source data

The backend uses Mongoose `9.13.4` and MongoDB Node.js driver `7.9.1`.
Connections use 30-second connect and server-selection timeouts. Production
also enforces TLS and disables automatic collection/index creation; indexes
are applied explicitly after operator review. No connection-pool override is
set because deployment topology, concurrency, and observed operation times
are not yet known. Monitor Atlas connection counts, pool wait/checkout
behavior, operation latency, and connection errors before tuning the pool.

The source for portfolio seed content is
[`apps/portfolio/src/data/portfolio.mock.json`](../../apps/portfolio/src/data/portfolio.mock.json),
validated against the shape used by
[`portfolio.schema.json`](../../apps/portfolio/src/data/portfolio.schema.json).
All five language IDs (`en`, `hi`, `de`, `fr`, `es`) are required in each
localized database record. Localized fields are stored in a `translations`
array; each entry contains its `language_id` and the content for that language.
The source fixture remains locale-keyed and is transformed by the seed builder.
Seed data contains existing content only; it does not generate translations
or publication dates.

No separate CMS requirements document existed. Portfolio content fields are
derived from the migrated data. The User model supports administrator authentication. The public contact
workflow persists validated Messages before reporting success, with an
idempotency key preventing duplicate writes. Media stores Cloudinary metadata
from the verified upload workflow. Visitor analytics uses separate PageView
and VisitorSession collections.

## Collections

| Model | Document shape / purpose |
|---|---|
| `About` | One slugged record with localized profile, hero, and about-section data. |
| `Skill` | Localized skill card per record, stable slug from source card ID, and order. |
| `Experience` | Localized experience card per record, stable slug, and order. |
| `Project` | Localized project card per record, stable slug, and order. |
| `Setting` | Keyed localized portfolio UI settings: navigation, section layout/order/visibility, contact section, and footer. |
| `User` | Display name, normalized unique email, hidden bcrypt password hash, active/disabled state, initial-bootstrap marker, and login/password-change timestamps. |
| `AuthSession` | Admin refresh-session ID, user reference, hidden SHA-256 refresh-token hash, absolute expiry, revocation timestamp, and last-used timestamp. |
| `Message` | Name, normalized email, subject, message, scalar `language_id`, inbox state (`new`, legacy `unread`, `read`, `replied`, `archived`), unique sparse idempotency key, coarse optional location, and read/reply/archive timestamps. The public contact route persists the record before success. |
| `Media` | Verified Cloudinary asset/public IDs, HTTPS URL, filename, MIME type, format, resource type, size/dimensions, upload timestamp, and required localized alt text. |
| `VisitorSession` | UUID visitor/session IDs, first/last-seen dates, return-visitor flag, page-view count, last path/referrer, coarse optional location, parsed browser/OS, and device type. |
| `PageView` | Unique event UUID, visitor/session UUIDs, path/title/referrer, coarse optional location, parsed browser/OS/device, and `language_id`. |
| `RateLimitCounter` | HMAC-hashed logical bucket ID, atomic hit count, and window expiry for shared rate limiting. |

There are 12 registered Mongoose models, including the content/auth/analytics
models above and `RateLimitCounter`. The read-only diagnostic checks all 12.

`About`, `Skill`, `Experience`, `Project`, `Setting`, and `Media` use
`draft | published | archived`. New content defaults to `draft`; publishing
sets `publishedAt`, and archiving sets `archivedAt`. `createdAt`/`updatedAt`
are managed by Mongoose timestamps. Public reads must use `findPublished()`,
which always applies `status: "published"` even if the caller supplies a
different status filter. Phase 3 adds optional `pendingChanges` to publishable
documents so edits to live content can be staged without changing the current
public fields. The API validates those edits with the corresponding Zod
request schema; only explicit republish applies them. Public serializers
exclude `pendingChanges`.

The User and Message models are not publishable content. User has a separate
`active | disabled` state; Message has inbox state. They are never returned by
the public-content helper. A public registration endpoint does not exist.

## Validation and indexes

- Translation arrays require exactly one entry for every configured
  `language_id`; duplicates, omissions, and unsupported IDs are rejected.
- Content slugs and setting keys are lowercased and must match
  `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- Required nested fields, source card types, section layouts/columns, contact
  field bounds, email syntax, media URLs, and positive integer media sizes are
  validated by Mongoose.
- Existing source metadata permits an empty string for a value; that value is
  preserved and must still be a string.
- Unique indexes: content slug per About/Skill/Experience/Project collection,
  Setting key, normalized User email, and a partial unique index allowing only
  one `bootstrapAdmin: true` account.
- Query indexes: `(status, order)` for ordered Skill/Experience/Project
  listings and `(status, createdAt desc)` for inbox message listings.
- Message idempotency uses a unique sparse index on `idempotencyKey`.
- Authentication indexes: unique normalized User email, a partial unique
  index for the one bootstrap Admin, `(userId, revokedAt)` for session
  revocation, and TTL expiry on `AuthSession.expiresAt`.
- Media indexes: sparse unique indexes on Cloudinary `assetId` and `publicId`
  support idempotent confirmation, duplicate detection, and safe deletion
  while retaining compatibility with older metadata records.
- Visitor analytics indexes: unique `PageView.eventId`, session/date, date,
  country/date, and device/date indexes; unique `VisitorSession.sessionId`,
  visitor/first-seen, first-seen, last-seen, country/first-seen, and
  device/first-seen indexes.
- Rate-limit counters use a TTL index on `resetAt`; the atomic update resets
  expired windows without relying on asynchronous TTL cleanup.
- Media URLs are indexed because CMS writes validate them with `$in` lookups.
  The prior PageView path/date and VisitorSession country/device plus
  last-seen indexes did not align with current match predicates and are no
  longer declared. Existing database indexes are not automatically dropped;
  inspect their usage before any manual removal.
- Index definitions are tested offline. Production indexes are planned and
  applied with `backend:db:indexes`; apply requires an exact database
  confirmation, a unique-key duplicate preflight, and explicit TTL approval.

## Connection lifecycle and environment

`MONGODB_URI` is optional in development so endpoints can run without Atlas
credentials. When present, it must use `mongodb://` or `mongodb+srv://` and
the server connects before listening. Production requires TLS. `MONGODB_DB_NAME`
optionally selects a database name for app connections; otherwise the
database path in the URI is used. Index and seed apply commands require an
explicit configured database name. Connection errors are logged by error
type only, never with the URI or error message.
Production additionally requires `MONGODB_URI` and a random
`AUTH_ACCESS_TOKEN_SECRET` of at least 32 bytes; without persisted MongoDB
sessions, admin authentication cannot start.

Run `npm run backend:db:check` after configuring an authorized URI to perform
a read-only connectivity diagnostic. It selects the configured database,
inventories collections and indexes, verifies the 12 registered models,
performs `findOne()` reads without printing documents, and compares schema
indexes with actual indexes. Optional `--check-duplicates` and
`--check-ttl-fields` scans are bounded and read-only. The separate
`npm run backend:db:indexes` command plans schema indexes without writes;
`--apply --confirm-database <name>` is the explicit index-build operation and
missing TTL indexes require `--allow-ttl-indexes`. See
[`docs/database/validation.md`](../database/validation.md). The check
suppresses raw error messages and classifies common DNS, network, TLS,
authentication, and permission errors. It exits before connecting when
`MONGODB_URI` is unset.

Set Atlas cluster access and database-user credentials outside source control.
URL-encode special characters in credentials. `MONGODB_URI` is blank in
`.env.example` so copied local configuration remains offline-safe; replace it
with the documented URI format to connect. Do not commit a populated `.env`.

## Seed safety

`npm run backend:seed` defaults to a validated read-only dry run.
`npm run backend:seed -- --dry-run` is equivalent. The dry run connects to the
selected database to compare stable IDs and reports inserts, unchanged
records, and conflicts. It disables automatic collection/index creation and
performs no writes. Only `npm run backend:seed -- --apply --confirm-database <name>` is allowed to
initialize indexes and insert records; if TTL indexes are missing, it also
requires `--allow-ttl-indexes`. Seed apply checks missing unique indexes for
duplicate values, validates missing TTL fields, creates schema indexes for
all 12 models, and then inserts the approved fixture records.

The seed transforms 19 records from the existing mock data: one About, seven
Skills, five Experiences, five Projects, and one Setting. Each record contains
five `translations` entries (95 in total). All are inserted as drafts to
require review before publication. User, Message, and Media are not seeded;
AuthSession is created only by successful login. Apply stops if any conflicts
exist, then inserts only missing records using `$setOnInsert`; existing
documents are never updated or overwritten. The seed is a standalone CLI and
is never imported or run during server startup.

## Verification limits

Model validation, language-ID completeness, lifecycle behavior, query/index
definitions, seed counts, and insert-only operation shape are tested offline.
Prior database and seed verification is recorded in
[`docs/migration/language-id-data-migration.md`](../migration/language-id-data-migration.md).
This audit did not read the ignored `.env` values, connect to MongoDB, or
revalidate the live collection/index state. Treat the migration note as
historical evidence and rerun the documented read-only diagnostic only against
an authorized database before relying on its current status.
