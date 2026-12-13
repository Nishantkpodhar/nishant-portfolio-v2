# Phase 8 release checklist

**Recommendation: NO-GO for production deployment until the blocked items and
operational prerequisites below are resolved.** No deployment was performed.

## Completed locally

- [x] Backend, Admin, and Portfolio TypeScript checks, ESLint, tests, and
  production builds passed during Phase 8.
- [x] Post-audit contact persistence, Admin inbox, and opt-in visitor analytics
  follow-up: backend 55 tests, Admin 38 tests, Portfolio 16 tests; all three
  typechecks, lint runs, and production builds passed.
- [x] `npm audit --workspaces --include-workspace-root` was rerun after the
  follow-up and reported zero vulnerabilities.
- [x] `npm audit --workspaces --include-workspace-root` reported zero
  vulnerabilities.
- [x] Static review covered authentication/session handling, Admin BFF,
  published-only public APIs, media operations, CORS, error handling, contact
  validation, environment examples, and deployment settings.
- [x] Production backend origins and Next.js server-to-server backend URLs now
  require HTTPS.
- [x] Localized canonical/alternate metadata and sitemap entries cover all
  five locales; tests assert the required locale set.
- [x] A local production-server smoke check returned HTTP 200 for all five
  locale routes with matching HTML `lang`, canonical, six hreflang entries,
  localized Open Graph locale, and valid sitemap/robots responses.
- [x] Contact request parsing returns 400 for invalid JSON, limits bodies to
  16 KiB, validates input, escapes HTML, and avoids logging provider error
  details.
- [x] Available offline auth, publishing, media, Admin BFF, contact, locale,
  and portfolio response tests passed.
- [x] The Phase 8 environment scan found no local service credentials at that
  time. A local ignored backend environment file was configured later for
  local MongoDB use; no secret values are recorded here. Scans of the Admin
  and Portfolio client bundles found no backend-only secret-variable names.

## Blocked or required before release

- [ ] MongoDB Atlas connection, model/index verification, seed safety, and
  isolated end-to-end authentication/CMS workflows.
- [ ] After providing the authorized Atlas configuration, run
  `npm run backend:db:check` before any approved test writes.
- [ ] Cloudinary signed upload, confirmation, delivery, metadata persistence,
  and reference-safe deletion with disposable assets.
- [ ] Resend delivery and provider failure handling using a controlled test
  mailbox.
- [ ] Set and verify the exact `TRUST_PROXY_HOPS` count for the production
  Render topology; do not enable blanket XFF trust.
- [ ] Verify which client IP the Portfolio-to-Backend path exposes. Until a
  trusted chain is established, per-IP contact limits may be shared by BFF
  visitors.
- [ ] Set production HTTPS domains and exact backend `CORS_ORIGINS`; supply all
  required secrets via a deployment secret manager.
- [ ] Configure MongoDB backup/restore, monitoring, alerting, error tracking,
  secret rotation, and rollback procedures.
- [ ] Run production-domain browser checks for locale switching, `lang`,
  canonical/hreflang, Open Graph, sitemap, robots, and the Admin cookie flow.
- [ ] Run a representative Lighthouse/performance check after deployment
  configuration and real content are available.

## Known limitations

- `/api/v1/health` is liveness-only; use `/api/v1/health/ready` for MongoDB
  readiness.
- MongoDB-backed rate counters are shared across backend instances, but the
  client-IP semantics of the Portfolio BFF and Render proxy chain need live
  verification.
- No live infrastructure credentials were configured, so live integrations
  and production behavior remain unverified.
- `npm audit` reports known advisories only; a zero result is not proof of
  vulnerability-free code.
- `npm outdated` reports newer patch/minor versions for some dependencies and
  newer major versions for others. No dependency updates were made during this
  audit; compatibility and regression testing are required before updating.

## Required environment variables

- Backend: `NODE_ENV`, `PORT`, `MONGODB_URI`, `AUTH_ACCESS_TOKEN_SECRET`,
  `CORS_ORIGINS`; optionally `MONGODB_DB_NAME` and auth TTL settings.
- Backend media: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`.
- Admin: server-only HTTPS `BACKEND_API_BASE_URL`.
- Portfolio: server-only HTTPS `BACKEND_API_BASE_URL`, HTTPS
  `NEXT_PUBLIC_SITE_URL`; for contact delivery, `RESEND_API_KEY`,
  `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`.
- Public contact display: optional `NEXT_PUBLIC_CONTACT_EMAIL`.

## Final status

Phase 8 local validation and audit documentation are complete. Production
readiness remains **NO-GO** until live integrations, public contact rate
limiting, production configuration, backups/monitoring, and required E2E checks
are completed by an authorized operator.

The post-audit contact/analytics follow-up was verified with mocked/offline
tests and production builds only. This follow-up did not connect to MongoDB,
send email, call Cloudinary, create database records, or deploy.
