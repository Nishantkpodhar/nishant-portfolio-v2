# Project Progress and Handover

## Project overview

`nishant-portfolio-v2` is a Next.js/npm-workspaces monorepo created alongside the existing portfolio project. The source project remains unchanged. Portfolio migration Steps 1–6 and backend Phases 1–8 are complete; production deployment has not been approved or performed.

## Current phase

**Portfolio migration — Step 6: API and integrations.** Complete. The localized `POST /api/contact` route and form integration are recorded below.

**Backend foundation — Phase 1.** Complete. Added an independent Express/TypeScript workspace with versioned health and version endpoints, validated environment configuration, CORS, security headers, structured request logging, JSON error handling, and graceful shutdown.

**MongoDB Atlas/Mongoose — Phase 2.** Complete as an offline-safe integration. Added Mongoose connection lifecycle, eight validated models, multilingual publishing fields, indexes, and an explicit insert-only seed CLI. Phase 2 validation results are recorded below.

**Backend CRUD and publishing APIs — Phase 3.** Complete. Added protected admin CRUD, explicit draft/publish lifecycle operations, and locale-aware published-only public reads.

**Connect public portfolio to backend — Phase 4.** Complete. The portfolio requests published public content through a no-store Next.js server-side proxy.

**Admin Dashboard — Phase 5.** Complete. A separate CMS app manages portfolio content through a server-side BFF. Phase 6 replaced the temporary Phase 5 API-key gate with authentication; see the records below.

**Admin authentication and authorization — Phase 6.** Complete for implementation and offline validation. Password login, signed access tokens, rotating persisted refresh sessions, protected admin APIs/pages, and the authenticated Admin BFF are in place. Live MongoDB-backed session persistence has not been verified.

**Cloudinary media management — Phase 7.** Complete for implementation and offline validation. Backend-signed upload intents, server-side Cloudinary verification, metadata persistence, reference-protected deletion, and Admin Library/content-picker workflows are implemented. Live Cloudinary and MongoDB integration remains unverified without credentials.

**Final testing, security audit, and deployment readiness — Phase 8.** Local typecheck, lint, test, build, and dependency-audit checks are complete. Production HTTPS enforcement, five-locale SEO metadata/sitemap coverage, contact request bounds, and release/security documentation were added. Live MongoDB, Cloudinary, and Resend checks remain blocked by missing credentials; contact edge rate limiting and production operations must be configured before release. Recommendation: **NO-GO for production deployment** until the release checklist is satisfied.

**Post-audit follow-up — contact persistence, inbox workflow, and visitor analytics.** Implementation and offline verification are complete. Contact submissions persist idempotently in the backend before success; the Admin inbox supports status/date workflows; opt-in analytics and protected Admin reporting are implemented. This follow-up did not connect to MongoDB or external providers and did not write database records.

## Environment and versions

- Node.js: `v24.21.0`
- npm: `12.2.0`
- Next.js / create-next-app: `16.4.6`
- Scaffolded React / React DOM: `19.3.0`
- Tailwind CSS: `4.3.3`
- TypeScript: `^5`
- ESLint: `^9`

The installed Next.js package declares Node.js `>=20.9.0`; the detected runtime satisfies this requirement.

## Structure created

- `apps/portfolio`: TypeScript App Router app with Tailwind CSS, ESLint, `src/`, and the `@/*` alias. Its localized layout is the root layout; the scaffold root layout/page were removed, and localized routes render the portfolio UI.
- `apps/backend`: strict TypeScript Express/Mongoose workspace, compiled to ignored `dist/`; configuration, CORS, middleware, versioned routes, logger, app, server, DB connection, typed models, tests, and explicit seed CLI live under `src/`.
- `apps/admin`: separate Next.js/React/TypeScript/Tailwind App Router dashboard with login, server-side route protection, authenticated BFF, typed API client, locale-aware forms, and mocked tests.
- Root npm workspace manifest, forwarding scripts, and generated `package-lock.json`.
- Root `.gitignore`, `README.md`, and this progress file.
- Scaffold-generated `tsconfig.json`, `eslint.config.mjs`, `AGENTS.md`, and identical public assets remain. `next.config.ts` and global CSS were adapted; `src/app/[locale]` owns the root HTML shell, with the source-specific `src/app/icon.svg` added in Step 5.

No shared-types workspace has been created.

## Existing project inspection

- Existing path: `/Users/nishantkumar/Portfoliyo/portfolio website/nishant-portfolio`
- Confirmed current source application: `apps/Frontend` (not `apps/portfolio`).
- The source Git status at Step 2 inspection was already dirty from the user-owned relocation. The later source build fix was committed as `fffb973`; source `main` is now clean. Step 3 read the source only.
- Source app: Next.js `16.4.6`, React / React DOM `19.3.0`, Tailwind CSS `4.3.3`; localized portfolio/contact features, Redux, next-intl, theme provider, mock API, and Resend route are present.
- The source root documentation and lockfile path were corrected in source commit `fffb973`; this migration did not alter them.
- The new project remains separate at `/Users/nishantkumar/Portfoliyo/nishant-portfolio-v2`; no source files or destination app code were changed during the audit.

## Dependencies

- Installed from the new root workspace; the generated lockfile uses npm lockfile version 3.
- Direct app dependencies now include Next.js `16.4.6`, React / React DOM `19.3.0`, `@reduxjs/toolkit@2.16.0`, `axios@1.21.1`, `next-intl@4.16.2`, `react-redux@9.3.1`, `lucide-react@1.84.0`, and `resend@6.41.0`.
- App development dependencies: `@tailwindcss/turbopack` / Tailwind CSS `4.3.3`, ESLint `^9` (resolved `9.39.5`), `eslint-config-next` `16.4.6`, TypeScript `^5` (resolved `5.9.3`), and the scaffolded Node/React type packages.
- Step 3 added only the four dependencies required by migrated i18n/Redux/API-adapter imports. `npm install` reported zero vulnerabilities. The install noted blocked lifecycle scripts for optional `@parcel/watcher` and `@swc/core`; TypeScript, lint, and production build all passed without approving those scripts.

## Validation

- Node/npm versions and Next.js engine compatibility: **passed**.
- Destination safety: **passed**; the destination did not exist before setup and the parent directory is writable.
- Existing project status inspection during Step 1: **passed**; the source was clean at that earlier point. During Step 2, the source already contained the user-owned relocation state documented below.
- Scaffold generation: **passed** using `create-next-app@16.4.6`; install was skipped until npm workspaces were configured.
- `npm install` from the new project root: **passed**; 360 packages added, 362 audited, zero vulnerabilities.
- npm workspace resolution with `npm ls --workspace=@nishant-portfolio/portfolio --depth=0`: **passed**.
- `npm run lint`: **passed**.
- `npm run typecheck`: **passed**.
- `npm run dev` with `PORT=3031`: **passed**; Next.js reported ready in 149 ms.
- `curl http://127.0.0.1:3031`: **passed**; HTTP 200 and the starter page title/content were returned.
- The temporary development server was stopped after verification.
- `npm run build`: **passed**; Next.js compiled, completed TypeScript, collected page data, and prerendered `/` and `/_not-found` as static routes.

