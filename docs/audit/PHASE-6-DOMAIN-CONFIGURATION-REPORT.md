# Phase 6 — Domain configuration & production integrations

**Report date:** 2026-12-14

**Overall status: BLOCKED for production configuration.** Repository-side
audits, guarded configuration changes, and documentation are complete. The
owner confirmed `kumarnishant.com`, and public registration/DNS/TLS evidence
was collected read-only. No DNS/provider change, deployment, account login,
external provider write, production email, or production data operation
occurred.

## Readiness evidence

Phase 1 confirms no hosting settings or live provider verification. Phase 2
confirms Atlas, network access, indexes, backup, and connectivity are not
verified. Phase 3 confirms no Render service/API URL, Atlas URI, production
origins, or observed proxy-hop count. Phase 4 confirms no Vercel project or
frontend URL. Phase 5 confirms Admin activation is blocked, no production
account was checked, and no live CMS integration was tested. The owner
confirmed the domain and selected replacing the current `www` site with this
Portfolio after hosting targets are ready. Registrar access is owner-reported,
but the DNS manager and provider account access remain unverified.

The literal `nishantkumar.dev` appeared in the former Open Graph artwork. The
image footer was removed; it was not treated as the approved domain.

## A. Domain details

| Item | Result |
| --- | --- |
| Domain | `kumarnishant.com`; owner confirmed it is owned |
| Public registration status | Registered; Verisign RDAP checked 2026-12-14 |
| Registrar | PDR Ltd. d/b/a PublicDomainRegistry.com |
| Expiry | 2027-08-18 (RDAP) |
| Registry status | `client transfer prohibited` |
| Nameservers | `ns1.monsterbigapps.com`, `ns2.monsterbigapps.com` |
| DNSSEC | Delegation reported unsigned |
| Registrar account access | Owner-reported; not accessed |
| Authoritative DNS account access | NOT VERIFIED; owner needs help locating DNS management |
| MFA, auto-renewal, WHOIS privacy, recovery settings, renewal price | NOT VERIFIED |
| Purchase/transfer/payment | None attempted; domain is already registered |

The migration objective is approved, conditional on provider targets being
ready. Registrar or nameserver migration is not needed. See [domain security
and renewal](../deployment/domain-renewal-and-security.md) and the [cost
estimate](../deployment/production-cost-report.md).

## B. DNS configuration

Public recursive DNS was checked on 2026-12-14. This is not a full
authoritative-zone export; no DNS account was accessed and no records were
changed.

| Host/name | Type | Observed value | Status |
| --- | --- | --- | --- |
| `@` | A | `184.95.60.203` | Existing apex site |
| `www` | CNAME | `graphyssl.com.` | Existing site; HTTP GET returns 200 |
| `@` | NS | `ns1.monsterbigapps.com.`, `ns2.monsterbigapps.com.` | Current authoritative nameservers |
| `@` | MX | `0 ASPMX.L.GOOGLE.COM.`, `1 smtp.google.com.` | Existing mail; preserve |
| `@` | TXT | `v=spf1 ip4:66.85.148.138 +a +mx +ip4:184.95.34.162 ~all` | Existing SPF; preserve |
| `_dmarc` | TXT | `v=DMARC1; p=none;` | Existing DMARC; preserve |
| `@` | CAA / AAAA | No records returned | No record observed |
| `admin`, `api` | A/CNAME | NXDOMAIN | No Admin/API host observed |

TTL values were not recorded. DKIM selectors and other TXT records were not
inventoried. The existing `www` CNAME targets `graphyssl.com`; this is an
existing website, not a verified Portfolio deployment. The owner approved the
migration objective, but exact record changes remain pending full-zone and
provider-target review. Exact Vercel/Render targets are unavailable, so no
planned web records can yet be supplied. Preserve all existing mail records.

## C. Hosting configuration

| Target | Status |
| --- | --- |
| Public Portfolio custom domain | BLOCKED — no Vercel project or targets; owner approved migration objective, conditional on targets |
| Admin CMS custom domain | BLOCKED — no Vercel project; `admin.kumarnishant.com` is NXDOMAIN |
| Backend API custom domain | BLOCKED — no Render service; `api.kumarnishant.com` is NXDOMAIN |
| Deployment/branch | BLOCKED — no live deployment; checkout is an uncommitted audit branch |

## D. SSL verification

| Host | HTTPS | Certificate | Redirect |
| --- | --- | --- | --- |
| `kumarnishant.com` | GET redirects; curl TLS validation succeeded | Handshake verified; root cert details not separately extracted | One redirect to `https://www.kumarnishant.com/` |
| `www.kumarnishant.com` | GET returned HTTP 200; curl TLS validation succeeded | `CN=www.kumarnishant.com`, Let's Encrypt YE1; valid 2026-11-18 12:53:25 to 2027-02-16 12:53:24 GMT | Final existing site |
| `admin.kumarnishant.com` | NOT AVAILABLE | NOT CHECKED | DNS NXDOMAIN |
| `api.kumarnishant.com` | NOT AVAILABLE | NOT CHECKED | DNS NXDOMAIN |

