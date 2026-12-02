# Existing Project Audit

## Scope and evidence

- Source repository: `/Users/nishantkumar/Portfoliyo/portfolio website/nishant-portfolio`
- Actual source application: `apps/Frontend`
- Destination repository: `/Users/nishantkumar/Portfoliyo/nishant-portfolio-v2`
- Destination application: `apps/portfolio`
- This is a read-only audit. No source or destination application files, manifests, dependencies, or environment files were changed.
- Read the source `AGENTS.md`, `.github/copilot-instructions.md`, `README.md`, `PROJECT_PROGRESS.md`, root and app manifests, and app configuration. At audit time, source docs still described the former `apps/portfolio` location; source commit `fffb973` later corrected those paths.

## Source changes after this audit

This document records the Step 2 audit snapshot. Before Step 3, source commit `fffb973` fixed the reported `/_not-found` build failure: the global `src/app/layout.tsx` was removed, the localized shell became the root layout at `src/app/[locale]/layout.tsx`, and `src/app/global-not-found.tsx` was added. The source lockfile and README paths were also corrected to `apps/Frontend`. The source repository is now clean on `main`; Step 3 used this updated source state and did not modify it.

Validation recorded for that source fix included TypeScript, ESLint, production build with static `/_not-found`, and route checks for localized HTML language, redirects, not-found status, and the portfolio API. Earlier statements below about the root `getLocale()` call, stale workspace path, and in-progress relocation are historical Step 2 findings, not the current source state.

## Step 2 source working tree snapshot

At inspection, the existing repository already had staged/uncommitted-looking working-tree changes: tracked files under `apps/portfolio` were reported deleted and the corresponding `apps/Frontend/` tree was untracked. This is consistent with the user's in-progress application relocation. The state was preserved; no checkout, cleanup, or source write was performed.

The source root's workspace glob is `apps/*`; its root scripts target the workspace name `nishant-portfolio`. The app manifest at `apps/Frontend/package.json` has that name, but the root lockfile still contains the prior `apps/portfolio` path. `npm ls --workspace=nishant-portfolio --depth=0` had reported extraneous packages in this mismatched install/lock state. Do not treat that output alone as proof that packages are unused; review manifest imports and regenerate a consistent lockfile only during an approved migration.

## Source structure

Generated output and installed dependencies are shown for disposition but are not application source:

```text
nishant-portfolio/
├── .github/
│   └── copilot-instructions.md
├── .next/                         [generated; exclude]
├── apps/
│   └── Frontend/
│       ├── .next/                 [generated; exclude]
│       ├── public/
│       │   ├── file.svg
│       │   ├── globe.svg
│       │   ├── next.svg
│       │   ├── vercel.svg
│       │   └── window.svg
│       ├── src/
│       │   ├── app/
│       │   │   ├── [locale]/
│       │   │   │   ├── layout.tsx
│       │   │   │   ├── opengraph-image.tsx
│       │   │   │   └── page.tsx
│       │   │   ├── api/
│       │   │   │   ├── contact/route.ts
│       │   │   │   └── portfolio/route.ts
│       │   │   ├── favicon.ico
│       │   │   ├── globals.css
│       │   │   ├── icon.svg
│       │   │   ├── layout.tsx
│       │   │   ├── layout.tsx.backup
│       │   │   ├── robots.ts
│       │   │   └── sitemap.ts
│       │   ├── components/
│       │   │   ├── common/        [9 files]
│       │   │   ├── layout/        [4 files]
│       │   │   └── providers/     [2 files]
│       │   ├── data/              [2 JSON files]
│       │   ├── features/
│       │   │   ├── contact/       [form and two empty files]
│       │   │   ├── portfolio/     [sections, API, slice, selectors, types]
│       │   │   └── theme/         [theme slice]
│       │   ├── hooks/
│       │   ├── i18n/
│       │   ├── lib/
│       │   │   └── api/           [6 active files]
│       │   ├── messages/          [de, en, es, fr, hi]
│       │   ├── services/storage/
│       │   ├── store/
│       │   ├── styles/
│       │   ├── types/
│       │   ├── layout.tsx.backup
│       │   └── proxy.ts
│       ├── .env.local             [private; exclude]
│       ├── eslint.config.mjs
│       ├── next-env.d.ts          [generated; exclude]
│       ├── next.config.ts
│       ├── package.json
│       ├── tsconfig.json
│       └── tsconfig.tsbuildinfo   [generated; exclude]
├── node_modules/                  [installed; exclude]
├── .gitignore
├── AGENTS.md
├── package-lock.json
├── package.json
├── PROJECT_PROGRESS.md
├── README.md
└── tsconfig.tsbuildinfo           [generated; exclude]
```

The exact per-file destination/action is in [migration-mapping.md](./migration-mapping.md) and [source-to-destination-map.md](../migration/source-to-destination-map.md).

## Routes and runtime behavior

| Source route | Implementation and observed behavior |
|---|---|
| `/` | Next.js redirect to `/en` (temporary redirect). |
| `/[locale]` | Localized portfolio page for `en`, `hi`, `de`, `fr`, and `es`; locale pages have static params and next-intl messages. |
| `/[locale]` metadata | Localized metadata and a generated Open Graph image route at `/[locale]/opengraph-image`. |
| `GET /api/portfolio?locale=...` | Returns localized portfolio data from the local mock JSON. |
| `POST /api/contact` | Server route uses Resend and environment configuration to deliver contact messages. Do not send a real message as part of migration validation. |
| `/robots.txt` | Metadata route; site URL uses configured value with a placeholder fallback. |
| `/sitemap.xml` | Metadata route currently emits English and Hindi locale URLs only, although five locales are configured. This is a verified coverage mismatch; do not silently change it during migration. |
| favicon/icon | `favicon.ico` is identical to the fresh destination scaffold's file. `icon.svg` is source-specific and contains an “NK” mark. |

