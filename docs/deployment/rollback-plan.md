# Backend Rollback and Recovery Plan

## Triggers

Consider rollback when the new deploy causes sustained readiness failures,
unexpected API errors, broken authentication, data-integrity concerns, or a
material performance/security regression. First check whether the cause is a
missing environment value, Atlas availability/network change, or provider
incident; do not roll back blindly.

## Render code rollback

1. Record the current deploy ID/commit, incident start time, symptoms, and
   affected routes without copying secrets or personal data.
2. If automatic deploys are enabled, pause them. A Dashboard rollback is
   documented by Render to disable auto-deploys; verify the service setting
   after initiating it.
3. In the Render service's **Deploys** page, select the last known-good
   successful deploy and use **Rollback**. Confirm the target commit before
   approving.
4. Wait for the rollback deploy to complete and for the readiness check to
   pass. Render reuses the selected deploy artifact and relevant settings;
   verify health path, service configuration, and environment values after
   the rollback.
5. Repeat the read-only checks in the
   [production testing plan](./production-testing.md), then monitor errors and
   database connectivity.
6. Keep auto-deploy disabled until the cause is fixed, reviewed, and the
   next deploy is approved.

Render rollback reverts application code/build artifacts, not every service
setting. In particular, do not assume it restores custom domains, compute
plan, or database state. Review the current Render rollback documentation
before an incident.

## Database and secret recovery

- Application rollback does not undo database writes, restore deleted
  documents, or reverse Atlas index changes. The application does not
  automatically migrate or seed production data.
- Do not delete indexes or run seed/reset commands as a rollback shortcut.
  Review the actual index state and use a separately approved database plan.
- If data loss or corruption is suspected, stop risky writes, preserve logs,
  and restore a backup/PITR snapshot into an isolated database first. Verify
  the restored data and application compatibility before any production
  cutover. A restore is a separate, explicitly approved operation.
- If a signing secret is compromised, rotate it through the secret manager
  under an incident plan. Expect existing access tokens to become invalid and
  require users to authenticate again. Do not copy the compromised or
  replacement value into tickets or logs.
- If Atlas credentials are exposed, revoke/rotate the database user and
  confirm the new URI and network restrictions before restoring service.

## After recovery

Create an incident record with the cause, affected deploy, actions, recovery
time, data/backup status, and follow-up owner. Keep auto-deploy disabled until
the fix has passed tests and review. Re-enable it only from the approved
production branch after the owner accepts the rollback risk.
