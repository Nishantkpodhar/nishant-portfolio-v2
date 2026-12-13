# Production operations runbook

**Current status:** The application is not deployed. This is a handover
procedure for after Vercel, Render, and Atlas are authorized and verified.
Never use example/local URLs as production endpoints.

## Admin access and content

Expected Admin URL after deployment:
`https://admin.kumarnishant.com/admin/login`. It currently does not resolve.
Use only the administrator account provisioned by the authorized owner; no
production account or credentials were checked.

For content changes:

1. Sign in through the verified HTTPS Admin host.
2. Open the required module and enter content for all supported locales
   (`en`, `hi`, `de`, `fr`, `es`).
3. Save as a draft, check required translations and media alt text, then
   preview the public page.
4. Publish only after owner review. Existing published changes may require an
   explicit republish.
5. Verify the public page and locale after publishing.

See [CMS content management](../admin/cms-content-management.md) and
[Admin activation](../admin/admin-activation.md).

## Modules

- **Projects, skills, experience, about, settings:** manage localized
  records; validate and preview before publish. Current settings scope is
  `portfolio-ui`, not domain/provider configuration.
- **Media:** upload approved assets through the Media Library; verify
  localized alt text and reference usage. Do not delete referenced or
  production assets casually. See [media management](../admin/media-management.md).
- **Messages:** inspect/update message status only; do not export message
  contents into logs or reports. See [message management](../admin/message-management.md).
- **Analytics:** review aggregate consented metrics. Source policy uses
  90-day PageView/VisitorSession TTL; actual Atlas index/retention state is
  not verified. See [analytics management](../admin/analytics-management.md).

## Backend, deployments, and incidents

- Use Render logs and health/readiness only after a service exists. Redact
  credentials, cookies, contact details, and request bodies.
- Deploy approved commits through the configured provider workflow; current
  branch `audit/phase-1-security-and-readiness` is not a production release.
- To inspect Backend logs, select the authorized Render service and deployment
  in its dashboard; filter by timestamp/request ID and keep request bodies,
  cookies, contact contents, and secrets out of incident notes.
- Follow the [release checklist](./production-release-checklist.md),
  [monitoring guide](./production-monitoring.md), and
  [rollback procedure](./rollback-procedure.md).
- For database outage, inspect provider status and readiness; do not disable
  authentication, weaken CORS, or broaden Atlas network access.

## Domain and secret management

- Domain registrar: PDR Ltd. d/b/a PublicDomainRegistry.com; public RDAP
  expiry is 2027-08-18. Renewal price and auto-renew are unknown.
- Current nameservers are `ns1.monsterbigapps.com` and
  `ns2.monsterbigapps.com`; DNS manager location remains unverified. Do not
  change nameservers during routine troubleshooting.
- Preserve existing Google MX/SPF/DMARC unless a separate mail migration is
  approved.
- Rotate environment secrets only in the relevant provider secret manager.
  Identify the owning service, set the new value in the secret manager,
  redeploy/restart only through the approved workflow, run health and
  authentication checks, then revoke the old value when safe. Never paste
  secrets into chat, source, logs, shell history, or this runbook.
- See [domain security and renewal](../deployment/domain-renewal-and-security.md),
  [environment variables](../deployment/production-environment-variables.md),
  and [Admin authentication](../admin/admin-authentication.md).

## Recovery

No Atlas backup/restore or Vercel/Render rollback has been verified. Stop
nonessential writes during data incidents and follow
[backup and recovery](./backup-and-recovery.md) before any restoration.