No authored `not-found.tsx`, `global-not-found.tsx`, `loading.tsx`, or `error.tsx` was found. The user-provided previous build output reports a prerender failure on `/_not-found`; it identifies `getLocale()` in the global root layout as request-time locale access. A source production build was not run during this audit.

## Feature inventory

- **Portfolio sections:** hero, about, skills, experience, projects, and contact, composed by `features/portfolio/components/PortfolioView.tsx`.
- **Content:** mock portfolio JSON and schema; five locale message files. The content data has five localized variants and six section groups per locale.
- **Navigation:** `Navbar` includes locale switching and theme controls. The `Footer` and `LanguageSwitcher` files exist but are empty; the active footer is rendered in the portfolio composition.
- **Contact:** contact form submits directly to `/api/contact`; server-side email delivery is wired to Resend. Form validation is currently native/browser-side rather than the unused form/schema placeholders.
- **State:** Redux Toolkit store, typed hooks, portfolio API state, active-section UI slice, and theme slice.
- **Theme:** `ThemeSync` coordinates Redux, local storage, and system preference; theme CSS variables/styles are in global CSS.
- **Portfolio data API:** RTK Query endpoints use an Axios base-query adapter and local mock fallback. The route handler also exposes mock data.
- **Internationalization:** next-intl routing, request configuration, navigation helpers, proxy, locale-specific layouts, and message JSON.
- **SEO:** metadata, locale Open Graph image, robots, and sitemap routes.
- **Not present:** no verified admin UI, database, Mongoose, backend service, or database integration in this application.

## Dependency and import findings

See [dependency-inventory.md](./dependency-inventory.md) for exact manifest ranges and direct-import evidence.

The main dependency paths are:

1. `src/proxy.ts` → `src/i18n/routing.ts` → next-intl locale middleware; `navigation.ts` derives localized navigation helpers from the same routing configuration.
2. `app/[locale]/layout.tsx` → locale validation/static params, `setRequestLocale`, request messages, `NextIntlClientProvider`, global shell/providers; `[locale]/page.tsx` → `PortfolioView`.
3. `PortfolioView` → hero/about/skills/experience/projects/contact form; `Navbar` provides header/navigation controls; the portfolio composition contains the footer.
4. `StoreProvider` → store/root reducer → portfolio and theme slices plus RTK Query API; typed store hooks and selectors consume the store.
5. `portfolioApi` → Axios base query → Axios instance, endpoint definitions, error normalization, and mock fallback.
6. `ContactForm` → `POST /api/contact`; the server route → Resend and environment variables.
7. Locale messages are selected by next-intl request configuration and provided by the locale layout.

No circular import or unresolved module was found in the inspected dependency graph. TypeScript and ESLint both passed against the source tree. No `@/` source imports were found, although the source TypeScript alias currently maps `@/*` to the app root and the destination scaffold maps it to `src/*`.

## Empty, duplicate, generated, and unused items

Nineteen source files are zero bytes and have no imports found:

- `components/common/{Button,Container,SectionHeading,ThemeToggle}.tsx`
- `components/layout/{Footer,LanguageSwitcher,MainLayout}.tsx`
- `features/contact/{contactApi,contactSchema}.ts`
- `features/portfolio/components/Services.tsx`
- `hooks/useScrollProgress.ts`
- `lib/{constants,utils,validations}.ts`
- `services/storage/localStorage.ts`
- `styles/animations.css`
- `types/{common,portfolio,project}.ts`

Active equivalents are implemented elsewhere where applicable; these empty files should not be copied as functional modules.

`src/app/layout.tsx.backup` and `src/layout.tsx.backup` are byte-identical backups, not active Next.js route files. Exclude both. `next-env.d.ts`, both `.next/` trees, both TypeScript build-info files, and `node_modules/` are generated or installed and excluded. Do not copy `.env.local`.

All five generic `public/*.svg` files and `src/app/favicon.ico` compare byte-for-byte identical to destination scaffold files; none of those generic public SVGs are referenced by app code. Avoid overwriting destination copies. `src/app/icon.svg` is unique and is the only identified source-specific static image.

The source manifests include `framer-motion`, `@hookform/resolvers`, `react-hook-form`, and `zod`, but no imports of these packages were found. The contact form uses native form validation. Reassess before adding these dependencies to the destination; do not remove from the source during this audit.

## Validation and limits

- Source TypeScript: `npx tsc --noEmit --incremental false -p apps/Frontend/tsconfig.json` — passed.
- Source lint: `npm run lint --workspace=nishant-portfolio` — passed.
- The prior user-provided production build report fails prerendering `/_not-found` due to `getLocale()` in the root layout; this audit did not rerun a production build.
- No live email/API integration test was performed.
- No source file, environment value, dependency, or application code was changed.
- Destination Step 1 checks are recorded in the destination progress file; this documentation-only step did not rerun them.

## Recommended next action

Review the compatibility report and migration checklist. Begin file migration only after explicit approval. Keep the existing source tree untouched, resolve the locale/root-not-found architecture before porting layouts, and verify all routes, theme/store hydration, i18n, contact UI, and build behavior in the destination.
