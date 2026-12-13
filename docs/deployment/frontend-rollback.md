# Frontend rollback

Use this runbook only for an approved Vercel Production project. No
deployment currently exists to roll back.

## Before release

- [ ] Keep a known-good Production deployment and record its commit and URL.
- [ ] Confirm the current Production variables and backend compatibility.
- [ ] Keep database/backend rollback separate from frontend rollback; a frontend
  rollback cannot reverse backend data writes or schema changes.
- [ ] Confirm an authorized project owner can restore the production alias.

## Restore a known-good frontend deployment

1. Pause merges/deployments that could replace the production deployment.
2. In the Vercel project, identify the latest known-good Production deployment
   and verify its commit, build status, and environment.
3. Use Vercel's deployment controls to promote/restore that deployment to the
   production domain. Do not delete the failed deployment or history.
4. If environment variables caused the incident, correct them in the project
   settings and create a new deployment from the known-good commit; an
   existing deployment does not inherit later environment changes.
5. Verify the production host, HTTPS, Portfolio content/API state, or Admin
   login and protected-route behavior as applicable.
6. Monitor Vercel and backend logs. Record the deployment IDs and incident
   outcome without copying secrets or tokens.

## Data/API incident

- If the backend is unavailable, avoid repeatedly redeploying the frontends.
  Follow the backend's independent health and rollback runbook.
- If an incorrect frontend sent writes to the backend, stop the offending
  frontend/API path and follow the backend data-recovery procedure. Do not
  assume alias rollback reverses contact, analytics, media, or CMS writes.
- Do not broaden CORS, redirect API calls to localhost, or reuse production
  credentials in Preview as an emergency workaround.

References: Vercel
[deployment environments](https://vercel.com/docs/deployments/environments)
and the repository's
[backend rollback plan](./rollback-plan.md).

