# Production integration testing

**Status: BLOCKED — no Portfolio Production deployment, Vercel projects,
Render service, Atlas cluster, account, or provider credentials are
available.** The existing public domain currently serves a different site;
public HTTP/TLS checks do not validate this application's integrations. The
local unit suites do not replace these checks. Do not send customer emails, run
destructive CRUD, or create production test content.

## Gate before testing

- Owner-approved migration objective, identified DNS owner, and complete
  current-zone inventory. The migration objective is approved; the DNS owner
  and full-zone inventory are still pending.
- Vercel Production and isolated Preview projects, with correct branch and
  environment separation.
- Render API hostname and valid HTTPS certificate.
- Atlas production/staging target, readiness, indexes, backups, and approved
  test identity.
- Verified CORS origins, host-only secure cookies, and proxy hop count.
- Staging Cloudinary/Resend configuration or explicit N/A decision.
- User approval for every production write, admin credential, and test email.

## Staging matrix

| Area | Safe test | Evidence |
| --- | --- | --- |
| Domains/DNS | Resolve apex/www/admin/api and compare to provider targets | DNS answers, provider verification |
| HTTPS | Browser, HTTP redirect, certificate SAN/expiry/chain, no mixed content | Sanitized status and expiry |
| Backend | Liveness `/api/v1/health`; readiness `/api/v1/health/ready`; version | Status codes and deployment ID |
| CORS/CSRF | Approved Admin origin succeeds; untrusted/missing mutation origin rejected; preflight methods/headers | Status and safe response codes |
| Auth | Login, session, refresh, page reload, logout, unauthorized request | Cookie flags without values; no passwords/tokens |
| CMS | Create/update/publish/unpublish/delete disposable records; public view sees only published data | Approved test record IDs and outcomes |
| Media | Upload one approved disposable image; verify public rendering and limits; delete only that test asset | Provider state and non-sensitive ID |
| Contact/email | One disposable submission to approved test mailbox; confirm persistence and notification result | Sanitized message ID/delivery result |
| Analytics | Consent accepted/rejected, DNT/GPC, dashboard range, retention/index checks | Counts only; no personal visitor data |
| SEO | Canonical/locale alternates, sitemap, robots, redirects, Admin/API `X-Robots-Tag` | URLs/status/header values |

Do destructive/write tests only in isolated staging. For Production, use
approved read-only smoke tests first. Never run cleanup against user content
or media.

## Production smoke checks after approval

1. Confirm DNS and TLS for all three hostnames.
2. Check liveness and readiness, then one public published-content read.
3. Check Admin login and protected route only with the approved account.
4. Check contact form only if an approved test recipient and deduplication
   behavior are established.
5. Check public canonical, locale, sitemap, robots, and crawler headers.
6. Record timestamp, deployment ID, status codes, and sanitized logs; exclude
   cookies, tokens, private contact content, and provider secrets.

## Current local validation

Current repo-side tests verify Auth/CMS/SEO mechanics. Public DNS and TLS
were checked for the existing Graphy SSL site only; no application
integrations, provider dashboards, or production E2E were checked. Record the
exact local test/build commands in the Phase 6 report rather than describing
them as production passes.

