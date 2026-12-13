# Production rollback procedure

**Status:** Prepared only; there are no production Vercel/Render deployments
or database snapshots to roll back to.

## Before changing production

- Record the current successful Vercel and Render deployment IDs/commits.
- Export the complete DNS zone and record current web and mail values.
- Confirm Atlas recovery point and database compatibility. Code rollback does
  not undo data writes, index creation, or TTL deletions.
- Identify the incident owner and deployment approver.

## Application rollback

1. Determine whether the incident is from application code, configuration,
   Atlas/network, or provider outage; do not roll back blindly.
2. Pause automatic deploys if the provider workflow supports it.
3. Use Vercel or Render's provider rollback to select the last known-good
   deployment. Verify the commit/ID before confirming.
4. Recheck HTTPS, liveness/readiness, public content, Admin route protection,
   and safe logs.
5. Keep automatic deployment paused until the fix is reviewed and approved.

Follow the more detailed [Backend rollback plan](../deployment/rollback-plan.md)
and [Frontend rollback plan](../deployment/frontend-rollback.md) when those
services exist.

## Domain rollback

The current public records observed before migration were apex A
`184.95.60.203` and `www` CNAME `graphyssl.com.`. Preserve an authoritative
zone export and confirm current ownership before any recovery. If an approved
web migration fails, restore only the reviewed prior web records through the
authorized DNS manager. Do not change nameservers or alter MX/SPF/DKIM/DMARC
as a shortcut. Verify DNS, redirects, and TLS after rollback.

## Database and secrets

- Never reset, delete, or restore over production data during code rollback.
- Restore from backup only through a separately approved recovery plan and
  test in isolation first.
- Rotate a compromised secret in its provider secret manager; do not place
  the old or replacement value in a ticket, shell history, or repository.

No rollback was executed or verified in Phase 7.

