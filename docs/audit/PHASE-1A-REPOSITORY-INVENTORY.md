# Phase 1A — Repository Inventory

**Audit date:** 2026-12-13
**Branch:** `audit/phase-1-security-and-readiness`

## Repository shape

This is an npm-workspaces monorepo with three application workspaces and no
shared `packages/` workspace. The root package is a script orchestrator.
Generated output (`node_modules/`, `.next/`, and backend `dist/`) is not source.

| Area | Important paths |
|---|---|
| Workspace and lockfile | `package.json`, `package-lock.json`, `.gitignore` |
| Public portfolio | `apps/portfolio/src/app/`, `src/components/`, `src/features/`, `src/i18n/`, `src/lib/`, `src/store/`, `src/messages/`, `src/data/` |
| Admin CMS | `apps/admin/src/app/admin/`, `src/components/admin/`, `src/lib/api/`, `src/lib/forms/`, `src/lib/server/` |
| Backend API | `apps/backend/src/server.ts`, `app.ts`, `config/`, `routes/`, `controllers/`, `middlewares/`, `services/`, `models/`, `validators/`, `db/`, `scripts/`, `utils/` |
| Application configuration | Each workspace `package.json`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts` (Next apps), and `.env.example` |
| Existing technical documentation | `README.md`, `PROJECT_PROGRESS.md`, `docs/architecture/`, `docs/security/`, `docs/deployment/`, `docs/releases/`, `docs/migration/` |
| Tests | `apps/portfolio/src/**/*.test.ts`, `apps/admin/src/**/*.test.ts`, `apps/backend/src/*.test.ts` |

No CI workflow, Dockerfile/Compose configuration, Vercel/Render manifest,
database migration directory, E2E runner, or shared package directory is
tracked. `apps/backend/.env.example`, `apps/admin/.env.example`, and
`apps/portfolio/.env.example` are the committed environment templates.

## Entrypoints and commands

- Portfolio: `apps/portfolio/src/app/[locale]/page.tsx`; run/build scripts in
  `apps/portfolio/package.json`.
- Admin: `apps/admin/src/app/page.tsx` and protected routes under
  `apps/admin/src/app/admin/`; run/build scripts in `apps/admin/package.json`.
- Backend: `apps/backend/src/server.ts` creates the HTTP server, imports
  `src/app.ts`, and manages MongoDB startup/shutdown.
- Root scripts in `package.json` forward dev, build, typecheck, lint, test,
  database-check, seed, and admin-account commands to a named workspace.

The root `dev`, `build`, `start`, `lint`, and `typecheck` scripts target only
the public Portfolio. Admin and Backend have separate scripts. Admin runs on
port 3001 when explicitly configured; Portfolio defaults to 3000 and Backend
to 4000.

## Dependency and request flow

1. The browser requests localized pages from the Portfolio Next.js app.
   Redux Toolkit/RTK Query requests the same-origin Portfolio route handler.
2. Portfolio server route handlers call the versioned Express API for public
   content, contact persistence, and analytics.
3. Admin browser actions call same-origin Next.js BFF handlers. The BFF
   validates routes and inputs, then forwards the required request/cookies to
   the Backend.
4. The Backend validates requests and uses Mongoose models/services to access
   MongoDB. Cloudinary operations are signed/verified by the Backend; Resend
   is optional and called server-side by the Portfolio contact handler.

The browser does not connect directly to MongoDB. See
[`PROJECT_AUDIT.md`](./PROJECT_AUDIT.md) for the application, endpoint, and
feature-by-feature inventories.

## Test inventory

- Portfolio: API composition, SEO metadata, contact and analytics route tests,
  and view-state tests.
- Admin: API/BFF/session proxy, auth/content validation, dashboard metrics,
  navigation, editor, and media UI tests.
- Backend: API/auth, validation, data models, media, seed safety, analytics,
  and service tests.

The audited suites contain 16 Portfolio, 38 Admin, and 55 Backend tests. They
are offline tests; they do not prove live database/provider or browser E2E
behavior.