The public certificate and site belong to the current Graphy SSL destination;
they are not evidence of TLS configuration for this Portfolio. A HEAD request
returned 405, so the public status was verified with GET instead.

## E. Integration status

| Integration | Status | Verification |
| --- | --- | --- |
| MongoDB Atlas | BLOCKED | No account/cluster/URI/readiness/index/backup check |
| Cloudinary | SOURCE IMPLEMENTED; NOT CONFIGURED | Signed upload path and server-only secrets reviewed; no provider call |
| Resend | OPTIONAL SOURCE IMPLEMENTED; NOT CONFIGURED | Contact notification occurs after persistence; no key/domain/DNS/delivery |
| CORS | SOURCE CONFIGURED; PRODUCTION BLOCKED | Exact origin validation and safe preflight tests exist; production origins absent |
| Authentication cookies | SOURCE CONFIGURED; PRODUCTION BLOCKED | HttpOnly/SameSite/Secure/path settings reviewed; no live headers/session |
| Public API | SOURCE IMPLEMENTED; PRODUCTION BLOCKED | Published-only locale API and no-store behavior reviewed |
| Admin API | SOURCE IMPLEMENTED; PRODUCTION BLOCKED | Authenticated same-origin BFF reviewed; no deployed backend |

## F. SEO verification

| Item | Source evidence | Production status |
| --- | --- | --- |
| Canonical domain | Locale canonical URLs derive from `NEXT_PUBLIC_SITE_URL`; intended Portfolio host is `https://www.kumarnishant.com` | BLOCKED; no Portfolio deployment or provider targets |
| Sitemap | Localized entries for the five supported locales | Source verified; live URL not checked |
| Robots | Preview disallows all; public production robots disallows `/api/` and references sitemap | Source verified; live URL not checked |
| HTTP/HTTPS and apex/www redirects | App redirects `/` to `/en`; host-level canonical redirect requires Vercel settings | BLOCKED |
| Open Graph | Localized title/description/canonical URL/site name/locale and generated localized image route | Source verified; actual share preview not checked |
| Structured data | No JSON-LD/structured-data source found | NOT IMPLEMENTED/NOT VERIFIED |
| Admin indexing | Admin metadata is `noindex`; Admin responses now have `X-Robots-Tag: noindex, nofollow` | Code configured; live headers not checked |
| API indexing | Portfolio `/api/*`, Admin routes, and Backend API now send `X-Robots-Tag: noindex, nofollow`; Portfolio robots also disallows `/api/` | Code configured; live headers not checked |

No Portfolio canonical URL, production metadata, sitemap, robots file, or
actual search engine state was tested. The currently live website is not
verified to be this repository's Portfolio.

## G. Cost estimate

Provider pricing reviewed on 2026-12-14; conversion uses Frankfurter's
2026-12-11 USD/INR value of 92.42. The owner already owns
`kumarnishant.com`; its purchase and renewal charges are unknown because no
registrar account/billing access was used. No new purchase or transfer is
recommended.

Service estimates (not selected plans):

- Vercel Hobby is $0; Pro is $20/month (~₹1,848) before usage/seats.
- Render's smallest paid web compute is $7/month (~₹647); 1 CPU is $25
  (~₹2,311). Workspace features may add $25/month for Pro.
- Atlas Free is $0 for exploration; Flex is up to $30/month (~₹2,773);
  Dedicated begins at $56.94/month (~₹5,262), region/backup dependent.
- Cloudinary Free lists 25 monthly credits; Plus lists $99/month or
  $89/month-equivalent on annual billing. Resend Free lists 3,000 emails/mo
  (100/day); Pro lists $20/mo.
- Illustrative production baseline is $83.94/month (~₹7,758), or
  $108.94/month (~₹10,068) if a Render Pro workspace is needed, before tax,
  usage, backups, domain, optional paid media/email, and monitoring.

See the [cost estimate and sources](../deployment/production-cost-report.md).
No paid service was activated.

## H. Security report

- **Domain/registrar/DNS:** owner confirms `kumarnishant.com`; public RDAP
  identifies PDR Ltd. and `client transfer prohibited`; DNSSEC delegation is
  unsigned. Account MFA, auto-renewal, DNS permissions, privacy, and recovery
  settings NOT VERIFIED.
- **TLS:** existing `www` website certificate verified through
  2027-02-16 12:53:24 GMT; it is not the Portfolio deployment. Admin/API
  names are NXDOMAIN.
