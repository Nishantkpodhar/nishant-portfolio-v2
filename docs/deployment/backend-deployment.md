# Backend Deployment on Render

## Status and prerequisites

This is an operator runbook, not evidence that a Render service exists. No
Render account, service, production secret, Atlas cluster, or domain was
accessed or configured.

Before creating a service:

1. Review, commit, and merge the deployment changes to the repository's
   default branch, `main`. The current checkout is an audit branch and contains
   uncommitted work; do not deploy that branch.
2. Obtain explicit budget approval for a paid, always-on service. Render's Free
   web services sleep when idle and are not an appropriate production
   substitute.
3. Provision a production Atlas cluster, a database-scoped application user,
   backups, and a tested restore process. Do not use a development URI.
4. Decide the production Admin and Portfolio HTTPS origins and the service
   region. Render currently lists Oregon, Ohio, Virginia, Frankfurt, and
   Singapore; it does not list an India region. Choose based on measured user
   latency and Atlas connectivity, not assumption.
5. Verify the inbound proxy chain and the application's observed client-IP
   behavior before setting `TRUST_PROXY_HOPS`. See the [security checklist](./security-checklist.md).

## Create the Render service

Use the Render Dashboard to create a **Web Service** from
`Nishantkpodhar/nishant-portfolio-v2`:

| Setting | Value |
|---|---|
| Root directory | `.` (repository root) |
| Branch | `main`, after the approved changes have been merged |
| Runtime | Node |
| Node version | `.node-version` pins `24.24.0`; do not override it with a different `NODE_VERSION` |
| Build command | `npm ci --include=dev && npm run backend:build` |
| Start command | `npm run backend:start` |
| Health check path | `/api/v1/health/ready` |
| Port | Let Render supply `PORT`; do not hard-code a production port |
| Auto-deploy | Keep manual during the first release and smoke tests; enable only after the release process is approved |

The backend listens on `0.0.0.0` and the supplied `PORT`. Startup connects to
MongoDB before opening the HTTP listener. The readiness check returns `503`
until MongoDB is available, so configure valid production environment values
before the first deploy. `/api/v1/health` is liveness only and does not verify
database connectivity.

Use the [environment guide](./environment-variables.md) to add secrets and
origins through Render's environment settings. Do not put secret values in
`render.yaml`, Git, build arguments, or client-side variables.

## Network and database setup

After the Render service exists, obtain its current outbound IP ranges from the
service's **Connect → Outbound** view and add only the required ranges to the
Atlas network access list. Render's shared outbound ranges are region-specific
and shared with other services. Never use `0.0.0.0/0` as a production
allowlist.

Dedicated outbound IPs require a Pro workspace and an additional monthly fee.
Do not enable this option without explicit budget approval. If the shared
ranges are not acceptable, pause and select an approved private or dedicated
networking design before deployment.

Use the production-only URI and a database-scoped account. Set
`MONGODB_DB_NAME=nishant_portfolio`. Run the Phase 2 read-only database
diagnostics before any index work. Do not run seed, index apply, reset, or
TTL-index creation against production without an approved operator, target
verification, and data/retention review. See
[Atlas setup](../database/atlas-setup.md) and
[index operations](../database/indexes.md).

Provision the first Admin only after the production database has been
independently verified and the operator has approved the write. Use
`npm run backend:admin:create` from an authorized environment; the CLI prompts
interactively and does not require placing a password in shell history. Do
not use the content seed command to provision an Admin.

## Release verification

1. Deploy manually from the reviewed `main` commit.
2. Confirm the build and deploy logs contain no secrets and that the service
   reaches healthy status.
3. Test `/api/v1/health`, `/api/v1/health/ready`, `/api/v1/version`, and
   read-only public routes from the [production test plan](./production-testing.md).
4. Verify Admin/Portfolio server-side `BACKEND_API_BASE_URL` values point to
   the HTTPS Render service URL and that Admin mutation origins match the
   exact configured backend allowlist.
5. Record the service URL, deploy commit, region, compute plan, health result,
   database validation status, and operator in the approved operations system.
6. Enable automatic deploys from `main` only after smoke tests, monitoring,
   and rollback ownership are accepted.

## Why there is no `render.yaml`

The repository does not select a Render plan, region, production branch
release, secret values, Atlas network path, or production origins. A Blueprint
could create a cost-bearing service before those decisions are approved.
Dashboard setup is therefore intentional; revisit a Blueprint after the
service plan and infrastructure have been explicitly chosen.

## Cost estimate

As checked on 2026-12-13, Render lists the 0.5 CPU / 512 MB compute plan at
**$7/month** and the 1 CPU / 2 GB plan at **$25/month**. Using the
Frankfurter USD/INR quote of **₹92.42 per USD** dated 2026-12-11, these are
approximately **₹647/month** and **₹2,311/month**, respectively, for Render
compute only. Render's Hobby workspace is listed at $0 plus compute. The
512 MB plan is a lower-cost candidate, not a validated capacity choice;
measure memory, latency, and traffic before selecting it for production.

This is not a full hosting total. Atlas pricing is region/tier-specific and
has not been estimated or provisioned; Phase 2 notes MongoDB's recommendation
of M30 or higher for production. Taxes, bandwidth overages, backup/storage
charges, optional Resend/Cloudinary usage, and a custom domain are excluded.
Pro workspace pricing and dedicated-IP fees are additional; dedicated IPs
require Pro. Re-check provider pricing and exchange rates before approval.

Sources: [Render pricing](https://render.com/pricing),
[Render Node version](https://render.com/docs/node-version),
[web services](https://render.com/docs/web-services),
[health checks](https://render.com/docs/health-checks),
[regions](https://render.com/docs/regions),
[outbound IP ranges](https://render.com/docs/outbound-ip-addresses),
[dedicated IPs](https://render.com/docs/dedicated-ips), and
[USD/INR quote](https://api.frankfurter.dev/v1/2026-12-11?from=USD&to=INR).