## Phase 1 — Step 2 audit results

- Read source `AGENTS.md`, `.github/copilot-instructions.md`, README, progress file, root/app manifests, and Next.js/TypeScript/ESLint configuration.
- Confirmed source app root: `/Users/nishantkumar/Portfoliyo/portfolio website/nishant-portfolio/apps/Frontend`.
- Enumerated source files, routes, components, providers, features, state, i18n, APIs, styles, assets, fonts, environment variable names, dependencies, generated files, and backups. No `.env.local` values were read or copied.
- Source TypeScript: `npx tsc --noEmit --incremental false -p apps/Frontend/tsconfig.json` — **passed**.
- Source ESLint: `npm run lint --workspace=nishant-portfolio` — **passed**.
- Source production build: **not run during Step 2**. The previously supplied build output reports `/_not-found` prerender failure from `getLocale()` in the global root layout; details and migration-safe considerations are documented in `docs/architecture/compatibility-report.md`.
- No dependencies were installed or removed during Step 2. No source files, destination app files, package manifests, or environment files were changed.
- Audit documents created:
  - `docs/architecture/existing-project-audit.md`
  - `docs/architecture/migration-mapping.md`
  - `docs/architecture/migration-checklist.md`
  - `docs/architecture/dependency-inventory.md`
  - `docs/architecture/compatibility-report.md`
  - `docs/migration/source-to-destination-map.md`

## Phase 1 — Step 3 foundation migration results

- Adapted `apps/portfolio/next.config.ts` with the next-intl plugin, `/` to `/en` redirect, `globalNotFound`, and monorepo Turbopack root. `cacheComponents: true` and `partialPrefetching: true` remain enabled. The destination's `--no-agent-feedback` setup was preserved; source `agentFeedback` was not enabled.
- Used `src/app/[locale]/layout.tsx` as the localized root layout, preserving locale validation, `generateStaticParams`, `setRequestLocale`, request messages, HTML `lang`, Inter, theme bootstrap, and `StoreProvider`. Added standalone `src/app/global-not-found.tsx`; the global root layout no longer performs request-time locale lookup.
- Migrated localized route metadata, generated Open Graph image, `robots.ts`, and `sitemap.ts`. The page itself is a temporary empty `<main />`; portfolio UI is intentionally deferred. The source sitemap still lists only `en`/`hi`, and its URL fallbacks remain unchanged.
- Migrated Tailwind v4 global CSS; next-intl `navigation.ts`, `request.ts`, `routing.ts`, `proxy.ts`; all five message JSON files; Redux store, reducers, typed hooks, theme slice, `StoreProvider`, and `ThemeSync`; RTK Query portfolio state/types and Axios adapter support. No API route handlers or portfolio mock data were migrated.
- Installed exact versions `@reduxjs/toolkit@2.16.0`, `axios@1.21.1`, `next-intl@4.16.2`, and `react-redux@9.3.1`. Existing destination Next.js, React, Tailwind, TypeScript, and ESLint versions were retained. Destination `tsconfig.json` already had the required `@/* -> src/*` alias; ESLint config matched the source and was retained.
- Removed only the destination scaffold's `src/app/layout.tsx` and `src/app/page.tsx` because the dynamic locale segment owns the root layout and `/` is redirected by config. Generated `.next` artifacts from the old scaffold route set initially caused stale route-type errors; after removing only `apps/portfolio/.next`, validation passed.
- Final validation passed: `npm run typecheck`, `npm run lint`, and `npm run build`. The production build prerendered `/_not-found` successfully with Cache Components enabled. It still reports a non-fatal `metadataBase` warning.
- Production route checks: `/` returns `307` to `/en`; `/en`, `/hi`, `/de`, `/fr`, `/es` return `200` with matching HTML `lang`; an invalid locale resolves to the global 404; `/robots.txt` and `/sitemap.xml` return `200`. A localized unmatched route returns `404` with the standalone page and `lang="en"`.
- Browser checks on the production server found no console or page errors on `/en`. System dark preference and an explicitly saved light theme were applied correctly. A focused reducer check verified light → dark → light toggling. The visual theme toggle remains deferred with the navbar.
- The source repository remained clean (`main...origin/main`) and was not modified. No Step 4, Phase 2, commit, push, or deployment was performed.

## Phase 1 — Step 4 portfolio UI migration results

- Migrated `Navbar`, the `About`, `Hero`, `Skills`, `Experience`, and `Projects` sections, common UI states/cards, `PortfolioView`, and the footer into the destination component structure. The footer is a new destination component extracted from the source composition; the source `Footer.tsx` placeholder was zero bytes.
- Migrated the contact form UI to `components/forms/ContactForm.tsx`. The source contact API and Resend integration were intentionally not migrated; submitting the form displays the translated “not connected yet” status and does not send a request.
- Migrated portfolio mock data, its schema, mock-data helper, and `/api/portfolio` route to support the existing RTK Query flow. This is local static mock data, not a backend integration.
- Added the required `lucide-react@1.84.0` dependency. Added the contact-unavailable message to all five locale files while preserving existing translations.
- Final `npm run typecheck`, `npm run lint`, and `npm run build` all passed after the responsive navigation adjustments. The build prerendered `/_not-found`, generated the five locale routes, and retained Cache Components. It continues to emit the existing non-fatal `metadataBase` warning.
- Production HTTP checks: `/en`, `/hi`, `/de`, `/fr`, and `/es` each returned `200` with the matching HTML `lang`; `/api/portfolio?locale=...` returned `200`, the requested locale, and six sections for every locale.
- Earlier browser checks confirmed the mobile menu, language switching, theme toggle, localized contact-unavailable state, and absence of browser console/page errors. At 390px the page had no horizontal overflow. A final full viewport sweep for the latest `min-w-0`/`xl` navigation breakpoint adjustment could not be run: the available cloud browser service refused session creation with HTTP 402, and no local Playwright runner is installed. No browser dependency was added.
- The production preview on port `3318` was used for checks and stopped after verification. Source Git status was confirmed clean (`main...origin/main`); source files were not edited.
- Step 5 followed as the next approved task; contact API/Resend integration, Step 6, Phase 2, commit, push, and deployment remain unstarted.

## Phase 1 — Step 5 static asset migration results

