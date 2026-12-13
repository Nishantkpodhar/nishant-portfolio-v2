# Database Retention

Retention is implemented with MongoDB TTL indexes in model schemas. MongoDB's
TTL monitor deletes expired documents asynchronously; expiry is not an exact
deadline and should not be used as a scheduling guarantee. TTL index creation
on an existing collection can result in a large deletion workload, so check
the target data and schedule operator-approved changes accordingly.

## Policies

| Collection | TTL field | Retention | Policy |
|---|---|---:|---|
| `pageviews` | `createdAt` | 90 days | Page-view events expire 90 days after event creation. |
| `visitorsessions` | `lastSeenAt` | 90 days | A session expires 90 days after its last activity; each activity refreshes that clock. |
| `authsessions` | `expiresAt` | At its stored expiry | Expired/revoked session records are eligible for removal at `expiresAt`. |
| `rate_limit_counters` | `resetAt` | At its stored window reset | Counter documents are eligible for cleanup when their window ends. |

The analytics TTL values are `90 * 24 * 60 * 60` seconds. The AuthSession and
RateLimitCounter TTL indexes use `expireAfterSeconds: 0`, which means the date
field itself determines expiry.

## Data that does not expire

There is deliberately no TTL index on:

- `messages`: contact submissions are retained until an authorized manual
  retention/deletion policy is established.
- CMS content collections (`abouts`, `skills`, `experiences`, `projects`,
  `settings`, and `media`).
- `users`.

Do not add TTL to these collections as a convenience cleanup. Any retention
change must define the business, legal, backup, and recovery implications
first.

## Verification and operational considerations

- The TTL field must be a BSON Date and the index must be a single-field TTL
  index. The read-only check verifies schema/index alignment; append
  `--check-ttl-fields` to check stored field types.
- The TTL field scan has a 10-second per-collection limit and may fail on a
  large collection or restricted account. A failure is not proof of clean
  data.
- MongoDB's TTL monitor may delete qualifying documents after the index is
  created. The explicit `db:indexes --apply` command refuses missing TTL
  indexes unless the operator supplies `--allow-ttl-indexes`.
- `RateLimitCounter` updates enforce window reset behavior in application code;
  correctness does not depend on the exact time at which TTL cleanup runs.
- TTL cleanup is not a backup or archival mechanism. Confirm Atlas backup
  behavior and perform a restore test separately.

No stored values, TTL indexes, or expiration behavior were inspected in Atlas
as part of this source-only work.
