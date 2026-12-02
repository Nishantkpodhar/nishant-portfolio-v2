# Migration Mapping and Architecture

## Root and workspace disposition

| Source | Destination | Action | Reason |
|---|---|---|---|
| Root `AGENTS.md` | None | Exclude | Source-root Next.js-generated instructions; the destination app already has its scaffold's app instructions. |
| Root `.github/copilot-instructions.md` | Destination `.github/copilot-instructions.md` | Adapt | Preserve useful repository workflow rules, updating paths and phases to the new repository. |
| Root `.gitignore` | Destination `.gitignore` | Adapt/merge | Keep destination ignore rules and add only verified source-specific patterns if missing. |
| Root `README.md` | Destination `README.md` | Adapt later | Source paths were corrected in source commit `fffb973`; use current verified setup/features when the destination README is updated. |
| Root `PROJECT_PROGRESS.md` | Destination `PROJECT_PROGRESS.md` | Exclude as source file | It is source history, not application code; use its relevant history as evidence, while maintaining the destination handover separately. |
| Root `package.json` | Destination root `package.json` | Adapt only if needed | Destination already defines `apps/*` and scripts for `@nishant-portfolio/portfolio`; do not replace it with source workspace scripts. |
| Root `package-lock.json` | None | Exclude | Destination has its own lockfile; source lockfile was corrected in source commit `fffb973` but must not be merged. |
| Root `.next/`, `node_modules/`, `tsconfig.tsbuildinfo` | None | Exclude | Generated output, installed packages, and compiler cache. |
| `.git/` and working-tree state | None | Exclude/preserve | Repository metadata and existing user-owned relocation state must remain untouched. |
| `apps/Frontend/.env.local` | None | Exclude | Private values must not be copied. Later provide only variable names/placeholders in an example file if requested. |
| `apps/Frontend/.next/` | None | Exclude | Generated Next.js build/development output; exclude the entire directory. |
| `apps/Frontend/package.json` | `apps/portfolio/package.json` | Adapted | Kept destination workspace name/scripts; installed foundation/UI dependencies plus `resend@6.41.0` for the migrated contact route. |
| `apps/Frontend/next.config.ts` | `apps/portfolio/next.config.ts` | Adapted | Added next-intl plugin, `/` redirect, `globalNotFound`, and destination monorepo Turbopack root; retained both cache settings. Did not carry `agentFeedback`, honoring destination `--no-agent-feedback`. |
| `apps/Frontend/tsconfig.json` | `apps/portfolio/tsconfig.json` | Preserved/adapted | Destination config already had strict/JSON support and the required `@/* -> src/*` alias; no edit was needed. |
| `apps/Frontend/eslint.config.mjs` | `apps/portfolio/eslint.config.mjs` | Preserved | Byte-identical to the destination scaffold config; lint passed. |
| `apps/Frontend/next-env.d.ts` | None | Exclude | Next.js-generated declaration. |
| `apps/Frontend/tsconfig.tsbuildinfo` | None | Exclude | Generated compiler cache. |

## App file mapping

Steps 3–6 were approved and executed. Foundation, UI, assets, and contact API rows below record actual outcomes; Step 7 and later-phase work remain deferred. The table maps the inspected source app tree, including zero-byte files.