- Recursively inventoried source `public/`, App Router icons, localized portfolio data, component references, and font files. `public/` contains only five unreferenced scaffold SVGs; its `images/`, `icons/`, `projects/`, and `resume/` subdirectories are empty.
- Copied the source custom `src/app/icon.svg` to `apps/portfolio/src/app/icon.svg` byte-for-byte. Its SHA-256 is `f5bf68a47fcb53d27d2d05b2d25ed1b27a067ee17e47aeabc4bfb5c1f5ce8b9f`; the Next.js build exposes the icon at `/icon.svg`.
- Did not copy the five public SVGs or `src/app/favicon.ico`: each matched the corresponding destination scaffold asset by SHA-256. No two distinct source assets in the inventory share a hash. No profile/project images, resume, certificates, PDFs, or authored local fonts were found.
- Kept the existing Inter `next/font/google` setup unchanged. Source `.next` WOFF2 files are generated artifacts and were excluded; the destination production browser loaded its generated Inter WOFF2 successfully.
- Asset/reference audit found no actual image/document/font paths in the portfolio JSON; optional image fields are unused. Browser checks rendered zero image elements and found no failed requests, 404s, or console errors. The generated Open Graph route remained unchanged.
- Final `npm run typecheck`, `npm run lint`, and `npm run build` passed. Production checks returned 200 for `/icon.svg` (`image/svg+xml`), `/favicon.ico` (`image/x-icon`), and all five locale routes with matching `lang`. The existing non-fatal `metadataBase` warning remains.
- Browser verification covered all five locales, six rendered sections per page, icon responses, and Inter font loading. The temporary server on port `3321` was stopped. Source Git status remained clean (`main...origin/main`); source files were not changed.
- At the Step 5 handoff, contact API/Resend, Step 6, Phase 2, commit, push, and deployment had not started. Asset details and hashes are recorded in `docs/architecture/asset-inventory.md`.

## Phase 1 — Step 6 API and integrations results

- Added `apps/portfolio/src/app/api/contact/route.ts`, preserving the source request fields, localized `{ message }` response shape, translated response texts, and email template. The route validates name, email, subject, and message; escapes values for HTML; rejects subject line breaks; and returns `400` for invalid payloads, `500` when required configuration is absent, `502` for Resend delivery errors, and `200` on provider success.
- Resend is initialized inside the handler only after the required server-side variables are checked. Installed `resend@6.41.0` in the portfolio workspace and updated the root lockfile. No credentials were present, no `.env.local` was created or read, and no real email was sent. Provider success/failure could not be tested without credentials.
- Connected `components/forms/ContactForm.tsx` to `POST /api/contact`. It sends the active locale, provides loading/disabled state, success and error notifications, resets only after success, and retains input after server/network errors. Removed the temporary unavailable message and its unused translation key from all five locales.
- Added `apps/portfolio/.env.example` with placeholder values only and `docs/architecture/api-integration.md` with the API contract, environment variable names, security notes, and test scope. Existing Axios helpers and `/api/portfolio` contract were preserved; no duplicate API client was added.
- Browser route mocks verified loading and disabled state, success feedback and reset, server-error feedback and input retention, network-error feedback and input retention, and localized loading/success messages on `en`, `hi`, `de`, `fr`, and `es`. These tests intercepted all contact submissions; they did not reach Resend.
- Development API checks verified invalid payloads return localized `400`, and valid payloads with missing configuration return localized `500` for all five locales. Production smoke checks verified all five pages return `200` with matching HTML `lang`, all five `/api/portfolio` responses return `200` with six sections and `source: "mock"`, and an invalid contact payload returns `400`.
- `npm run typecheck` — **passed**. `npm run lint` — **passed**. `npm run build` — **passed**, including TypeScript and prerendering all static pages with Cache Components enabled; `/api/contact` and `/api/portfolio` are dynamic handlers. The pre-existing non-fatal `metadataBase` warning remains.
- The source project was not modified. No database, backend, Step 7, Phase 2, commit, push, or deployment work was performed. The source inspection found no rate limiting or abuse protection; this remains a production consideration for the public email endpoint.

## Commands executed

- `node --version` — `v24.21.0`
- `npm --version` — `12.2.0`
- `npm view next version` — `16.4.6`
- `npm view create-next-app version` — `16.4.6`
- `npm view react version` and `npm view react-dom version` — `19.3.1`
- `npm view next@16.4.6 engines` and `npm view create-next-app@16.4.6 engines` — Node.js `>=20.9.0`
- `npx --yes create-next-app@16.4.6 ... --skip-install --disable-git --no-agent-feedback --yes`
- `cd "/Users/nishantkumar/Portfoliyo/nishant-portfolio-v2" && npm install`
- `npm ls --workspace=@nishant-portfolio/portfolio --depth=0`
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `PORT=3031 npm run dev`
- `curl -fsS -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:3031`
- `curl -fsS http://127.0.0.1:3031`
- `git -C "/Users/nishantkumar/Portfoliyo/portfolio website/nishant-portfolio" status --short --branch`
- `git -C "/Users/nishantkumar/Portfoliyo/portfolio website/nishant-portfolio" log -5 --oneline`

## Backend foundation — Phase 1 results

- Added the `@nishant-portfolio/backend` workspace at `apps/backend` under the existing root `apps/*` workspace glob. Added root commands `backend:dev`, `backend:build`, `backend:start`, `backend:typecheck`, and `backend:lint`; the existing portfolio-targeted `dev`, `build`, `start`, `lint`, and `typecheck` commands are unchanged.
- Files added:
  - `apps/backend/src/config/env.ts` — dotenv loading and Zod validation for `NODE_ENV`, `PORT`, `APP_NAME`, and comma-separated HTTP(S) `CORS_ORIGINS`.
  - `apps/backend/src/config/cors.ts` — allowlist-based CORS.
  - `apps/backend/src/middlewares/error.middleware.ts` and `not-found.middleware.ts` — consistent JSON validation, malformed JSON, oversized body, internal error, and 404 responses.
  - `apps/backend/src/routes/health.routes.ts` and `version.routes.ts` — `/api/v1` health/version routes.
  - `apps/backend/src/utils/logger.ts` — Pino and Pino HTTP request logging; query strings, headers, and environment values are not included in the request serializer.
  - `apps/backend/src/app.ts` and `server.ts` — Express middleware ordering, Helmet, JSON parsing, API mount, listener, and SIGINT/SIGTERM graceful shutdown.
  - `apps/backend/package.json`, `tsconfig.json`, `eslint.config.mjs`, `.gitignore`, `.env.example`, and `README.md`.
