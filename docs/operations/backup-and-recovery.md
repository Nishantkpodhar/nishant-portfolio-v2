# Production backup and recovery

**Status:** BLOCKED — no Atlas production cluster or backup plan was available
to inspect. No export or restore was performed.

Recovery point (RPO) and recovery time (RTO) objectives are not set. The
service owner must choose them before selecting backup retention or accepting
the current recovery risk.

## Before launch

1. Select the Atlas tier/region and confirm its backup/PITR capabilities and
   retention against the application’s recovery objectives.
2. Record backup frequency, retention, access owner, encryption, and restore
   permissions in the approved operations inventory.
3. Perform a restore into an isolated non-production cluster. Verify
   collections, indexes, CMS data, readiness, and app compatibility before
   accepting the recovery procedure.
4. Keep a database export only in approved encrypted storage; never commit
   MongoDB URIs, credentials, or personal contact data to this repository.
5. Document independent recovery for Cloudinary assets if media is activated.
   GitHub source alone is not a copy of uploaded media or production data.

## Data-retention constraints

The source retention policy defines 90-day TTL for `pageviews` (`createdAt`)
and `visitorsessions` (`lastSeenAt`); auth sessions and rate-limit counters
expire at their stored dates. Messages, CMS content, media, and users have no
TTL deletion policy. See [database retention](../database/retention.md).

Atlas indexes and TTL behavior have not been verified. A newly created TTL
index may asynchronously delete eligible records. Do not apply indexes or
simulate expiration in production. Follow the
[database validation gates](../database/validation.md) and obtain explicit
approval before any production index operation.

## Recovery procedure

- For suspected data loss, stop risky writes and preserve sanitized logs.
- Restore a snapshot/PITR point into an isolated database first.
- Validate schema/indexes, retention implications, and application behavior.
- Plan a separately approved cutover; never restore over live data as a test.
- Record recovery point, duration, validation, owner, and outstanding loss
  window without including sensitive records.

Atlas backup availability, existing snapshots, restore permissions, backup
retention, and recovery time have not been verified. See the existing
[Admin backup guide](../admin/backup-and-recovery.md).

