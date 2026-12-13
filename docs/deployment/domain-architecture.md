# Production domain architecture

The owner confirmed `kumarnishant.com` and selected replacing the current
`www` site with this Portfolio once deployment targets are ready. RDAP
confirms the domain is registered, but no hosting/provider project is
configured. The migration objective is approved; exact DNS edits remain
blocked until the full zone and provider targets are reviewed.
The former `nishantkumar.dev` Open Graph footer was removed; it was not the
confirmed domain.

## Proposed hostnames

| Purpose | Proposed hostname | Hosting |
| --- | --- | --- |
| Canonical public site | `www.kumarnishant.com` | Vercel Portfolio project (not configured) |
| Apex/root alias | `kumarnishant.com` | Proposed permanent redirect to `www`; currently redirects to the existing `www` site |
| Admin CMS | `admin.kumarnishant.com` | Vercel Admin project (DNS currently NXDOMAIN) |
| Backend API | `api.kumarnishant.com` | Render Backend service (DNS currently NXDOMAIN) |
| Optional email-sending domain | `mail.kumarnishant.com` or another owner-approved subdomain | Resend, only if enabled |

The registrar is identified by public RDAP as PDR Ltd. d/b/a
PublicDomainRegistry.com; current authoritative nameservers are
`ns1.monsterbigapps.com` and `ns2.monsterbigapps.com`. The owner reports registrar account access but needs help locating DNS
management. Authoritative-zone permissions have not been verified. Use only
actual targets shown by Vercel/Render dashboards.

## Existing public DNS and migration warning

The current apex A record is `184.95.60.203`; `www` is a CNAME to
`graphyssl.com`. The apex currently redirects to `https://www.kumarnishant.com/`,
which returns HTTP 200 over a curl-verified TLS connection. This is an
existing website, not a verified Vercel Portfolio deployment. The owner
approved the goal of replacing it after targets are ready. Exact record
changes still require review of the full zone and a final change plan. Current
MX/SPF/DMARC records are documented in the [DNS audit](./dns-configuration.md)
and must be preserved unless the owner separately approves a mail migration.

## Application boundary and cookies

- Portfolio browser requests to `/api/*` are same-origin Next.js routes; the
  Portfolio server calls the Backend API. The browser does not need direct
  cross-origin API access for this flow.
- Admin browser requests to `/admin/api/*` are same-origin BFF routes. The
  Admin server forwards requests and the browser's session cookie to the
  Backend API.
- Backend auth routes validate the forwarded `Origin` for state-changing
  auth/Admin requests. Configure the exact Admin origin; keep CORS credentials
  disabled.
- `portfolio_access` and `portfolio_refresh` cookies are host-only: the
  backend sets no `Domain` attribute and the Admin BFF forwards `Set-Cookie`.
  Their paths are scoped under `/admin`. `SameSite=Lax` and the separate
  subdomains are same-site when they share the confirmed registrable domain.
- Do not configure a parent `COOKIE_DOMAIN`; there is no such supported
  backend setting, and sharing auth cookies with the public/API hosts is
  unnecessary.

## Canonical and crawler policy

The Portfolio uses `NEXT_PUBLIC_SITE_URL` for locale-specific canonical and
Open Graph URLs, sitemap URLs, and the `robots.txt` sitemap entry. The intended
value is `https://www.kumarnishant.com`, but set it only after the Portfolio
host is configured and verified. The current `/` route redirects to `/en`;
that is separate from the apex-to-`www` host redirect.

Admin HTML metadata sets `noindex`; Admin responses now also send
`X-Robots-Tag: noindex, nofollow`. Portfolio `/api/*` and all Backend API
responses now send the same crawler header. Portfolio `robots.txt` disallows
`/api/` and disallows all crawling on Vercel Preview deployments.

## Status

The domain registration and current public DNS/TLS state were read-only
checked; no DNS record was changed. No Vercel/Render custom domain, Portfolio
deployment, Admin/API host, or application origin is verified. See the
[Phase 6 report](../audit/PHASE-6-DOMAIN-CONFIGURATION-REPORT.md).

