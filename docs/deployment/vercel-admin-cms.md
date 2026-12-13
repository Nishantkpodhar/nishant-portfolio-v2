# Vercel: Admin CMS

**Status: setup documented; no Vercel project or live deployment verified.**

## Project settings

| Setting | Value |
| --- | --- |
| Git repository | `Nishantkpodhar/nishant-portfolio-v2` |
| Root Directory | `apps/admin` |
| Framework Preset | Next.js |
| Production Branch | `main` |
| Node.js Version | `24.x` |
| Install Command | Automatic npm/workspace detection |
| Build Command | Next.js default (`next build`) |
| Output Directory | Next.js default |
| Include files outside Root Directory | Enabled; verify in project settings |

The Admin Next config resolves Turbopack's root to the repository root. Keep
the root npm lockfile and automatic workspace detection unless Vercel logs
prove a custom command is needed. There is no `vercel.json` requirement.

Local checks from the repository root:

```sh
npm run test --workspace=@nishant-portfolio/admin
npm run typecheck --workspace=@nishant-portfolio/admin
npm run lint --workspace=@nishant-portfolio/admin
npm run build --workspace=@nishant-portfolio/admin
```

## Backend and authentication prerequisites

Set `BACKEND_API_BASE_URL` to a verified HTTPS backend origin in both
Production and Preview. Production Admin BFF and session checks reject an
insecure backend URL. The Phase 3 report confirms that no production backend
URL exists; the Admin is not ready for activation.

The Admin calls its same-origin `/admin/api/v1/...` BFF. The BFF forwards
requests and cookies server-to-server; authentication tokens are not returned
in browser JSON or stored in browser storage. The protected layout validates
the session before loading Admin content. Keep the Admin origin's HTTPS
scheme, cookie behavior, and backend origin allowlist aligned.

- Add only the exact Production Admin origin to the backend's production
  `CORS_ORIGINS`/trusted-origin configuration.
- Use an isolated staging backend, test users, and Preview origin for Preview.
- Never point Preview at production authentication or data. Do not add a
  temporary Preview hostname to production CORS as a shortcut.
- Admin's `noindex` metadata is not an authentication boundary. Keep all
  protected pages and BFF mutations protected by server-side session and
  origin checks.
- Do not submit production credentials or create production users during
  smoke testing.

The root `/` redirects to `/admin`; the sign-in page is `/admin/login`. Without
a working backend, login/session checks cannot succeed. A locally rendered
login form is not evidence that authentication is operational.

## First production deployment

Set the production branch to `main`, configure the project and production
backend URL, and verify backend readiness, CORS, cookies, and approved
operator access before the first deployment. The first Vercel deployment is
Production even from another branch. No Admin URL or deployment was created.