- Runtime dependencies installed in the backend workspace: `express@5.3.0`, `cors@2.8.6`, `helmet@8.3.0`, `pino@10.2.1`, `pino-http@11.0.0`, `zod@4.6.7`, and `dotenv@17.3.1`. Development dependencies: `@types/express@5.0.6`, `@types/cors@2.8.19`, `@types/node@20.19.43`, `typescript@5.9.3`, `tsx@4.23.15`, `eslint@9.39.5`, `@eslint/js@9.39.5`, and `typescript-eslint@8.74.0`. No Next.js or React version was changed.
- `npm install` at the repository root — **passed**; lockfile synchronized, audit reported zero vulnerabilities. npm reported blocked optional lifecycle scripts for `@parcel/watcher`, `@swc/core`, `esbuild`, and `fsevents`; no script approvals were granted or needed for backend checks.
- Backend checks: `npm run backend:typecheck` — **passed**; `npm run backend:lint` — **passed**; `npm run backend:build` — **passed**.
- Portfolio regressions: `npm run typecheck` — **passed**; `npm run lint` — **passed**; `npm run build` — **passed**. The pre-existing non-fatal Next.js `metadataBase` warning remains.
- Production server smoke checks using `npm run backend:start` on port 4000:
  - `GET /api/v1/health` — HTTP 200; response exactly includes `success: true`, `"Backend is healthy"`, and `data.status: "UP"`.
  - `GET /api/v1/version` — HTTP 200; response data includes `applicationName: "nishant-portfolio-backend"`, `apiVersion: "v1"`, and `environment: "development"`.
  - Malformed JSON — HTTP 400 with `{"success":false,"message":"Invalid JSON payload"}`; unknown route — HTTP 404 with JSON error; allowed `http://localhost:3000` CORS origin and Helmet security headers verified.
  - Sent SIGTERM after smoke tests; structured logs confirmed graceful shutdown completed. Temporary test server was stopped.
- `.env.example` contains placeholders/defaults only. `.env` files remain excluded by both root and backend ignore rules. No secrets, database drivers, Mongoose, models, CRUD endpoints, authentication, admin app, Cloudinary integration, portfolio functionality changes, commit, push, or deployment were added.
- **Phase 1 handoff:** backend foundation was complete; Phase 2 was pending approval at that handoff. Approval was later granted and Phase 2 results are recorded below.

## MongoDB Atlas and Mongoose — Phase 2 results

- Installed `mongoose@8.24.11` in `@nishant-portfolio/backend` only and updated the root lockfile. `npm ls mongoose --workspace=@nishant-portfolio/backend --depth=0` resolves Mongoose there; the portfolio workspace reports no Mongoose dependency. No Next.js or React version changed.
- Added optional `MONGODB_URI` validation for `mongodb://`/`mongodb+srv://` strings and optional `MONGODB_DB_NAME` in `apps/backend/src/config/env.ts`; `.env.example` contains generic placeholders only. No `apps/backend/.env` or process `MONGODB_URI` was present.
- Added `apps/backend/src/db/connection.ts` with a reused Mongoose connection promise, idempotent connected/disconnected lifecycle logs, sanitized connection errors, optional database-name override, and explicit disconnect. Server startup waits for the connection when configured; without a URI, the backend logs that database features are unavailable and still serves the Phase 1 endpoints. SIGINT/SIGTERM closes HTTP and disconnects Mongoose.
- Added typed schemas/models and exports in `apps/backend/src/models/`:
  - `About` (profile, hero, about section), `Skill`, `Experience`, and `Project` (localized cards and ordering).
  - `Setting` (localized navigation, section layout/order/visibility, contact section, and footer).
  - `Message` (existing contact request fields, locale, inbox status), `User` (unique normalized email, hidden password hash, active/disabled), and `Media` (metadata and localized alt text; no upload provider).
  - Every localized content record requires `en`, `hi`, `de`, `fr`, and `es`. Content records default to `draft`, support `published` and `archived`, use timestamps/publication metadata, and public queries must go through `findPublished()`.
- Added justified indexes for unique content slugs, setting key, user email, ordered published Skill/Experience/Project lists, and message inbox ordering. Media has no speculative index. Slugs/keys and fields use model-level validation. The empty metadata value present in existing Experience content is preserved as an empty string, consistent with the migrated data/schema.
- Added `apps/backend/src/scripts/seed-content.ts`, `seed-safety.ts`, and `seed.ts`. The seed validates and plans 19 records from the existing portfolio JSON (1 About, 7 Skills, 5 Experiences, 5 Projects, 1 Setting), all as drafts; it does not invent translations or dates. Default mode is no-write dry-run; `--apply` is required to connect/write. Bulk upserts use `$setOnInsert` and unique identities so existing manually edited records are not overwritten. Seeding is not imported by server startup.
- Added offline tests in `apps/backend/src/models.test.ts` and `seed.test.ts`; `npm run backend:test` — **7 passed**. Coverage includes required fields, contact constraints, five-locale validation, slug/status/publication behavior, indexes, seed completeness/counts, and insert-only safety.
- `npm run backend:seed -- --dry-run` — **passed**; reported `{ "about": 1, "skills": 7, "experiences": 5, "projects": 5, "settings": 1 }` without connecting or writing.
- `npm run backend:seed -- --apply` — **safely refused** because `MONGODB_URI` is unset; output explicitly confirmed no seed writes were made. No database connection was attempted and no records were written.
- Live Atlas connectivity and remote index creation are **blocked/unverified** because credentials were unavailable. Do not copy real credentials into source; replace placeholders in the local ignored `.env`.
- Added `docs/architecture/database-architecture.md` and updated backend/root README documentation with model boundaries, indexes, environment, seed behavior, and live-test limitation.
- Validation: backend `typecheck`, `lint`, `build`, tests, and dry run all **passed**. Root portfolio `typecheck`, `lint`, and production `build` all **passed**; the existing non-fatal Next.js `metadataBase` warning remains. Starting the compiled backend without MongoDB returned HTTP 200 from both Phase 1 health/version endpoints; graceful SIGTERM shutdown passed.
- No CRUD APIs, authentication, Admin Dashboard, Cloudinary, portfolio frontend/source edits, commit, push, or deployment were performed.
- **Phase 2 status: complete. Stop and wait before Phase 3.**

## Backend CRUD and publishing APIs — Phase 3 results

- Added Zod request validation and admin routes for About, Skills, Experiences, Projects, Messages, Settings, and Media metadata. Each supports list/create/get/update/delete; list routes support bounded pagination, allowlisted sorting, search, and validated resource-specific filters. User CRUD is intentionally omitted: the Phase 2 User model is reserved for authentication and has no safe unauthenticated management use case.
- New publishable records are forced to `draft`; lifecycle fields are rejected from ordinary request bodies. Draft edits update draft data. Edits to published data are staged in `pendingChanges`; only the explicit republish action applies them. Added explicit publish, unpublish, archive, and save/restore-draft actions. Unpublish returns content to draft and applies any staged changes.
- Added public read-only endpoints for About, Skills, Experiences, Projects, and the allowlisted `portfolio-ui` Setting. Public queries call the Phase 2 `findPublished()` helper, select one requested locale, and serialize allowlisted content fields only. MongoDB IDs/version keys, publication metadata, staged edits, messages, and users are not included. Empty states are `null` for About and empty paginated results for lists.
- Admin routes use a temporary `X-Admin-API-Key` development gate (minimum 16 characters). Missing or incorrect keys return 403; production always returns 403 even if a key is configured. No authentication/JWT was implemented; do not expose admin writes until Phase 6 authentication and authorization are complete.
- Added `apps/backend/src/api.test.ts` for schemas, CRUD service operations, pagination/filtering, invalid IDs, publish/unpublish/archive/restore, staged republishing, all five locales, admin protection, published-only public route behavior, and consistent safe errors. Existing Phase 2 model/seed tests remain.
- Added `docs/architecture/backend-api-v1.md` with route/method/request/response/status documentation and publishing/security limitations. Updated the backend README and `.env.example`; no dependencies changed.
- Validation: backend typecheck, lint, production build, and all 17 backend tests **passed**. Portfolio typecheck, lint, and production build **passed**. API smoke checks returned health 200, admin 403 without the development key, and public 503 while no database connection was configured. No Atlas connection or writes were made.
- No Admin Dashboard, JWT/authentication, Cloudinary, public frontend integration, source-project edits, dependency changes, commit, push, or deployment.
- **Phase 3 status: complete. Stop and wait for explicit approval before Phase 4.**

