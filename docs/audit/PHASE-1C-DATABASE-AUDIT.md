# Phase 1C — Database Audit

## Engine and connection

The Backend uses MongoDB through Mongoose. After remediation the manifest uses
Mongoose `9.13.4`, resolving MongoDB Node.js driver `7.9.1`. The driver is
transitive; `apps/backend/src/db/connection.ts` shares a connection promise,
uses Mongoose's default pool settings, logs connection state without logging
the URI, and disconnects during graceful shutdown. Connect and server
selection timeouts are explicitly set to 30 seconds; no explicit `maxPoolSize`
or operation timeout is configured. Production enforces TLS and disables
automatic collection/index creation. The deployment topology and measured
load are not known, so pool tuning requires Atlas monitoring rather than a
guessed value.

Production environment validation requires a MongoDB URI and auth signing
secret. The URI is accepted in either `mongodb:` or `mongodb+srv:` form.
Atlas network access lists, database-user least privilege, backups, and
restore behavior depend on provider configuration and were not live-verified.

## Model, schema, and index inventory

The registered model inventory now contains 12 models. Embedded
translation/action/metadata schemas are defined in
`apps/backend/src/models/embedded.schemas.ts`.

| Model | Integrity and query/index notes |
|---|---|
| About | Unique slug; exactly one translation per supported locale; publication lifecycle. |
| Skill | Unique slug and `(status, order)` list index; localized content; publication lifecycle. |
| Experience | Unique slug and `(status, order)` list index; localized content; publication lifecycle. |
| Project | Unique slug and `(status, order)` list index; localized content and media references; publication lifecycle. |
| Setting | Unique key; localized configuration; publication lifecycle. |
| Media | URL lookup index; sparse unique `assetId` and `publicId`; localized alt text; MIME/size/provider checks in service. |
| User | Normalized unique email; hidden password hash; partial unique bootstrap-admin marker. |
| AuthSession | User reference; hidden refresh-token hash; `(userId, revokedAt)` index and TTL index on `expiresAt`. |
| Message | Sparse unique idempotency key and `(status, createdAt desc)`; bounded validated contact fields. |
| VisitorSession | Unique session UUID; visitor/first-seen, first-seen, and country/device plus first-seen reporting indexes; last-seen TTL. |
| PageView | Unique event UUID; session/date, date, country/date, and device/date reporting indexes. |
| RateLimitCounter | Explicit `rate_limit_counters` collection, string key, hit count, and TTL expiry at `resetAt`. |

No raw IP field is persisted in PageView or VisitorSession. Page views and
visitor sessions are associated by UUID rather than MongoDB references.
AuthSession references User; published records may reference the publishing
user.

## Query and data-integrity findings

- Admin list queries use filters and sort fields from resource definitions,
  `.skip()`/`.limit()` pagination, and a matching count. Public reads filter
  `status: "published"` and return the selected locale only.
- Search terms are escaped before regex construction; arbitrary query fields
  are not accepted.
- No unbounded Admin list query or direct client-provided Mongo operator was
  identified in the inspected service paths. Deep offset pagination can
  become costly for large collections; current data volume is unknown.
- Analytics uses aggregation pipelines and several reporting indexes. Query
  plans and index selectivity were not tested against a representative Atlas
  dataset.
- No explicit multi-document transaction is used. Contact idempotency and
  analytics event uniqueness rely on unique indexes and service handling.
- The seed defaults to dry-run and uses insert-only upsert behavior; scripts
  were inspected but not run. Admin create/disable and database diagnostic
  commands were not executed.

## Atlas Free Cluster considerations

Atlas Free limits storage and connection resources. Track storage and
connection counts and avoid unnecessary indexes. The follow-up remediation
sets PageView TTL to 90 days after creation, VisitorSession TTL to 90 days
after last activity, and rate-limit counter TTL to its window expiry. Message
and CMS content have no TTL deletion. MongoDB applies TTL cleanup
asynchronously; index creation and expiry behavior must still be verified
against the production Atlas deployment. Free-tier backup, networking, and
availability constraints must be reviewed against the current Atlas plan
before production. No storage estimate or backup/restore test can be made
without real data and a chosen plan.

**Phase 1 status:** Source/model audit and offline model tests passed. No live
Atlas connection, index creation, production data access, or mutation was
performed.

## Phase 2 source-only addendum

- Production connections now enforce TLS, use explicit 30-second connection
  and server-selection timeouts, and disable automatic collection/index
  creation. Development/test setup retains Mongoose automatic setup.
- The source schema was realigned with observed queries: VisitorSession
  indexes use the reporting `firstSeenAt` filters, Media URL validation has
  an index, and PageView path/date was removed because current reads do not
  filter on path. Old indexes already present in a database are not
  automatically removed.
- A read-only database diagnostic now inventories collections and model
  indexes, can check duplicate groups for missing unique indexes, and can
  validate stored TTL Date values. A separate index command requires explicit
  target confirmation; missing TTL indexes require additional opt-in. Seed
  apply also requires target confirmation and checks unique-index candidates
  before creating indexes.
- Atlas setup, environment, retention, index, and validation instructions are
  in [`docs/database/`](../database/README.md).

**Phase 2 status:** Code/tests/docs were reviewed offline. Atlas existence,
credentials, access list, connectivity, live data/indexes, duplicate data,
TTL cleanup, backups, and restore behavior remain unverified. No database
connection, index apply, seed apply, or deployment was performed.
