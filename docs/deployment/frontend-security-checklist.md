# Frontend production security checklist

Complete and record these checks before enabling either frontend on a
production domain.

## Vercel project and build

- [ ] Production branch is `main`; first deployment will not come from an
  audit/feature branch.
- [ ] Root Directory is correct (`apps/portfolio` or `apps/admin`), and
  outside-root source inclusion is enabled.
- [ ] Node.js project runtime is explicitly set to `24.x`.
- [ ] Root npm lockfile/workspaces are used; no unreviewed install/build
  overrides or `vercel.json` are present.
- [ ] Secrets are in Vercel's server-side environment variables, never in
  `NEXT_PUBLIC_*`, committed files, or build output.
- [ ] Preview variables point only to isolated staging services. If staging is
  unavailable, do not claim integration readiness.

## API, origin, and authentication

- [ ] `BACKEND_API_BASE_URL` is a verified HTTPS backend origin in Production.
- [ ] Backend `CORS_ORIGINS`/trusted-origin entries are exact HTTPS origins;
  the Admin Production origin is present and Preview origins are not added to
  Production.
- [ ] Admin protected pages validate the session server-side, mutations pass
  the same-origin check, and refresh/logout flows do not expose tokens in JSON
  or browser storage.
- [ ] Admin session cookies are Secure in Production and retain their
  HttpOnly/SameSite protections.
- [ ] Test unauthenticated access to every protected route and BFF API; verify
  redirect/denial without relying on `robots.txt` or `noindex`.
- [ ] Do not use production credentials or create accounts during smoke tests.
- [ ] Contact/analytics endpoints use the expected backend, rate limits, and
  privacy behavior. Only test writes with approved disposable data.

## SEO, content, and assets

- [ ] Portfolio Production `NEXT_PUBLIC_SITE_URL` is the canonical HTTPS
  origin; generated canonical, Open Graph, locale alternate, robots, and
  sitemap URLs use it.
- [ ] Preview deployments disallow indexing. Admin metadata remains `noindex`;
  verify these headers/metadata without treating them as access control.
- [ ] Verify a production build does not publish source maps or secrets. The
  local `.next/static` build checked for this preparation contained no `.map`
  files; verify again against the actual deployment.
- [ ] Verify content is published and translated for all supported locales.
  No PWA manifest or service worker was found; do not claim offline support.
- [ ] Verify remote media URLs and alternative text; no Vercel image hostname
  allowlist or image optimization requirement is currently configured.

## Plan and legal terms

- [ ] Confirm intended use complies with the selected Vercel plan.
- [ ] Review the current [Vercel Terms](https://vercel.com/legal/terms), plan
  limits, billing alerts, and data/model-training language before uploading
  private source or enabling paid features.
- [ ] Do not upgrade, add paid seats, buy a domain, enable paid add-ons, or
  accept billable overages without explicit owner approval.