## Public portfolio backend integration — Phase 4 results

- Replaced the mock-backed `GET /api/portfolio?locale=...` route with a server-side data access layer for `GET /api/v1/public/about`, `/skills`, `/experiences`, `/projects`, and `/settings`. List requests use page 1 with a 100-item limit and are fetched in parallel. `BACKEND_API_BASE_URL` is server-only and defaults to `http://localhost:4000`.
- Validated backend envelopes, pagination, required content fields, and public metadata. The integration uses only published public APIs, rejects lifecycle/internal metadata, and composes About, Skills, Experiences, Projects, and the `portfolio-ui` Settings record into existing UI types. Draft, archived, and staged data are never requested from admin APIs; the backend's public queries remain the publication boundary.
- Removed the runtime mock loader and fallback behavior. `portfolio.mock.json` remains solely as the explicit backend seed input/migration reference. Backend/network/invalid-response errors show the localized unavailable state; missing About or Settings shows a localized empty state; individual empty sections retain their configured empty messages.
- All five locales (`en`, `hi`, `de`, `fr`, `es`) are sent to the backend. The backend requires complete translations. The documented policy is strict: no silent English or mock fallback for missing translations; incomplete responses fail closed. Existing locale switching, localized routes, HTML `lang`, metadata, canonical/hreflang, sitemap, and robots were preserved.
- Freshness is enforced by backend fetches with `cache: "no-store"`, `Cache-Control: no-store` from the BFF, RTK Query `keepUnusedDataFor: 0`, and refetch-on-mount/locale changes. The existing RTK Query client flow was retained; the browser makes one aggregate same-origin request and does not access MongoDB or admin APIs.
- The contact form and `POST /api/contact` implementation were not changed. Its invalid-request regression smoke returned HTTP 400; the prior documented browser tests for loading, success/reset, error retention, network failure, and all five localized messages remain applicable.
- Added portfolio tests for all locale query values, resource mapping, empty states, pagination requests, public-only paths, lifecycle metadata rejection, malformed responses, backend unavailability, backend URL validation, and loading/error/empty/content state selection. Added `tsx` as a portfolio dev dependency for the Node test runner; `package-lock.json` was updated.
- Documentation updated: portfolio and root READMEs, backend README, API integration architecture, dependency inventory, and this progress record.
- Validation: `npm install` passed (0 vulnerabilities); portfolio typecheck, lint, 7 tests, and production build passed; backend typecheck, lint, production build, and all 17 tests passed. Production smoke checks confirmed `/api/portfolio?locale=en` returns a sanitized HTTP 503 with `Cache-Control: no-store` when the backend has no database, invalid locale returns HTTP 400, `/en` returns the error UI without mock content, localized pages return matching HTML `lang` values for all five locales, and invalid contact details return HTTP 400.
- **Live MongoDB-backed integration could not be verified**: `MONGODB_URI` was not configured, so public backend API calls correctly returned 503. No credentials were invented and no database writes were made. The Next.js build retains the pre-existing non-fatal `metadataBase` warning.
- No Admin Dashboard, authentication/JWT, Cloudinary, frontend-to-admin integration, original source project edits, commit, push, or deployment.
- **Phase 4 status: complete. Stop and wait for explicit approval before Phase 5.**

## Admin Dashboard frontend — Phase 5 results

- Added the separate `apps/admin` Next.js App Router workspace using the existing Next.js `16.4.6`, React `19.3.0`, Tailwind `4.3.3`, TypeScript, ESLint, and Lucide versions. Added root `admin:dev`, `admin:build`, `admin:start`, `admin:typecheck`, `admin:lint`, and `admin:test` scripts and updated `package-lock.json`; existing portfolio and backend scripts were retained.
- Implemented `/` Overview and `/about`, `/skills`, `/experiences`, `/projects`, `/messages`, `/settings`, and `/media` modules with responsive sidebar navigation, summary cards, paginated/searchable/filterable tables, empty/loading/error states, reusable editors, confirmation dialogs, and success/error notifications.
- Added the typed browser API client and a same-origin Next.js server BFF for the documented `/api/v1/admin` API. The BFF allowlists resources, methods, IDs, lifecycle actions, and query keys; caps body size; validates JSON; keeps all requests uncached; and limits Settings to the `portfolio-ui` key. It uses the existing backend API contract without backend changes.
- At Phase 5 completion, a server-only `ADMIN_API_KEY` gate protected the development BFF; it was not authentication and admin APIs were blocked in production. Phase 6 removed this temporary mechanism and replaced it with authenticated sessions. The historical Phase 5 state is superseded by the Phase 6 record below.
- Editors support independent `en`, `hi`, `de`, `fr`, and `es` data; no English fallback is used. New content is created via ordinary backend create operations and remains draft. Published edits remain staged until explicit Republish. Publish, republish, unpublish, archive, restore/save-as-draft, and deletion are confirmed. Messages use the existing read/unread/archive states. Media supports metadata only; uploads are not implemented.
- Added tests for API request shapes/errors, BFF access/proxy/production restrictions and safe errors, request path validation, all five locales and required fields, message/media validation, admin navigation, dashboard totals/rendered summary, and new draft editor language tabs. Tests use mocks and do not require Atlas credentials or write database data.
- Added `apps/admin/README.md`, `docs/architecture/admin-dashboard.md`, and updated root README and `docs/architecture/dependency-inventory.md`.
- The current backend Skill schema does not contain category or proficiency fields, so no unsupported Skill fields were invented. Users are absent from the admin API and remain out of scope.
- Validation: `npm install` completed with **0 vulnerabilities**; admin typecheck, lint, production build, and all **22 admin tests passed**. Portfolio typecheck, lint, and production build passed (the pre-existing non-fatal `metadataBase` warning remains). Backend typecheck, lint, production build, and all **17 backend tests passed**. Production smoke returned HTTP 200 with `available: false` / `production-disabled` and HTTP 403 for an admin write. The browser smoke rendered the production locked state. No live Atlas-backed CRUD was attempted because credentials were unavailable; no database writes occurred.
- **Phase 5 status: complete.** Phase 6 was separately approved and supersedes the temporary protection described above.

## Admin authentication and authorization — Phase 6 results

