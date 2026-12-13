# Frontend deployment

**Status: prepared, not deployed.** There are no verified Vercel projects,
deployment URLs, production domains, or production backend URL. Do not treat
these instructions as evidence of a live deployment.

## Separate Vercel projects

Create one Vercel project per frontend from
[`Nishantkpodhar/nishant-portfolio-v2`](https://github.com/Nishantkpodhar/nishant-portfolio-v2):

| Project | Root Directory | Framework | Production branch |
| --- | --- | --- | --- |
| Public Portfolio | `apps/portfolio` | Next.js | `main` |
| Admin CMS | `apps/admin` | Next.js | `main` |

Use the root `package-lock.json` and npm workspaces. Keep Vercel's automatic
Install Command, Next.js Build Command, and output settings initially; do not
add a `vercel.json` unless an observed build failure requires it. Confirm
**Include source files outside of the Root Directory** is enabled: each
`next.config.ts` sets Turbopack's root to the repository root. Set the project
Node.js version to **24.x** explicitly.

The workspace packages have unique names and are detected from the root lock
file. Vercel documents automatic monorepo detection and filtered installs in
[Using Monorepos](https://vercel.com/docs/monorepos).

## Important first-deployment behavior

Vercel treats the first deployment of a project as a **Production** deployment,
even if it is created from a non-production branch or fails. Before creating
either project or initiating its first deployment:

1. Merge the reviewed changes to `main`; confirm the repository's production
   branch is `main`.
2. Set each project's Root Directory, Node version, and environment variables.
3. Confirm the selected Git repository and deployment environment.
4. Deploy only after the backend and the target environment are ready.

The current checkout is an uncommitted audit branch, not `main`. No deployment
was attempted. See Vercel's
[deployment environments guide](https://vercel.com/docs/deployments/environments).

## Backend dependency and release order

The Phase 3 report confirms there is no production backend URL. Do not point
Preview or Production at `localhost`, and do not point Preview at production
data. Before activating the public site or Admin CMS:

1. Deploy and verify the backend independently.
2. Set `BACKEND_API_BASE_URL` per frontend and environment to an approved HTTPS
   backend origin.
3. Add the exact Admin Production origin to backend `CORS_ORIGINS`. Use a
   separate staging backend and origin for Admin Preview.
4. Verify backend readiness and authentication using approved test accounts
   and disposable test data.
5. Deploy the Portfolio, then activate the Admin only after its backend,
   session, and CORS paths are verified.

Until then the Portfolio will report unavailable content and the Admin cannot
authenticate. Neither app silently substitutes a local backend in a production
deployment.

## Runbooks

- [Public Portfolio Vercel setup](./vercel-public-portfolio.md)
- [Admin CMS Vercel setup](./vercel-admin-cms.md)
- [Frontend environment variables](./frontend-environment-variables.md)
- [Domain and DNS setup](./domain-dns-setup.md)
- [Frontend security checklist](./frontend-security-checklist.md)
- [Frontend production testing](./frontend-production-testing.md)
- [Frontend rollback](./frontend-rollback.md)
- [Phase 4 audit report](../audit/PHASE-4-FRONTEND-DEPLOYMENT-REPORT.md)
- [Phase 3 backend deployment report](../audit/PHASE-3-BACKEND-DEPLOYMENT-REPORT.md)

## Cost and plan decision

Vercel's published pricing lists Hobby at **$0/month** and Pro at **$20/month**.
Hobby is restricted to personal, non-commercial use; confirm that the intended
use qualifies before selecting it. The published Pro plan includes one
deploying seat and a $20 usage credit; additional seats and usage beyond
included amounts can add charges. Two projects on the same team do not, by
themselves, mean two base subscriptions. See the current
[Vercel pricing](https://vercel.com/pricing) and
[Terms of Service](https://vercel.com/legal/terms) before deciding.

At the indicative rate **₹92.42 per USD (2026-12-11)**, $20 is approximately
**₹1,848/month**, before taxes, card/foreign-exchange charges, additional seats,
and usage overages. This is an estimate, not a quote. No plan was selected or
upgraded, no payment method was added, and no domain purchase was made for
that deployment phase. The owner later confirmed the existing
`kumarnishant.com`; it has not been connected to these Vercel projects. The
included `vercel.app` deployment domains can be used without buying a custom
domain.

