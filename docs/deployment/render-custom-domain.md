# Render API custom domain

**Status: BLOCKED — no Render service or API URL exists.** The intended API
host is `api.kumarnishant.com`, which currently returns NXDOMAIN. No service
was created, billed, or modified.

## Safe operator sequence

1. Obtain authorized Render access and an approved service/plan/region.
   Confirm the actual Backend service and production branch before changing
   settings.
2. Add `api.kumarnishant.com` to that web service's **Settings → Custom
   Domains**.
3. Copy the exact DNS target and any verification record shown by Render.
   Do not guess or reuse an old `onrender.com` target.
4. Inspect the existing DNS zone, conflicts, and AAAA records. Render's
   current guide warns about AAAA records for its custom domain; obtain
   approval before changing any existing record.
5. Add only the approved record and verify it in Render.
6. Wait for Render's managed TLS certificate to become valid. Render documents
   automatic HTTP-to-HTTPS redirects for verified custom domains.
7. Check `GET https://api.kumarnishant.com/api/v1/health` (liveness) and
   `GET /api/v1/health/ready` (MongoDB readiness). A 200 liveness response
   alone is not proof of database readiness.
8. Verify version and expected API behavior; compare the old Render URL and
   custom URL. Keep the Render-provided hostname available until all clients
   and checks pass.
9. Update the Vercel `BACKEND_API_BASE_URL` settings and redeploy only after
   the custom API origin has passed HTTPS and readiness checks.
10. Do not disable the old Render hostname until migration and rollback are
    verified.

The application's production parser requires exact HTTPS `CORS_ORIGINS`, a
signing secret, MongoDB, and an observed nonzero `TRUST_PROXY_HOPS`. A custom
hostname does not establish the correct proxy hop count. Confirm it from the
actual Render ingress path; do not guess.

## Current evidence

Public DNS currently returns NXDOMAIN for `api.kumarnishant.com`. No TLS,
health/readiness, API, or old-host behavior was tested. The Phase 3 report
says no Render service, Atlas connection, production origins, or verified
proxy-hop count is available.

Official guide: [Custom Domains on Render](https://render.com/docs/custom-domains).

