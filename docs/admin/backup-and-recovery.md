# Database backup and recovery

**Status: BLOCKED pending Atlas account/cluster and backup-policy verification.**
No paid backup feature was enabled, no dump/snapshot was created, and no
restore was attempted.

## Before activation

1. Identify the exact Atlas project, cluster, region, tier, database, and
   production owner. None are verified in this checkout.
2. Check the selected plan's current backup/snapshot availability, retention,
   recovery-point objective, restore-time objective, and cost. Do not buy or
   enable a paid backup service without owner approval.
3. Agree on a backup schedule, retention, access controls, encryption,
   monitoring, and restore approvers. Keep backup identities separate from
   the app's least-privilege database user where possible.
4. Record database and Cloudinary recovery separately: MongoDB backups
   contain CMS metadata/content, not Cloudinary image/PDF binaries.
5. Test restoration only into an isolated non-production database with
   explicitly verified names and access. Never restore over production.

## Manual dump fallback

If the approved Atlas plan lacks suitable snapshots and the owner approves a
manual backup, use MongoDB Database Tools in a controlled operator environment:

1. Obtain a temporary least-privilege read identity and connection settings
   from the approved secret manager. Do not put a URI/password in shell
   history, process arguments, tickets, or this repository.
2. Write an encrypted archive to approved restricted storage using a
   short-lived configuration file with owner-only permissions. Do not write
   archives inside the repository or to public/cloud-synced personal folders.
3. Record only the timestamp, database name, archive checksum, tool version,
   operator, and result. Do not record credentials or message contents.
4. Verify archive readability and restore a copy into an isolated database.
   Validate collections, indexes, counts, representative non-sensitive
   records, and Admin/public flows before considering the backup usable.
5. Securely expire temporary credentials and delete local temporary material
   under the approved retention policy.

No database name, Atlas plan, backup policy, storage destination, or recovery
objective has been supplied, so no executable production backup command is
provided here.

## Recovery boundaries

- MongoDB restore does not restore Cloudinary binaries or reverse delivered
  emails.
- A frontend deployment rollback does not reverse database writes.
- Analytics PageView and VisitorSession data have 90-day TTL policies;
  messages, content, users, and media metadata do not expire automatically.
- Coordinate database and backend recovery with
  [`docs/deployment/rollback-plan.md`](../deployment/rollback-plan.md) and
  the approved provider runbooks.

