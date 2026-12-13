# Database Operations

This directory documents the MongoDB schema, Atlas setup, environment
configuration, retention policy, and safe validation workflow for the Backend.
The source of truth for fields and indexes is the Mongoose model code under
[`apps/backend/src/models/`](../../apps/backend/src/models/).

## Current status

- The repository defines 12 Mongoose models and their indexes.
- Production connections require TLS and disable automatic collection/index
  creation. Operators apply indexes explicitly after reviewing the target.
- The read-only diagnostic, index planner, and seed safeguards are implemented
  and tested without connecting to a database.
- Atlas account/cluster existence, network rules, credentials, connectivity,
  live collection/index state, existing duplicate data, and TTL cleanup have
  **not** been verified in this Phase 2 work.
- No live database operation, seed apply, index build, or deployment was run.

## Guides

- [Atlas setup](./atlas-setup.md): project, cluster, users, network access,
  backups, and connection-string handling.
- [Index inventory and operations](./indexes.md): all model indexes, query
  rationale, explicit index-apply gates, and legacy-index review.
- [Retention policy](./retention.md): TTL fields, expiration behavior, and
  data that must never expire automatically.
- [Environment configuration](./environment.md): MongoDB variables, TLS,
  startup behavior, and secret handling.
- [Validation and safe initialization](./validation.md): read-only checks,
  duplicate/TTL validation, seed behavior, and local test commands.

See also the [database architecture](../architecture/database-architecture.md)
and [Phase 1 database audit](../audit/PHASE-1C-DATABASE-AUDIT.md).

## Safe operating order

1. Provision an isolated non-production database and a database-scoped user.
2. Configure `MONGODB_URI` and explicitly set `MONGODB_DB_NAME`.
3. Run the read-only [database diagnostic](./validation.md#read-only-validation).
4. Review the [index plan](./validation.md#index-plan-and-apply).
5. Before creating unique indexes, resolve any duplicate groups without
   exposing their values in logs. Before creating TTL indexes, inspect existing
   records and explicitly acknowledge possible expiration.
6. Apply indexes only to the confirmed database. Seed content only if the
   target should receive the repository's draft fixture records.
7. Re-run read-only checks and record the result. Do not treat successful
   local checks as evidence of Atlas or production readiness.

Do not use production for initial setup, duplicate testing, seed testing, or
TTL validation. Do not broaden Atlas network access to `0.0.0.0/0` as a
connectivity workaround.