- Added backend login, refresh, logout, and current-session endpoints under `/api/v1/auth`. Passwords use `bcryptjs` with cost 12; passwords must be at least 12 characters and at most 72 UTF-8 bytes. There is no public registration or default account. `backend:admin:create` is an interactive one-time bootstrap CLI; `backend:admin:disable` disables an account and revokes its sessions.
- Access credentials are short-lived HS256 JWTs (15-minute default); verification explicitly allows HS256 and checks issuer, audience, session, and active account. Refresh credentials are opaque random tokens; MongoDB persists SHA-256 hashes, not plaintext. Refresh rotates atomically, reuse revokes the session, and sessions expire after seven days by default.
- Authentication cookies are host-only, HttpOnly, SameSite=Lax, Secure in production, explicitly expiring, and path-scoped (`/admin` for access and `/admin/api/v1/auth` for refresh). Mutations require an exact allowed Origin at both the Admin BFF and backend. Login/refresh are rate limited; the current rate-limit store is process-local.
- Replaced the temporary backend `X-Admin-API-Key` middleware with per-request access-token, persisted-session, and active-account checks. Protected Admin routes return 401 without a valid session; disabled/invalid accounts cannot access them. Public portfolio APIs remain unauthenticated and read-only.
- Added `/admin/login`, server-side protected Admin routes, session initialization, logout, refresh-and-retry behavior, and same-origin server BFF routes under `/admin/api/v1`. The BFF allowlists upstream routes, forwards only required cookies server-to-server, strips token values from auth JSON responses, and does not expose credentials to browser JavaScript.
- Key implementation files include backend `src/services/auth.service.ts`, `src/services/auth.repository.ts`, `src/services/auth.runtime.ts`, `src/models/auth-session.model.ts`, `src/routes/auth.routes.ts`, `src/middlewares/admin-auth.middleware.ts`, `src/middlewares/auth-cookies.ts`, `src/validators/auth.schemas.ts`, and `src/scripts/admin-create.ts` / `admin-disable.ts`; Admin `src/lib/server/adminProxyCore.ts`, `src/lib/server/proxyRoute.ts`, `src/lib/server/authSession.ts`, auth BFF route handlers, login page/form, and protected `/admin` layout.
- Updated the backend and Admin READMEs, API and Admin architecture docs, environment examples, root README, dependency inventory, and this progress record. Added backend runtime dependencies `bcryptjs`, `jose`, and `express-rate-limit`; `package-lock.json` was updated. Removed `ADMIN_API_KEY` from the backend example and removed obsolete key-gate source/routes.
- Verification: backend typecheck, lint, production build, and all 26 tests passed. Admin typecheck, lint, production build, and all 26 tests passed. Portfolio typecheck, lint, production build, and all 7 existing API/UI-state tests passed (tests run directly with `tsx`; no portfolio `test` npm script is configured). The portfolio build retains its pre-existing non-fatal `metadataBase` warning. Production Admin smoke checks returned 307 from `/admin` to `/admin/login`, 200 for `/admin/login`, and 401 for a protected BFF request without cookies.
- Automated auth tests cover password hashing, generic login failures, rate limits, origin checks, access/session/account checks, refresh rotation and reuse detection, logout, expiry, disabled accounts, safe cookies, and production configuration requirements. Admin tests cover login/logout/refresh, cookie forwarding, token redaction, path allowlists, and missing-cookie protection.
- **Live MongoDB-backed verification was not performed.** No database URI/credentials were configured; MongoDB persistence, real account bootstrap, and live login/session flows remain unverified. No database writes were made. Production startup requires `MONGODB_URI` and an `AUTH_ACCESS_TOKEN_SECRET` of at least 32 bytes. Before horizontal scaling, replace the process-local rate limiter with a shared store or edge limit.
- No commit, push, deployment, Cloudinary work, or Phase 7 work was performed.
- **Phase 6 status: complete. Stop and wait for explicit approval before Phase 7.**

## Cloudinary Media Management — Phase 7 results

