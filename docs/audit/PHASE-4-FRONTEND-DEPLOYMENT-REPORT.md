# Phase 4: Frontend deployment preparation report

**Status: prepared; not deployed.** This report distinguishes local evidence
from blocked production checks.

## Outcome

- No Vercel project was created or configured. The Vercel CLI/account is not
  available in this checkout, and no production URLs were verified.
- No Vercel deployment, domain/DNS change, paid plan upgrade, production
  backend request, production authentication, or production write was made.
- The Phase 3 report confirms no deployed backend URL. Do not point either
  frontend at a guessed or localhost production backend.
- Phase 5 activation remains blocked on a verified backend, target origins,
  environment values, and authorized test credentials.

## Repository audit

- The repo is an npm-workspace monorepo with a root `package-lock.json` and
  separate `apps/portfolio` and `apps/admin` Next.js applications.
- Recommended Vercel roots are `apps/portfolio` and `apps/admin`. Both Next
  configs set Turbopack root to the repository root; Vercel's
  outside-root source inclusion must be enabled and verified.
- Both apps use Next.js 16.4.6 and require the Node 24.x project setting
  documented in the runbooks. Vercel's first deployment is Production, so
  `main` must be configured before either first deployment.
- Portfolio supports `en`, `hi`, `de`, `fr`, and `es`, uses same-origin
  server routes for backend access, and generates canonical/locale metadata,
  `robots.txt`, and `sitemap.xml`. Without the backend, content cannot load.
- Admin uses same-origin BFF routes and server-side session validation. Its
  metadata is `noindex`; this does not replace authentication. Production
  backend URL, trusted Admin origin, session, and CORS behavior remain
  unverified.
- No PWA manifest or service worker was found. Admin CMS remote media uses
  unoptimized image rendering. No `.map` files were found in either local
  `.next/static` production build.
- Source review found mobile navigation toggles with `aria-expanded`, the
  Portfolio locale menu has keyboard handling, theme selection honors stored
  and system preferences, and the analytics consent UI honors DNT/GPC. These
  observations do not replace screen-reader or cross-browser testing.
- Current checkout branch is `audit/phase-1-security-and-readiness` with
  existing uncommitted Phase 1–3 work. This work was preserved; no commit was
  made.

## Change made

Portfolio SEO previously fell back to `https://your-domain.com` during a
production build, which could silently emit incorrect canonical, robots, and
sitemap URLs. Production now requires an explicit HTTPS site origin and rejects
the repository's example-domain placeholders. Preview
deployments may derive their host from Vercel's `VERCEL_URL`, and Preview
`robots.txt` disallows indexing. Vercel Production must still be configured
with the actual verified origin; local example values are not production
settings.

## Local validation

| Check | Result |
| --- | --- |
| Portfolio tests | Passed: 20 tests |
| Admin tests | Passed: 38 tests |
| Portfolio lint and typecheck | Passed |
| Admin lint and typecheck | Passed |
| Portfolio production build | Passed with `NEXT_PUBLIC_SITE_URL=https://portfolio.example.invalid` for local build only |
| Admin production build | Passed |
| Portfolio dependency audit | `npm audit`: 0 vulnerabilities |
| Admin dependency audit | `npm audit`: 0 vulnerabilities |
| Browser smoke check | Local production servers only; Portfolio showed its backend-unavailable state against an intentionally unreachable loopback backend; Admin login rendered without credentials; no horizontal overflow in either rendered state at 390px |

The local build placeholder is not a production URL. No live data, credentials,
or production endpoints were used. The Admin's backend-dependent login,
session, and protected workflows were not validated.
Mobile navigation, theme/locale switching, consent choices, and screen-reader
behavior were not exercised in a browser.

## Platform and cost notes

The setup uses two independent Vercel projects. Pricing/terms were checked
against Vercel's published pages on 2026-12-14: Hobby is $0 but restricted to
personal/non-commercial use; Pro is listed at $20/month, with included usage
and usage/seat charges subject to the current plan. One shared team with two
projects does not inherently mean two base subscriptions. The illustrative
conversion is ₹92.42/USD (2026-12-11), making $20 approximately ₹1,848/month
before taxes, foreign-exchange fees, seats, and usage. No plan or paid option
was selected.

## Remaining blockers

- Verified backend production URL, operational readiness, and exact
  Production Admin origin/CORS configuration.
- Isolated Preview backend and test credentials for Admin integration.
- Vercel account/project access and explicit approval to create projects and
  perform the first Production deployment.
- Approved production branch commit on `main`; current branch is uncommitted.
- Production domains and DNS owner approval, if custom domains are desired.
- Verified production authentication, API writes, browser accessibility/
  responsive behavior with actual content, and performance measurements.

See the [frontend deployment runbook](../deployment/frontend-deployment.md)
and [Phase 3 backend report](./PHASE-3-BACKEND-DEPLOYMENT-REPORT.md).

