# Migration Checklist

Phase 1 Steps 3–6 are complete and recorded below. Unchecked items are deliberately deferred to Step 7 or require a separate decision.

## 0. Approval and source preservation

- [x] Review the source-to-destination map and compatibility report.
- [x] Keep the source `apps/Frontend` tree read-only; source remains clean.
- [x] Preserve the user-owned relocation; source fix was committed separately as `fffb973`, with no relocation cleanup in the destination migration.
- [ ] Confirm whether the sitemap should remain English/Hindi-only or cover all five configured locales.
- [ ] Confirm the destination site URL setting; environment variable names are documented without values.

## 1. Framework shell, routes, and localization

- [x] Use the locale-specific layout as the root layout; keep request-time locale access out of the global not-found shell.
- [x] Preserve the `/` → `/en` redirect.
- [x] Migrate and validate next-intl routing, request config, messages, navigation helpers, and Next 16 proxy/matcher.
- [x] Verify `en`, `hi`, `de`, `fr`, and `es` routes and matching HTML `lang`; `/zz` safely resolves to a 404.
- [x] Verify unmatched localized-route 404 status and standalone global not-found output.
- [x] Preserve the localized Open Graph image and metadata.

## 2. Content, components, and styling

- [x] Copy localized portfolio mock data and schema.
- [x] Port active shared components and portfolio sections; omit verified zero-byte placeholders.
- [x] Port source-specific `src/app/icon.svg` using the App Router file convention; retain identical destination scaffold assets without overwriting.
- [x] Inventory public assets and source references; document empty image/icon/project/resume directories and generated font exclusions.
- [x] Create `docs/architecture/asset-inventory.md` with asset types, sizes, hashes, dispositions, and validation.
- [x] Migrate global styles and Tailwind v4 setup without changing the existing font implementation.
- [x] Verify section order, language switching, and links; browser checks confirmed mobile menu behavior and no horizontal overflow at 390px.
- [ ] Run a full responsive viewport sweep after the final navigation breakpoint adjustment; cloud browser session creation was unavailable (HTTP 402), and no local Playwright runner is installed.

## 3. State, theme, and API behavior

- [x] Add only active dependencies required so far: Redux Toolkit, React Redux, Axios, next-intl, `lucide-react@1.84.0` for UI icons, and `resend@6.41.0` for the contact endpoint.
- [x] Port one Redux store, reducers, typed hooks, and portfolio RTK Query state.
- [x] Port `StoreProvider` and `ThemeSync`; browser-check local-storage/system theme and hydration.
- [x] Preserve `/api/portfolio` mock-data response shape and all locale variants; all five locales return six sections.
- [x] Verify the client uses the local mock-data route without introducing a backend integration.

## 4. Contact route and environment configuration (Step 6 complete)

- [x] Migrate the source contact route and add Resend only in the destination portfolio workspace.
- [x] Add `apps/portfolio/.env.example` with variable names and placeholders only.
- [x] Never copy/read out `.env.local` secret values.
- [x] Connect the form to `POST /api/contact`; verify success, server-error, network-error, loading, reset, and input-retention behavior with browser mocks.
- [x] Verify localized contact responses and success/loading messages for all five locales.
- [x] Do not send a real email unless explicitly authorized.
- [x] Document the endpoint, environment variables, security boundaries, and validation in `docs/architecture/api-integration.md`.

## 5. SEO and project configuration

- [x] Port robots and sitemap routes. The `NEXT_PUBLIC_SITE_URL` fallback is not reconciled yet.
- [ ] Apply the approved locale coverage decision to sitemap output.
- [x] Add only dependencies required by migrated imports: foundation packages plus `lucide-react@1.84.0` for the navigation UI.
- [x] Do not copy the source root lockfile; regenerate the destination lockfile after manifest changes.
- [x] Align Next/Turbopack configuration to the destination workspace; destination TypeScript alias already matched `@/* -> src/*`.
- [x] Preserve destination root workspace scripts and generated ESLint config.

## 6. Validation and handover

- [x] Run destination TypeScript check, ESLint, and production build after Step 6 changes.
- [x] Test localized routes, root redirect, theme initialization/slice toggling, Redux provider rendering, global not-found handling, five localized mock API responses, contact API/form states, app icon, favicon, and font loading.
- [x] Run production build; `/_not-found` prerender passed with `cacheComponents: true`.
- [x] Do not copy source `.env.local`, `.next`, `node_modules`, or `tsconfig.tsbuildinfo`.
- [x] Update destination `PROJECT_PROGRESS.md` with actual outcomes.
- [x] Stop after Step 6; wait for explicit approval before Step 7, and do not start Phase 2.

## Audited, not migrated

- [x] Source app/file inventory and dependency audit completed.
- [x] Compatibility risks and migration order documented.
- [x] Source TypeScript check passed.
- [x] Source ESLint check passed.
- [x] Step 3 foundation migration — complete.
- [x] Step 4 portfolio UI and mock-data route — complete.
- [x] Step 5 asset audit and source-specific app icon migration — complete; other source assets were absent or identical to destination assets.
- [x] Step 6 — API and Resend integration complete; provider delivery was not tested because credentials were unavailable.
- [x] Contact API/Resend integration — complete; no real email sent.
- [ ] Step 7 — not started.
- [ ] Phase 2 — not started.