- Installed the official `cloudinary@^2.11.0` SDK in `apps/backend` and updated `package-lock.json`. Added backend-only `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `CLOUDINARY_FOLDER` placeholders in `.env.example`. Cloudinary config is parsed lazily when media actions are invoked, so health/version and unrelated services do not require credentials.
- Added `src/config/cloudinary.ts`, `src/services/cloudinary.adapter.ts`, `src/services/media.repository.ts`, `src/services/media.service.ts`, and `src/services/media.runtime.ts`; wired authenticated media routes in `src/controllers/admin-media.controller.ts` and `src/routes/admin.routes.ts`. Existing Phase 6 authentication and trusted-Origin middleware run before every media route.
- Added `POST /api/v1/admin/media/upload-signature`, `POST /api/v1/admin/media/confirm-upload`, paginated/searchable `GET /api/v1/admin/media` with `resourceType=image|raw`, media detail retrieval, alt-text-only update, and safe delete. Generic media metadata creation is disabled; only server-verified uploads can create Media records. Request schemas use Zod.
- Supported uploads are JPEG/JPG, PNG, and WebP up to 10 MiB, plus PDF up to 20 MiB. The backend creates unique IDs, binds a 10-minute signed intent to filename, MIME, size, resource type, and folder, and signs the Cloudinary upload parameters. The Admin browser transfers the file directly using the returned public API key/signature; the API secret stays exclusively server-side. Confirmation fetches authoritative asset metadata from Cloudinary and verifies asset/public IDs, folder, resource type, HTTPS URL, format, exact byte count, upload timestamp, and image dimensions before persistence.
- Extended `Media` with optional Cloudinary asset ID, public ID, format, resource type, and upload timestamp. Added sparse unique indexes on asset/public IDs for legacy compatibility and idempotent confirmations. Existing filename, URL, MIME type, size, dimensions, five-locale alt text, lifecycle, and Mongoose timestamps are preserved.
- Upload verification failure attempts to destroy the generated asset. Deletion checks About, Project, and Settings translations and `pendingChanges` for either the URL or Cloudinary public ID; any reference in draft, staged, or published content blocks removal. For unreferenced verified records, Cloudinary deletion occurs before Mongo metadata deletion. Remote `not found` is retry-safe; partial Mongo failure returns a safe explicit error. Legacy metadata without a verified generated ID is not remotely deleted.
- About/Project/Settings create/update validates image URLs against Media Library metadata. Admin `/admin/media` now supports upload, drag/drop, progress, required independent alt text in all five locales, image thumbnails, document details/previews, search, type filtering, pagination, deletion confirmation, notifications, and empty/loading/error states. Project image pickers and localized About card pickers populate existing `image`/`imageAlt` schema fields; selecting media does not publish and published edits remain staged until explicit Republish.
- No public Media endpoint was added. Existing published-only About/Project/Settings APIs expose only image URLs referenced in published content; drafts and `pendingChanges` remain excluded. Public portfolio behavior and layout were not changed.
- Tests added/updated in backend `src/media.test.ts`, `src/api.test.ts`, and `src/models.test.ts`, and Admin API/BFF/Media UI/content editor tests. They cover config validation, MIME/extension/size checks, signed-intent verification, Cloudinary metadata mismatches, idempotent metadata persistence, failed cleanup, reference-blocked deletion, safe retry after partial deletion, image reference validation, staged edit preservation, list filtering, BFF allowlists, and Admin UI behavior.
- Documentation updated: backend/Admin/root READMEs, `docs/architecture/backend-api-v1.md`, new `docs/architecture/media-architecture.md`, `docs/architecture/database-architecture.md`, `docs/architecture/admin-dashboard.md`, dependency inventory, `.env.example`, and this progress record.
- Validation: backend typecheck, lint, **36 tests**, and production build passed; Admin typecheck, lint, **35 tests**, and production build passed; Portfolio typecheck, lint, **7 tests**, and production build passed. Backend health/version smoke checks returned HTTP 200 without MongoDB or Cloudinary configured, confirming those optional media credentials do not block unrelated endpoints. Portfolio retains its existing non-fatal `metadataBase` warning.
- Live integration status: **not verified** because no Cloudinary or MongoDB credentials were configured. No remote uploads/deletes or database writes were made. No secrets were copied, and no commit, push, or deployment occurred.
- **Phase 7 status: complete. Phase 8 was subsequently approved and is recorded below.**

## Final testing, security audit, and deployment readiness — Phase 8 results

- Reviewed backend, Admin, and Portfolio source/tests and the architecture, API, database, authentication, media, dependency, and environment documentation. No root `AGENTS.md` or Copilot instructions file was present; the app-scoped Admin and Portfolio `AGENTS.md` files were consulted. The original source project was not modified.
- Production backend configuration now rejects non-HTTPS CORS origins. Admin and Portfolio server-to-server backend requests reject HTTP in production. Portfolio metadata, canonical URLs, language alternates, Open Graph/Twitter metadata, robots, and sitemap now use the configured HTTPS site origin and all five locales.
- Contact requests are bounded to 16 KiB, malformed JSON returns 400, invalid input returns 400, email markup is escaped, and provider error details are not logged or returned. Tests use an injected email sender; no real email was sent. A platform-level rate limit is still required before public contact delivery.
- Current offline validation: Backend typecheck/lint/build and **36 tests passed**; Admin typecheck/lint/build and **36 tests passed**; Portfolio typecheck/lint/build and **13 tests passed**. Workspace `npm audit` reported **0 vulnerabilities**.
- Dependency review found newer updates available, including compatible patch/minor candidates and major-version updates. No dependency upgrade was made during this audit; see the dependency inventory and release checklist.
- Authentication, refresh rotation/reuse, origin checks, publishing isolation, media validation/deletion, Admin BFF, locale handling, contact validation, and error behavior were covered by existing/focused offline tests. Live end-to-end CMS, initial-admin, Atlas model/index/seed, Cloudinary, and Resend workflows were not executed.
- Environment scan found no local `.env`, `.env.local`, or backend `.env` files and no relevant service credentials in the process environment. No secret values were printed. Secret-name scans of client build outputs are recorded in the release checklist.
- Security findings: **Moderate** — contact endpoint needs platform/edge rate limiting; **Low** — authentication rate limiting is process-local across multiple instances; **Low** — health is a liveness check, not database readiness. No Critical or High findings were identified in the reviewed paths.
- Localization routes and message resources cover `en`, `hi`, `de`, `fr`, and `es`; build and tests verify localized metadata/alternates and sitemap routes. No browser-based production-domain locale test or Lighthouse run was possible without production configuration.
- A local production-server smoke test returned HTTP 200 for all five locales with matching HTML `lang`, canonical URLs, six hreflang entries (including `x-default`), localized Open Graph locale, and valid five-locale sitemap/robots responses. The configured production domain still requires an operator-provided `NEXT_PUBLIC_SITE_URL`.
- Added `docs/security/security-overview.md`, `docs/deployment/production-readiness.md`, and `docs/releases/phase-8-release-checklist.md`; updated root and app READMEs, dependency inventory, and this progress record.
- MongoDB Atlas, Cloudinary, and Resend live verification remain **BLOCKED** because credentials and isolated services are unavailable. No production data was accessed or changed; no deployment, commit, or push occurred.
- **Phase 8 status: complete for local validation and audit. Production recommendation: NO-GO until the release checklist's blocked/live and operational requirements are complete. Stop here; no further phase is authorized.**

## Post-audit Atlas diagnostic and local runtime follow-up

- Added `npm run backend:db:check` (also available in the backend workspace as `npm run db:check`). It disables Mongoose automatic collection and index creation, imports and checks the nine application models, issues read-only `findOne()` queries without printing documents, compares declared indexes with existing collections, and reports categorized connection failures without printing raw errors or the URI.
- Ran the diagnostic with the current environment. It returned `BLOCKED: MONGODB_URI is unset; no database connection was attempted.` This is the verified cause of the current database unavailability; Atlas DNS, TLS, IP allowlist, credentials, permissions, indexes, seed behavior, and live workflows remain untested. No URI or credentials were supplied, so no attempt was made to infer or fabricate them.
- Live local services were started without writing local environment files: Backend `http://localhost:4000`, destination Portfolio `http://localhost:3001`, and Admin `http://localhost:3101`. Original source app on `http://localhost:3000` was left untouched.
- Backend health/version returned HTTP 200; unknown routes returned 404 and malformed JSON returned 400. A database-backed public read returned HTTP 503 because MongoDB is not configured.
- Admin login returned HTTP 200, protected `/admin` redirected to login, and the unauthenticated session endpoint returned HTTP 401. Portfolio localized routes returned HTTP 200 for `en`, `hi`, `de`, `fr`, and `es`; its aggregate public content request returned HTTP 503 from the backend. No authenticated write workflows could be executed.
- No local Atlas, auth-signing, Cloudinary, or Resend credentials were present in the environment. No DB seed/admin creation, database mutation, remote media operation, email, deployment, commit, or push was performed. Live MongoDB, Cloudinary, and Resend checks remain blocked.
- Updated root/backend/database/release documentation with the diagnostic and concurrent local ports. `backend:db:check` is intentionally read-only and does not create missing collections or indexes.
- Next.js dev startup regenerated the framework-managed rules blocks in `apps/admin/AGENTS.md` and `apps/portfolio/AGENTS.md`; these generated instructions were not manually edited.

## Local MongoDB connection follow-up

