# Vercel: Public Portfolio

**Status: setup documented; no Vercel project or live deployment verified.**

## Project settings

| Setting | Value |
| --- | --- |
| Git repository | `Nishantkpodhar/nishant-portfolio-v2` |
| Root Directory | `apps/portfolio` |
| Framework Preset | Next.js |
| Production Branch | `main` |
| Node.js Version | `24.x` |
| Install Command | Automatic npm/workspace detection |
| Build Command | Next.js default (`next build`) |
| Output Directory | Next.js default |
| Include files outside Root Directory | Enabled; verify in project settings |

The repository root contains `package-lock.json` and the npm workspace
definition. The app's Next config resolves the Turbopack root to the repository
root, so source files outside `apps/portfolio` must be included. Start with
Vercel's automatic settings; only customize install/build commands to fix a
verified build problem.

For local checks from the repository root:

```sh
npm run test --workspace=@nishant-portfolio/portfolio
npm run typecheck --workspace=@nishant-portfolio/portfolio
npm run lint --workspace=@nishant-portfolio/portfolio
NEXT_PUBLIC_SITE_URL=https://portfolio.example.invalid npm run build --workspace=@nishant-portfolio/portfolio
```

The `.invalid` origin is a local build-only placeholder. Never configure it in
Vercel. Production requires the actual HTTPS Portfolio origin as
`NEXT_PUBLIC_SITE_URL`.

## Environment variables

Configure variables separately for Production and Preview. See
[frontend-environment-variables.md](./frontend-environment-variables.md) for
scope and safety requirements.

- Production: actual HTTPS `NEXT_PUBLIC_SITE_URL` and verified HTTPS
  `BACKEND_API_BASE_URL`.
- Preview: an isolated staging `BACKEND_API_BASE_URL`. If
  `NEXT_PUBLIC_SITE_URL` is unset, the app uses Vercel's generated
  `VERCEL_URL` for Preview metadata and disallows indexing.
- Configure Resend credentials only if email notifications are approved and
  enabled. A portfolio contact submission writes to the configured backend;
  test only with disposable data and prior approval.

Never copy a local `.env` file to Vercel. `NEXT_PUBLIC_CONTACT_EMAIL` is
intentionally public. Other listed values are server-side.

## Routes and runtime behavior

- `/` redirects to `/en`. The supported locale routes are `/en`, `/hi`, `/de`,
  `/fr`, and `/es`.
- `/api/portfolio`, `/api/contact`, and `/api/analytics/page-view` are Next.js
  server routes; public content is fetched server-to-server from the backend.
- Without a valid backend URL or a responsive backend, public content returns
  an unavailable state. This is not a successful content deployment.
- The site generates canonical metadata, locale alternates, Open Graph images,
  `robots.txt`, and `sitemap.xml`. Production `NEXT_PUBLIC_SITE_URL` is
  required and must be an HTTPS origin.
- Vercel Preview `robots.txt` disallows indexing. Admin metadata is also
  `noindex`; robots directives are not access control.
- Remote CMS images use unoptimized Next Image rendering; no remote image
  hostname allowlist is configured. No service worker or PWA manifest was
  found.

## First production deployment

Set `main` as the production branch before the first deployment. Vercel's
first deployment is Production regardless of branch, so do not import/deploy
from the current audit branch. Add the verified environment values first,
verify the production domain in Vercel, then deploy only an approved commit on
`main`. No deployment URL currently exists.

