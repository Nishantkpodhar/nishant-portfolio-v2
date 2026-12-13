# Testing Strategy

## Architecture and phase inventory

The repository is an npm-workspaces monorepo with three independently built
applications:

- `apps/backend`: Express 5 API, Mongoose models, authentication, CMS CRUD and
  publishing, Cloudinary media operations, contact persistence, and visitor
  analytics.
- `apps/admin`: Next.js CMS dashboard. Browser requests use a same-origin BFF;
  authentication and data access are delegated to the backend.
- `apps/portfolio`: localized Next.js public portfolio for `en`, `hi`, `de`,
  `fr`, and `es`, with backend content integration, contact submission, SEO,
  and opt-in analytics.

The reviewed source, package scripts, workspace READMEs, and progress record
show the following phase status:

| Phase | Inventory |
|---|---|
| 1. Backend foundation | Implemented; health/version, middleware, environment handling, logging, and shutdown. |
| 2. MongoDB/Mongoose | Models, indexes, connection lifecycle, and guarded seed tooling implemented. Live DB behavior needs an isolated test database. |
| 3. Admin CRUD/publishing | Implemented for the documented resources, including staged edits and published-only reads. |
| 4. Public portfolio integration | Implemented through a server-side, no-store backend proxy and localized resource composition. |
| 5. Admin dashboard | Implemented for dashboard, content, messages, settings, media, and analytics modules. |
| 6. Authentication | Implemented with bootstrap, session cookies, access checks, refresh rotation, and origin validation. |
| 7. Media | Implemented with signed Cloudinary intents, metadata verification, and reference-safe deletion. |
| 8. Deployment readiness | Offline checks and release/security documentation exist; this audit did not deploy or verify production services. |
| 9. Contact | Implemented through the portfolio route and backend idempotent persistence; Resend is optional. |
| 10. Visitor analytics | Implemented as consent-gated, privacy-minimized tracking and protected reporting. |
| 11. AI chatbot | Not present in the inspected source tree or workspace dependencies. |

These are implementation findings, not claims that every listed workflow has
been verified in a browser or against live services.

## Test approach

- Run the existing Node.js test-runner suites in all workspaces before making
  test changes.
- Keep backend service, model, route, and authentication tests offline by
  using injected repositories/models and mocked Cloudinary/email boundaries.
- Keep Admin API/BFF/form/component tests offline. They validate same-origin
  routing, allowlists, safe error handling, validation, and view-state helpers;
  they do not replace browser interaction tests.
- Keep Portfolio API composition, SEO, contact, and analytics route tests
  offline with mocked fetch/provider calls.
- Add focused tests only for concrete coverage gaps. During this audit, the
  existing mounted-backend API test was extended to assert the complete
  `/api/v1/version` response.
- Run typecheck, lint, and production build independently for each workspace.
- Use Node's built-in test coverage reporter; do not install a coverage package
  or add a project-wide coverage threshold without an agreed policy.

## Test environments and data safety

The executed suites use local deterministic fixtures/mocks and do not require
MongoDB, Cloudinary, Resend, or an OpenAI key. No database diagnostic, seed
apply, admin bootstrap, media upload/deletion, email send, production start, or
deployment was run as part of this audit. No development/production records
were modified.

Database-backed tests must use an explicitly isolated test database, with a
unique test database name and dedicated credentials. Do not point automated
tests at the configured development or production database. The audit did not
configure or use such a database, so live persistence, index behavior, and
connection recovery remain unverified.

## Commands

Run from the repository root:

```sh
npm run backend:test
npm run admin:test
npm test --workspace=@nishant-portfolio/portfolio

npm run backend:typecheck
npm run backend:lint
npm run backend:build
npm run admin:typecheck
npm run admin:lint
npm run admin:build
npm run typecheck --workspace=@nishant-portfolio/portfolio
npm run lint --workspace=@nishant-portfolio/portfolio
npm run build --workspace=@nishant-portfolio/portfolio
```

Coverage can be measured without adding dependencies on Node.js 24:

```sh
(cd apps/backend && node --experimental-test-coverage --import tsx --test src/*.test.ts)
(cd apps/admin && node --experimental-test-coverage --import tsx --test src/lib/api/*.test.ts src/lib/server/*.test.ts src/lib/forms/*.test.ts src/components/admin/*.test.ts)
(cd apps/portfolio && node --experimental-test-coverage --import tsx --test src/lib/api/*.test.ts src/lib/*.test.ts src/features/portfolio/*.test.ts src/app/api/contact/*.test.ts src/app/api/analytics/page-view/*.test.ts)
```

The built-in reporter writes coverage to command output; no persistent
HTML/LCOV report or threshold is configured.

## External-service mocks

- Backend Cloudinary behavior is tested through injected adapters; do not
  upload or delete real assets in automated tests.
- Portfolio contact tests mock backend persistence and the optional email
  sender. Never send live email or consume paid provider usage in the suite.
- Portfolio analytics route tests mock the backend boundary.
- Admin tests use mocked API/BFF responses and do not authenticate against a
  live account.
- No AI provider or chatbot integration exists to mock.

## Security and end-to-end testing

Existing offline tests exercise authentication/session rotation, cookies,
origin checks, BFF route allowlists, response redaction, publishing isolation,
media verification/deletion safeguards, contact validation, and analytics
privacy fields. Follow-up tests cover atomic rate-counter concurrency, logical
window reset, route quotas, `Retry-After`, store failures, proxy-chain IP
selection, TTL index scope, and liveness/readiness semantics. These tests use
an in-memory atomic fake and do not verify live MongoDB counter pipelines,
index creation, or TTL monitor timing.

No E2E/browser runner or E2E script is configured in the workspaces. Playwright
is not a direct workspace test dependency. Do not add a browser framework as
part of this audit. Once approved, configure an isolated test database and
dedicated test accounts before adding browser scenarios for login, CRUD,
publishing, localized rendering, contact, and consent behavior.

## Known limitations

- Unit and mocked integration tests do not establish live MongoDB persistence,
  atomic pipeline behavior across processes, TTL monitor timing, Cloudinary
  behavior, or email delivery.
- Admin view tests inspect selected components/helpers, not a full browser
  session, responsive layout, hydration, or console output.
- Portfolio tests validate data composition and metadata, not visual layout,
  browser navigation, or duplicate network requests.
- No chatbot is implemented.
- No production environment, production URL, or E2E environment was used.