- The user supplied `mongodb://localhost:27017/`. A read-only diagnostic connected successfully to the project database `portfolio`; before initialization it found no application collections. The selected database name follows `apps/backend/.env.example`.
- After explicit approval, restarted the Backend with normal development Mongoose index initialization. The nine application collections were initialized with all 15 schema-declared indexes; no documents, seed data, or administrator accounts were created or changed.
- Re-ran `npm run backend:db:check` against the local database. It passed model registration, read-only `_id` queries, database selection, and index verification for User, AuthSession, About, Skill, Experience, Project, Message, Setting, and Media, then disconnected cleanly.
- Created the ignored local `apps/backend/.env` with the supplied local MongoDB URI, `MONGODB_DB_NAME=portfolio`, and CORS origins for the running destination apps. No password or signing secret was added.
- Backend health/version and all five public content endpoints returned HTTP 200 after connection. Public About is empty and the list endpoints have zero published records. Portfolio routes remain available; Admin login page loads, but authentication is not configured because `AUTH_ACCESS_TOKEN_SECRET` and a provisioned admin are absent. No login, content-write, seed, or account-provisioning operation was performed.
- Current services remain running: Backend `:4000`, destination Portfolio `:3001`, Admin `:3101`; the original portfolio on `:3000` remains untouched. Cloudinary and Resend live checks remain blocked by missing configuration.

## Contact persistence and visitor analytics follow-up

- Portfolio `POST /api/contact` forwards validated submissions to `POST /api/v1/public/contact`; the backend requires a UUID idempotency key and stores normalized contact data before success. Resend is optional best-effort notification after persistence, so provider failure does not undo a saved message. The backend diagnostic includes the contact and analytics models without exposing credentials or sensitive fields.
- The Admin Messages workspace supports search, inclusive UTC date filters, status summaries, detail view, read/replied/archive actions, and restore-to-new behavior. Message lifecycle timestamps now update for non-publishable Message records.
- Visitor analytics is opt-in and respects Do Not Track and Global Privacy Control. It uses first-party UUIDs, normalized paths/referrers and coarse parsed metadata; raw IP addresses and full user-agent strings are not stored. Visitors can change/revoke consent. Analytics reporting is Admin-session protected, supports date/country/device filters, and uses manual retention without TTL deletion.
- Verification after these changes: backend **55 tests**, Admin **38 tests**, and Portfolio **16 tests** passed; all three typechecks and ESLint runs passed; all three production builds passed. `npm audit --workspaces --include-workspace-root` reported **0 vulnerabilities**.
- The Portfolio build initially exposed an incompatible `dynamic = "force-dynamic"` route-segment setting under Cache Components; removing that redundant setting restored the production build. POST route handlers remain dynamic by request semantics.
- No live database-backed contact, analytics, or Admin inbox workflow was executed in this follow-up. No MongoDB records were created or changed; no Resend request was sent. Cloudinary/live-provider checks and production deployment remain outside this follow-up.
- Documentation reviewed/updated for this work: root and app READMEs; backend API, database architecture, security, deployment readiness, dependency inventory, release checklist, and this progress record.

## Important decisions

- The new project is independent of the existing project.
- npm workspaces are rooted at this repository with `apps/portfolio`, `apps/backend`, and `apps/admin`; Mongoose is declared only by the backend workspace.
- Generated Next.js configuration is retained; no cache or prerendering feature was disabled.
- At the Step 3 handoff, the foundation was complete and Step 4 had not started; Phases 2–5 and portfolio Steps 4–6 have since been completed.
- Source app `apps/Frontend` is the source of truth; the source working-tree relocation is user-owned and must not be cleaned up or reverted.
- The earlier `getLocale()`/`/_not-found` build issue is resolved by the source's localized root layout plus standalone global not-found architecture; the destination adopts that tested structure without disabling Cache Components or changing the font implementation.
- Phase 8 corrected the destination sitemap's two-locale coverage and unified destination metadata, robots, and sitemap origins through `NEXT_PUBLIC_SITE_URL`. The original source project remains untouched.

## Next steps

No phase after Phase 8 is in scope. Resolve the blockers in
`docs/releases/phase-8-release-checklist.md` before deployment. The
language-ID migration and its explicit seed approval are documented below.
Do not modify the existing source project.

## CMS language-ID migration — implementation and read-only dry run

- Migrated localized Backend models and request validation to `translations` arrays containing `language_id`. Exactly one entry for each of `en`, `hi`, `de`, `fr`, and `es` is required. Message records use a scalar `language_id`.
- Updated Backend public serialization and query handling, Admin content/media types, validation, editor staging, BFF payload checks, and Portfolio API/BFF response validation. Public queries now use `language_id`; missing or duplicate matching translations fail closed with no English fallback. Published-only queries and explicit publishing behavior remain unchanged.
- Updated media alt text arrays and media-reference searches to traverse translations, including draft and `pendingChanges` references.
- The legacy locale-keyed `apps/portfolio/src/data/portfolio.mock.json` remains an import fixture, not runtime data. The seed builder validates all five source locales and creates 19 draft CMS records with 95 `language_id` translation entries. This is intentional: source UI composition is mapped into the CMS record shape during seed construction. The accompanying schema continues to validate the input fixture.
- Inventoried 15 authored JSON files in `docs/migration/language-id-data-migration.md`: one CMS input fixture, its schema, five unrelated UI message JSONs, and eight workspace/configuration JSONs. Generated build and `node_modules` files are excluded.
- Changed only `MONGODB_DB_NAME` in the ignored local `apps/backend/.env` to `nishant_portfolio`; updated `.env.example` with that safe database name and a placeholder URI format. Existing secret values, if any, were not displayed or changed. The previous database `portfolio` was not touched.
- Ran `npm run backend:seed -- --dry-run` against local MongoDB `nishant_portfolio`: **19 inserts, 0 unchanged, 0 conflicts**. No writes or collection/index creation occurred. A subsequent read-only `npm run backend:db:check` connected to the same database and reported all nine application collections/index sets uninitialized (expected before apply); it exited 1 because the diagnostic treats missing collections/indexes as incomplete.
- Validation after code changes: Backend **37 tests** / typecheck / lint / build passed; Admin **36 tests** / typecheck / lint / build passed; Portfolio **13 tests** / typecheck / lint / build passed. No dependencies or lockfile changes were needed.
- After the dry-run report was reviewed, the user explicitly approved the exact apply. `npm run backend:seed -- --apply` completed with **19 inserted, 0 unchanged, 0 conflicts**. It initialized all nine model collections and 15 declared indexes; it did not update/delete existing records or create User, Message, Media, or AuthSession documents. All content remains in draft; nothing was published.
- Post-apply checks: `npm run backend:db:check` passed all nine models and indexes. Read-only `mongosh` verification reported 1 About, 7 Skills, 5 Experiences, 5 Projects, and 1 Setting; all 19 are drafts with exactly five unique supported `language_id` translations (95 entries total, zero invalid).
- Temporary Backend/Portfolio smoke tests passed: health/version returned HTTP 200; all five public resources returned HTTP 200 for every language ID without exposing drafts; the Portfolio BFF returned `data: null, source: "backend"` for all five IDs, and all localized route HTML `lang` values matched. Temporary services were stopped.
- Live Admin authentication and authenticated content workflows remain blocked by missing local auth signing configuration/admin account. Live Cloudinary operations remain unverified. No source project, prior `portfolio` database, deployment, commit, or push was changed.