- **Existing web/mail records:** apex and `www` route to an existing website;
  Google MX, SPF, and DMARC are present. The owner approved replacing the
  website after targets are ready; no changes were made. Preserve mail records
  unless a separate mail migration is explicitly approved.
- **Secrets:** no provider secret values accessed; private local `.env` files
  were not read. No production environment variables were changed.
- **Email authentication:** public MX/SPF/DMARC records were observed and
  documented; no DKIM selector or full zone inventory was checked. No records
  were created.
- **API security:** source uses exact origin validation, no credentialed CORS,
  server-side Admin BFF, scoped host-only auth cookies, and protected backend
  routes. No live request was made.
- **Crawler boundaries:** added `X-Robots-Tag: noindex, nofollow` for Backend
  API responses, Admin routes, and Portfolio API routes; public pages remain
  indexable.
- **Configuration safety:** Admin BFF and session checks now fail closed when
  `BACKEND_API_BASE_URL` is unset in production. Local development retains
  its localhost fallback.
- **Email retry gap:** Resend notification idempotency is not implemented or
  verified; do not retry uncertain customer submissions.

## I. Phase completion checklist

| Objective | Status |
| --- | --- |
| Inspect Phase 1–5 reports and source configuration | DONE (repository evidence) |
| Confirm domain purchased/availability | DONE; owner confirmed, registration verified by RDAP |
| Identify registrar and renewal/security details | PARTIALLY DONE; public registrar/expiry/status verified, account controls and renewal cost unknown |
| Inspect public DNS | PARTIALLY DONE; public recursive answers captured, not a full zone export |
| Configure public Portfolio custom domain | BLOCKED; no Vercel project/targets; migration objective approved once targets are ready |
| Configure Admin custom domain | BLOCKED; no Vercel project, DNS NXDOMAIN |
| Configure Backend API custom domain | BLOCKED; no Render service, DNS NXDOMAIN |
| Edit DNS and preserve records | BLOCKED; DNS manager not located, full zone and exact targets unavailable |
| Verify DNS propagation to Vercel/Render | BLOCKED; provider targets unavailable |
| Verify current public TLS/redirect | DONE for the existing website only; app hosting not verified |
| Configure production environment variables | BLOCKED; provider access/domains absent |
| Verify CORS/cookies live | BLOCKED |
| Configure/test Cloudinary | BLOCKED |
| Configure/test Resend/email authentication | BLOCKED |
| Verify SEO/canonical/sitemap/robots live | PARTIALLY DONE (source changes only) |
| Add crawler response headers | DONE (source-level; live check blocked) |
| Remove Admin localhost fallback in Production | DONE; regression test added |
| Production integration/E2E | BLOCKED |
| Write requested operating documentation | DONE |
| Confirm account MFA/security settings | BLOCKED |
| Prepare cost estimate | DONE (service estimates; existing domain renewal cost unknown) |

### Repository validation

| Check | Result |
| --- | --- |
| Backend tests | PASS: 75/75, with `MONGODB_URI` explicitly unset |
| Admin tests | PASS: 39/39 |
| Portfolio tests | PASS: 20/20 |
| Backend/Admin/Portfolio typechecks and linters | PASS |
| Backend and Admin production builds | PASS |
| Portfolio production build | PASS using `https://portfolio.example.invalid` only as a local build placeholder |
| Isolated localhost production smoke | Admin login 200; Admin BFF and Portfolio API returned expected 503 without a backend, all with `X-Robots-Tag: noindex, nofollow` |
| Live DNS, TLS, providers, integrations, and production E2E | NOT RUN / BLOCKED |

## J. Phase 7 readiness

**NOT READY.** The owner selected replacing the existing public website after
deployment targets are ready. Phase 7 production testing/monitoring/launch
depends on locating DNS management and exporting the complete zone,
Vercel/Render project access, verified Atlas and backup status, deployed HTTPS
origins, approved test credentials, resolved Admin password-recovery/RBAC
decision, email retry behavior, and passing staging integration tests. No
production test or launch claim is made.

Phase 7's local validation and production blockers are documented in the
[production test results](../qa/production-test-results.md).

## Documentation

- [Domain architecture](../deployment/domain-architecture.md)
- [DNS configuration](../deployment/dns-configuration.md)
- [Vercel custom domains](../deployment/vercel-custom-domains.md)
- [Render custom domain](../deployment/render-custom-domain.md)
- [SSL/HTTPS](../deployment/ssl-https-configuration.md)
- [Production environment variables](../deployment/production-environment-variables.md)
- [Cloudinary setup](../integrations/cloudinary-setup.md)
- [Resend setup](../integrations/resend-email-setup.md)
- [CORS/cookies](../integrations/cors-cookie-configuration.md)
- [Production integration tests](../deployment/production-integration-testing.md)
- [Domain security/renewal](../deployment/domain-renewal-and-security.md)
- [Production cost estimate](../deployment/production-cost-report.md)