| Source path (relative to source repository) | Destination path | Action | Reason |
|---|---|---|---|
| `apps/Frontend/public/file.svg` | `apps/portfolio/public/file.svg` | Exclude duplicate | Byte-identical destination scaffold asset; no source reference found. |
| `apps/Frontend/public/globe.svg` | `apps/portfolio/public/globe.svg` | Exclude duplicate | Byte-identical destination scaffold asset; no source reference found. |
| `apps/Frontend/public/next.svg` | `apps/portfolio/public/next.svg` | Exclude duplicate | Byte-identical destination scaffold asset; no source reference found. |
| `apps/Frontend/public/vercel.svg` | `apps/portfolio/public/vercel.svg` | Exclude duplicate | Byte-identical destination scaffold asset; no source reference found. |
| `apps/Frontend/public/window.svg` | `apps/portfolio/public/window.svg` | Exclude duplicate | Byte-identical destination scaffold asset; no source reference found. |
| `apps/Frontend/src/app/[locale]/layout.tsx` | `apps/portfolio/src/app/[locale]/layout.tsx` | Adapted | Now the root layout for localized routes; retains locale validation, static params, `setRequestLocale`, HTML `lang`, messages, Inter, theme bootstrap, and Redux/i18n providers. |
| `apps/Frontend/src/app/[locale]/opengraph-image.tsx` | `apps/portfolio/src/app/[locale]/opengraph-image.tsx` | Copied | Localized generated Open Graph image route included in the successful build. |
| `apps/Frontend/src/app/[locale]/page.tsx` | `apps/portfolio/src/app/[locale]/page.tsx` | Adapted | Preserves localized metadata and locale checks; renders the migrated portfolio composition with the route locale. |
| `apps/Frontend/src/app/api/contact/route.ts` | `apps/portfolio/src/app/api/contact/route.ts` | Adapted in Step 6 | Preserves request/response contract and localized messages; safely validates input, escapes HTML, and initializes Resend only after server configuration checks. |
| `apps/Frontend/src/app/api/portfolio/route.ts` | `apps/portfolio/src/app/api/portfolio/route.ts` | Copied | Local mock-data route supports the existing RTK Query portfolio flow; no backend service was added. |
| `apps/Frontend/src/app/favicon.ico` | `apps/portfolio/src/app/favicon.ico` | Exclude duplicate | Byte-identical to destination scaffold favicon. |
| `apps/Frontend/src/app/globals.css` | `apps/portfolio/src/app/globals.css` | Copied | Migrated Tailwind v4 and source theme tokens; font implementation was not changed. |
| `apps/Frontend/src/app/icon.svg` | `apps/portfolio/src/app/icon.svg` | Copied in Step 5 | Source-specific “NK” icon; byte-for-byte copy registered by the Next.js App Router icon convention. |
| `apps/Frontend/src/app/global-not-found.tsx` | `apps/portfolio/src/app/global-not-found.tsx` | Copied | Standalone global 404 with independent HTML, Inter, and global CSS. |
| `apps/Frontend/src/app/layout.tsx` | None; destination `src/app/layout.tsx` removed | Resolved/adapted | Current source has no global `app/layout.tsx`; the shell lives in `[locale]/layout.tsx`. This avoids the earlier root `getLocale()` prerender issue. |
| `apps/Frontend/src/app/layout.tsx.backup` | None | Exclude | Inactive backup; duplicate of `src/layout.tsx.backup`. |
| `apps/Frontend/src/app/robots.ts` | `apps/portfolio/src/app/robots.ts` | Copied | Metadata route builds; source `NEXT_PUBLIC_SITE_URL` fallback is unchanged. |
| `apps/Frontend/src/app/sitemap.ts` | `apps/portfolio/src/app/sitemap.ts` | Copied | Source behavior preserved (only `en`/`hi` listed); expanding locale coverage remains an explicit decision. |
| `apps/Frontend/src/components/common/Button.tsx` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/components/common/Container.tsx` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/components/common/DynamicSection.tsx` | `apps/portfolio/src/components/common/DynamicSection.tsx` | Copied | Active reusable section component; styling and imports retained/adapted. |
| `apps/Frontend/src/components/common/EmptyState.tsx` | `apps/portfolio/src/components/common/EmptyState.tsx` | Copied | Active state component. |
| `apps/Frontend/src/components/common/ErrorState.tsx` | `apps/portfolio/src/components/common/ErrorState.tsx` | Copied | Active state component. |
| `apps/Frontend/src/components/common/LoadingState.tsx` | `apps/portfolio/src/components/common/LoadingState.tsx` | Copied | Active state component. |
| `apps/Frontend/src/components/common/MasterCard.tsx` | `apps/portfolio/src/components/common/MasterCard.tsx` | Copied | Active reusable UI component. |
| `apps/Frontend/src/components/common/SectionHeading.tsx` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/components/common/ThemeToggle.tsx` | None | Exclude | Zero bytes; active theme control is in navigation. |
| `apps/Frontend/src/components/layout/Footer.tsx` | None | Excluded | Zero-byte source placeholder. Destination `components/layout/Footer.tsx` was created by extracting the existing footer markup from `PortfolioView.tsx`. |
| `apps/Frontend/src/components/layout/LanguageSwitcher.tsx` | None | Exclude | Zero bytes; active language UI is in `Navbar.tsx`. |
| `apps/Frontend/src/components/layout/MainLayout.tsx` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/components/layout/Navbar.tsx` | `apps/portfolio/src/components/layout/Navbar.tsx` | Copied/adapted | Header/navigation, language switcher, Redux theme toggle, and responsive menu migrated; destination responsive breakpoints were adjusted for narrow screens. |
| `apps/Frontend/src/components/providers/StoreProvider.tsx` | `apps/portfolio/src/components/providers/StoreProvider.tsx` | Copied | Preserved one store instance per provider; browser render succeeded without hydration/page errors. |
| `apps/Frontend/src/components/providers/ThemeSync.tsx` | `apps/portfolio/src/components/providers/ThemeSync.tsx` | Copied | Preserved system/local-storage theme initialization and document synchronization; browser-checked. |
| `apps/Frontend/src/data/portfolio.mock.json` | `apps/portfolio/src/data/portfolio.mock.json` | Copied | Localized mock portfolio data used by the destination mock-data route. |
| `apps/Frontend/src/data/portfolio.schema.json` | `apps/portfolio/src/data/portfolio.schema.json` | Copied | Portfolio data schema retained with the migrated data. |
| `apps/Frontend/src/features/contact/components/ContactForm.tsx` | `apps/portfolio/src/components/forms/ContactForm.tsx` | Adapted in Step 6 | Connected to the contact route with localized loading, success, server-error, and network-error states; resets only on success. |
| `apps/Frontend/src/features/contact/contactApi.ts` | None | Exclude | Zero bytes and no imports found; active form calls the route directly. |
| `apps/Frontend/src/features/contact/contactSchema.ts` | None | Exclude | Zero bytes and no imports found; no active Zod schema found. |
| `apps/Frontend/src/features/portfolio/components/About.tsx` | `apps/portfolio/src/components/sections/About.tsx` | Copied/adapted | Active portfolio section organized in the destination sections directory. |
| `apps/Frontend/src/features/portfolio/components/Experience.tsx` | `apps/portfolio/src/components/sections/Experience.tsx` | Copied/adapted | Active portfolio section organized in the destination sections directory. |
| `apps/Frontend/src/features/portfolio/components/Hero.tsx` | `apps/portfolio/src/components/sections/Hero.tsx` | Copied/adapted | Active portfolio section organized in the destination sections directory; decorative glow adjusted to avoid viewport overflow. |
| `apps/Frontend/src/features/portfolio/components/PortfolioView.tsx` | `apps/portfolio/src/features/portfolio/components/PortfolioView.tsx` | Adapted | Connects the localized API data to all six sections, Navbar, and extracted Footer. |
| `apps/Frontend/src/features/portfolio/components/Projects.tsx` | `apps/portfolio/src/components/sections/Projects.tsx` | Copied/adapted | Active portfolio section organized in the destination sections directory. |
| `apps/Frontend/src/features/portfolio/components/Services.tsx` | None | Exclude | Zero bytes and no imports found; no active services section. |
| `apps/Frontend/src/features/portfolio/components/Skills.tsx` | `apps/portfolio/src/components/sections/Skills.tsx` | Copied/adapted | Active portfolio section organized in the destination sections directory. |
| `apps/Frontend/src/features/portfolio/portfolioApi.ts` | `apps/portfolio/src/features/portfolio/portfolioApi.ts` | Copied | RTK Query slice and locale query registered; it now uses the migrated local mock-data route. |
| `apps/Frontend/src/features/portfolio/portfolioSelectors.ts` | `apps/portfolio/src/features/portfolio/portfolioSelectors.ts` | Copied | Selector state shapes and store types retained. |
| `apps/Frontend/src/features/portfolio/portfolioSlice.ts` | `apps/portfolio/src/features/portfolio/portfolioSlice.ts` | Copied | Portfolio UI state reducer migrated. |
| `apps/Frontend/src/features/portfolio/portfolioTypes.ts` | `apps/portfolio/src/features/portfolio/portfolioTypes.ts` | Copied | RTK Query and portfolio types migrated. |
| `apps/Frontend/src/features/theme/themeSlice.ts` | `apps/portfolio/src/features/theme/themeSlice.ts` | Copied | Theme state migrated; light/dark reducer toggle test passed. |
| `apps/Frontend/src/hooks/useScrollProgress.ts` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/i18n/navigation.ts` | `apps/portfolio/src/i18n/navigation.ts` | Copied | Localized navigation helpers migrated. |
| `apps/Frontend/src/i18n/request.ts` | `apps/portfolio/src/i18n/request.ts` | Copied | Request config/message loading migrated; not imported by the global 404. |
| `apps/Frontend/src/i18n/routing.ts` | `apps/portfolio/src/i18n/routing.ts` | Copied | Five locales and always-prefixed routing retained. |
| `apps/Frontend/src/layout.tsx.backup` | None | Exclude | Byte-identical to `src/app/layout.tsx.backup`; inactive backup. |
| `apps/Frontend/src/lib/api/axiosBaseQuery.ts` | `apps/portfolio/src/lib/api/axiosBaseQuery.ts` | Copied | RTK Query/Axios adapter migrated. |
| `apps/Frontend/src/lib/api/axiosInstance.ts` | `apps/portfolio/src/lib/api/axiosInstance.ts` | Copied | Optional API base URL behavior retained; no env values copied. |
| `apps/Frontend/src/lib/api/endpoints.ts` | `apps/portfolio/src/lib/api/endpoints.ts` | Copied | Shared endpoint definition migrated. |
| `apps/Frontend/src/lib/api/errorHandler.ts` | `apps/portfolio/src/lib/api/errorHandler.ts` | Copied | API error normalization migrated. |
| `apps/Frontend/src/lib/api/portfolioMock.ts` | `apps/portfolio/src/lib/api/portfolioMock.ts` | Copied | Provides localized mock data to the migrated `/api/portfolio` route. |
| `apps/Frontend/src/lib/api/types.ts` | `apps/portfolio/src/lib/api/types.ts` | Copied | API adapter types migrated. |
| `apps/Frontend/src/lib/constants.ts` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/lib/utils.ts` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/lib/validations.ts` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/messages/de.json` | `apps/portfolio/src/messages/de.json` | Copied | German messages copied and parsed successfully. |
| `apps/Frontend/src/messages/en.json` | `apps/portfolio/src/messages/en.json` | Copied | English messages copied and parsed successfully. |
| `apps/Frontend/src/messages/es.json` | `apps/portfolio/src/messages/es.json` | Copied | Spanish messages copied and parsed successfully. |
| `apps/Frontend/src/messages/fr.json` | `apps/portfolio/src/messages/fr.json` | Copied | French messages copied and parsed successfully. |
| `apps/Frontend/src/messages/hi.json` | `apps/portfolio/src/messages/hi.json` | Copied | Hindi messages copied and parsed successfully. |
| `apps/Frontend/src/proxy.ts` | `apps/portfolio/src/proxy.ts` | Copied | Next 16 proxy convention/matcher retained; locale redirects verified. |
| `apps/Frontend/src/services/storage/localStorage.ts` | None | Exclude | Zero bytes and no imports found; active theme storage is handled elsewhere. |
| `apps/Frontend/src/store/hooks.ts` | `apps/portfolio/src/store/hooks.ts` | Copied | Typed Redux hooks migrated. |
| `apps/Frontend/src/store/index.ts` | `apps/portfolio/src/store/index.ts` | Copied | One configured store and exported types migrated. |
| `apps/Frontend/src/store/rootReducer.ts` | `apps/portfolio/src/store/rootReducer.ts` | Copied | Theme, portfolio UI, and RTK Query reducers registered. |
| `apps/Frontend/src/styles/animations.css` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/types/common.ts` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/src/types/portfolio.ts` | None | Exclude | Zero bytes; active types are in `features/portfolio/portfolioTypes.ts`. |
| `apps/Frontend/src/types/project.ts` | None | Exclude | Zero bytes and no imports found. |
| `apps/Frontend/tsconfig.json` | `apps/portfolio/tsconfig.json` | Adapt | Also listed with app configuration; preserve destination `src` alias and Next-generated includes. |
| `apps/Frontend/tsconfig.tsbuildinfo` | None | Exclude | Generated compiler cache. |

## Destination files to preserve

The destination root workspace and generated ESLint config remain authoritative. Destination `src/app/layout.tsx` and `src/app/page.tsx` were removed so the localized layout can own `<html>`/`<body>` and `/` can use the configured redirect. Global CSS and Next config were adapted, while `tsconfig.json` already matched the required alias. The destination starter public SVGs and favicon were not overwritten. `components/layout/Footer.tsx` is a destination-only extraction of footer markup from the source portfolio composition.

## Configuration and import notes

- Source uses relative imports; no `@/` imports were found. Source `@/*` currently maps to `./*`; destination maps it to `src/*`.
- Source Tailwind is v4 via CSS import and Turbopack CSS loader; there is no separate `tailwind.config.*`.
- Preserve one `StoreProvider` and a single Redux store; avoid instantiating the store at module scope if current provider lifecycle is relied upon.
- The RTK Query client, Axios support, localized mock data, and `/api/portfolio` route are migrated. Step 6 also migrated `/api/contact`, connected the form, added Resend, and documented placeholder environment variables. See [api-integration.md](./api-integration.md).
- The exact dependency selection and risk list are in [dependency-inventory.md](./dependency-inventory.md) and [compatibility-report.md](./compatibility-report.md).
