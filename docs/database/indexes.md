# Index Inventory and Operations

Mongoose model definitions are authoritative. MongoDB's automatic `_id_`
index is present on collections and is not included in the schema-defined
inventory below. The 12 model schemas define 29 indexes, including the
path-level unique User email index.

## Schema-defined indexes

| Collection | Index keys and options | Purpose |
|---|---|---|
| `abouts` | `{ slug: 1 }` unique | About identity. |
| `skills` | `{ slug: 1 }` unique; `{ status: 1, order: 1 }` | Content identity and ordered status-filtered list. |
| `experiences` | `{ slug: 1 }` unique; `{ status: 1, order: 1 }` | Content identity and ordered status-filtered list. |
| `projects` | `{ slug: 1 }` unique; `{ status: 1, order: 1 }` | Content identity and ordered status-filtered list. |
| `settings` | `{ key: 1 }` unique | Setting identity. |
| `users` | `{ email: 1 }` unique; `{ bootstrapAdmin: 1 }` unique with `partialFilterExpression: { bootstrapAdmin: true }` | Normalized login identity and at most one bootstrap Admin. |
| `authsessions` | `{ userId: 1, revokedAt: 1 }`; `{ expiresAt: 1 }` TTL `expireAfterSeconds: 0` | Session revocation and expiry. |
| `messages` | `{ status: 1, createdAt: -1 }`; `{ idempotencyKey: 1 }` unique sparse | Inbox list and idempotent contact writes. |
| `media` | `{ url: 1 }`; `{ assetId: 1 }` unique sparse; `{ publicId: 1 }` unique sparse | Media-reference validation and Cloudinary identity. |
| `visitorsessions` | `{ sessionId: 1 }` unique; `{ visitorId: 1, firstSeenAt: -1 }`; `{ firstSeenAt: -1 }`; `{ lastSeenAt: -1 }` TTL 90 days; `{ countryCode: 1, firstSeenAt: -1 }`; `{ deviceType: 1, firstSeenAt: -1 }` | Session identity, visitor existence, date-bounded reporting, filters, and retention. |
| `pageviews` | `{ eventId: 1 }` unique; `{ sessionId: 1, createdAt: -1 }`; `{ createdAt: -1 }` TTL 90 days; `{ countryCode: 1, createdAt: -1 }`; `{ deviceType: 1, createdAt: -1 }` | Event idempotency, session counts, date-bounded reporting, filters, and retention. |
| `rate_limit_counters` | `{ resetAt: 1 }` TTL `expireAfterSeconds: 0` | Expired rate-limit bucket cleanup. |

Collection names above were verified from Mongoose's configured model names
and collection mapping without connecting to a database.

## Query alignment and index choices

- CMS list routes use allowlisted `status` and `order` fields; their common
  status/order indexes are declared on Skills, Experiences, and Projects.
- Message lists filter by status and sort by creation time. Date-only message
  ranges may not use the compound status/date index efficiently; inspect a
  representative query plan before adding an index.
- Media-reference validation queries `Media.url` with `$in`, so a non-unique
  URL index supports that exact lookup. Uniqueness is not assumed for URLs.
- Analytics filters PageViews by `createdAt` and optional country/device,
  and VisitorSessions by `firstSeenAt` and optional country/device. The
  declared date-first indexes match those filters.
- A prior PageView `{ path: 1, createdAt: -1 }` index and prior VisitorSession
  country/device plus `lastSeenAt` indexes were not supported by the current
  match predicates. They are no longer declared by the schemas. The app does
  not automatically drop old indexes: review their use in the target Atlas
  environment before removing any.
- No query-plan or Atlas index-usage evidence is available. Do not add more
  indexes based only on theoretical workload; measure query plans, selectivity,
  and write/storage cost first.

## Safe index planning and apply

Production connections set `autoCreate: false` and `autoIndex: false`, so
server startup does not build schema indexes. Development and test connections
retain automatic model setup. This avoids relying on Mongoose's default
automatic index creation against production data.

The read-only index planner is:

```sh
npm run backend:db:indexes
```

It reports each model's collection, actual indexes, and missing schema
indexes. The read-only validation command is:

```sh
npm run backend:db:check
npm run backend:db:check -- --check-duplicates
npm run backend:db:check -- --check-ttl-fields
```

To create indexes, use a dedicated non-production target first. The command
requires exact agreement between `MONGODB_DB_NAME` and the explicitly
confirmed database:

```sh
npm run backend:db:indexes -- --apply --confirm-database nishant_portfolio --allow-ttl-indexes
```

The `--allow-ttl-indexes` flag is required only when one or more TTL indexes
are missing. Before creating indexes the command checks missing unique-index
candidates for duplicate groups and validates BSON Date values for any
missing TTL indexes.
Duplicate values are never printed. Checks are bounded to 10 seconds per
aggregation; a timeout or permission failure aborts the operation. The
command creates indexes sequentially and verifies the result. It never drops
indexes or deletes documents.

Creating a TTL index can cause already-expired documents to be removed
asynchronously after the index is built. Review the retention guide and
existing data before using `--allow-ttl-indexes`. Do not run index apply in
this task or on an unverified production target.

Index builds can fail after some earlier indexes were created. If that
happens, do not attempt cleanup by dropping collections; rerun the read-only
checks, review the reported state, and resume only with an operator-approved
plan.
