# Database Validation and Safe Initialization

These commands are designed to separate read-only inspection from explicit
index or seed writes. Use only a database you are authorized to access, and
prefer a disposable non-production database for first-time setup.

## Read-only validation

With `MONGODB_URI` configured for the intended database:

```sh
npm run backend:db:check
```

The check disables automatic collection/index creation for its process. It
reports the selected database and collection inventory; verifies registration
and readable collection state for all 12 models; lists actual model indexes;
compares indexes with schema definitions; checks TTL index/field schema
alignment; reports undeclared indexes for manual review; and reads Admin
account counts without returning user fields or document values. It exits
nonzero for missing collections/indexes, unexpected TTL indexes, or failed
checks. It never repairs or creates database objects.

Optional checks:

```sh
npm run backend:db:check -- --check-duplicates
npm run backend:db:check -- --check-ttl-fields
```

`--check-duplicates` checks for duplicate groups only where a schema-declared
unique index is missing or does not match. Existing unique indexes already
enforce that constraint. `--check-ttl-fields` checks stored values for the
schema's TTL Date fields. These scans are read-only, capped at 10 seconds per
aggregation, and suppress duplicate values. A timeout, permission failure,
or incomplete collection check must be treated as unresolved—not as a pass.

## Index plan and apply

First inspect the proposed index state:

```sh
npm run backend:db:indexes
```

This mode is read-only. Missing indexes are shown as a plan and produce a
nonzero result; do not infer that the command created them.

For a deliberate index apply, configure `MONGODB_DB_NAME` and confirm that
exact database in the command:

```sh
npm run backend:db:indexes -- --apply --confirm-database nishant_portfolio --allow-ttl-indexes
```

The `--allow-ttl-indexes` flag is required only if a TTL index is missing. The
apply command:

1. Confirms the connected database matches both the configured and
   command-confirmed database name.
2. Refuses unexpected TTL indexes.
3. Checks for duplicate groups before creating missing unique indexes, without
   exposing indexed values.
4. Validates stored TTL values as Dates before building a missing TTL index.
5. Builds indexes sequentially and verifies all schema indexes afterward.

The operation may create collections as a consequence of creating indexes.
It does not drop indexes or delete documents directly; however, a newly
created TTL index can asynchronously expire documents. Review
[retention](./retention.md) and existing data first. Never run index apply
against production without an approved maintenance plan and backup/restore
confidence.

## Seed safety

The seed command defaults to a read-only comparison:

```sh
npm run backend:seed
npm run backend:seed -- --dry-run
```

It connects to the configured database, compares the 19 fixture records, and
reports inserts, unchanged records, and conflicts. It does not create
collections/indexes or write data.

Explicit apply requires both a configured `MONGODB_DB_NAME` and an exact
confirmation:

```sh
npm run backend:seed -- --apply --confirm-database nishant_portfolio
```

For a fresh database with missing TTL indexes, explicitly acknowledge the
possible expiry of existing records:

```sh
npm run backend:seed -- --apply --confirm-database nishant_portfolio --allow-ttl-indexes
```

Apply stops on fixture conflicts, refuses unexpected TTL indexes, preflights
missing unique indexes for duplicate groups, validates TTL Date values before
building missing TTL indexes, creates schema indexes for all 12 models, and
inserts only missing fixture content via `$setOnInsert`. Seed content is
created as drafts. Existing records are never overwritten. This command
writes and is intended for an isolated non-production database; it was not
run during this Phase 2 work.

`backend:admin:create` is a separate write operation for the first admin
account. Run it only on an intentionally selected database and follow its
interactive confirmation/password prompts.

## Local code checks

From the repository root:

```sh
npm run backend:test
npm run backend:typecheck
npm run backend:lint
npm run backend:build
```

The HTTP `/api/v1/health` endpoint is a liveness check. `/api/v1/health/ready`
reports MongoDB connectivity readiness; it does not replace checking schema
indexes or operational settings.

## Evidence status

The source-level tests and commands do not prove Atlas connectivity or live
schema state. Atlas existence, actual database name, collection/index
inventory, duplicate records, TTL Date values, TTL monitor behavior, backup
configuration, and restore readiness remain unverified until an operator
runs and records these checks against an authorized non-production cluster.
