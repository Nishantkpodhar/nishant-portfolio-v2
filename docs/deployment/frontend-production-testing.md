# Frontend production testing

This checklist is for an approved deployment. There is no live deployment or
production backend to test at present.

## Local release gate

Run from the repository root:

```sh
npm run test --workspace=@nishant-portfolio/portfolio
npm run typecheck --workspace=@nishant-portfolio/portfolio
npm run lint --workspace=@nishant-portfolio/portfolio
NEXT_PUBLIC_SITE_URL=https://portfolio.example.invalid npm run build --workspace=@nishant-portfolio/portfolio

npm run test --workspace=@nishant-portfolio/admin
npm run typecheck --workspace=@nishant-portfolio/admin
npm run lint --workspace=@nishant-portfolio/admin
npm run build --workspace=@nishant-portfolio/admin
```

Use the local placeholder only for the build check. Vercel Production needs the
verified Portfolio origin. Do not use a production backend for local testing.

## Preview checks

- [ ] Confirm the Vercel deployment is Preview, not Production, and that
  `robots.txt` disallows indexing.
- [ ] At desktop and mobile widths, inspect Portfolio navigation, locale
  switching, light/dark theme, content loading/error states, privacy/analytics
  controls, form validation, and keyboard focus.
- [ ] Check the same Portfolio routes in all five locales (`en`, `hi`, `de`,
  `fr`, `es`) and verify metadata language alternates.
- [ ] Inspect browser console/network errors and verify backend requests use
  the approved staging origin. Never submit production contact details.
- [ ] On Admin, test login, refresh, protected route redirect, logout, CSRF/
  same-origin rejection, and one disposable content workflow against staging.
  Do not test with production credentials or write production content.
- [ ] Confirm failed backend requests show an explicit unavailable state and
  do not expose stack traces, secrets, or token values.

## Production checks after approval

- [ ] Verify the production host, HTTPS certificate, canonical redirect, and
  expected root/locale path.
- [ ] Verify `robots.txt`, `sitemap.xml`, canonical URLs, language alternates,
  Open Graph metadata, and Admin `noindex`.
- [ ] Verify Portfolio data and approved disposable contact/analytics tests
  against the production backend, then remove/expire test data as agreed.
- [ ] Verify Admin login/session refresh/logout and unauthenticated access
  restrictions using an approved operator and test account.
- [ ] Monitor Vercel and backend logs for errors, rate limits, and function
  failures; do not log environment values or tokens.
- [ ] Record real response timings, cache behavior, and Core Web Vitals only
  after a representative deployment and content set exist. No Lighthouse or
  production performance measurements have been taken.

## Current local observations

- Both production builds rendered locally with isolated loopback backend
  values. The Portfolio displayed its explicit unavailable-content state when
  that backend was intentionally unreachable; no live content was loaded.
- The Admin login page rendered locally, but backend-dependent session/auth
  flows were unavailable. No credentials were submitted.
- At a 390px viewport, the rendered Portfolio unavailable state and Admin login
  page had no horizontal overflow. This does not validate the full Portfolio
  content or authenticated Admin dashboard layout.
- No live browser, authentication, API integration, production DNS, or
  performance result is implied by these checks.

