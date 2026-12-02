# Source-to-Destination Map

This is the path-focused index for the complete application map. Steps 3–6 migrated the foundation, UI, assets, local portfolio mock route, contact API, and Resend integration. Step 7 remains pending. Use [migration-mapping.md](../architecture/migration-mapping.md), [asset-inventory.md](../architecture/asset-inventory.md), and [api-integration.md](../architecture/api-integration.md) for rationale, asset evidence, and API details.

## Source and destination roots

| Item | Exact path |
|---|---|
| Source repository | `/Users/nishantkumar/Portfoliyo/portfolio website/nishant-portfolio` |
| Source app | `/Users/nishantkumar/Portfoliyo/portfolio website/nishant-portfolio/apps/Frontend` |
| Destination repository | `/Users/nishantkumar/Portfoliyo/nishant-portfolio-v2` |
| Destination app | `/Users/nishantkumar/Portfoliyo/nishant-portfolio-v2/apps/portfolio` |

## Step 3 completed source-to-destination mapping

| Source path | Destination path | Result |
|---|---|---|
| `apps/Frontend/package.json` | `apps/portfolio/package.json` | Adapted; foundation/UI dependencies plus `resend@6.41.0` required by the migrated contact route. |
| `apps/Frontend/next.config.ts` | `apps/portfolio/next.config.ts` | Adapted for next-intl, root redirect, global not-found, and destination workspace root; cache settings retained. |
| `apps/Frontend/src/app/[locale]/layout.tsx` | `apps/portfolio/src/app/[locale]/layout.tsx` | Copied as locale-specific root layout; preserves localized HTML language, font, theme bootstrap, and providers. |
| `apps/Frontend/src/app/[locale]/page.tsx` | `apps/portfolio/src/app/[locale]/page.tsx` | Adapted; localized metadata retained and migrated portfolio composition rendered with the route locale. |
| `apps/Frontend/src/app/[locale]/opengraph-image.tsx` | `apps/portfolio/src/app/[locale]/opengraph-image.tsx` | Copied; localized generated Open Graph route. |
| `apps/Frontend/src/app/global-not-found.tsx` | `apps/portfolio/src/app/global-not-found.tsx` | Copied; standalone global 404. |
| `apps/Frontend/src/app/globals.css` | `apps/portfolio/src/app/globals.css` | Copied; Tailwind v4/theme foundation retained. |
| `apps/Frontend/src/app/robots.ts` | `apps/portfolio/src/app/robots.ts` | Copied; existing URL fallback preserved. |
| `apps/Frontend/src/app/sitemap.ts` | `apps/portfolio/src/app/sitemap.ts` | Copied; existing `en`/`hi`-only coverage preserved for later review. |
| `apps/Frontend/src/components/providers/StoreProvider.tsx` | `apps/portfolio/src/components/providers/StoreProvider.tsx` | Copied. |
| `apps/Frontend/src/components/providers/ThemeSync.tsx` | `apps/portfolio/src/components/providers/ThemeSync.tsx` | Copied; system and saved theme initialization verified in browser. |
| `apps/Frontend/src/features/portfolio/portfolioApi.ts` | `apps/portfolio/src/features/portfolio/portfolioApi.ts` | Copied; RTK Query uses the migrated local mock-data route. |
| `apps/Frontend/src/features/portfolio/portfolioSelectors.ts` | `apps/portfolio/src/features/portfolio/portfolioSelectors.ts` | Copied. |
| `apps/Frontend/src/features/portfolio/portfolioSlice.ts` | `apps/portfolio/src/features/portfolio/portfolioSlice.ts` | Copied. |
| `apps/Frontend/src/features/portfolio/portfolioTypes.ts` | `apps/portfolio/src/features/portfolio/portfolioTypes.ts` | Copied. |
| `apps/Frontend/src/features/theme/themeSlice.ts` | `apps/portfolio/src/features/theme/themeSlice.ts` | Copied; light/dark toggle reducer verified. |
| `apps/Frontend/src/i18n/navigation.ts` | `apps/portfolio/src/i18n/navigation.ts` | Copied. |
| `apps/Frontend/src/i18n/request.ts` | `apps/portfolio/src/i18n/request.ts` | Copied. |
| `apps/Frontend/src/i18n/routing.ts` | `apps/portfolio/src/i18n/routing.ts` | Copied; all five locales retained. |
| `apps/Frontend/src/lib/api/axiosBaseQuery.ts` | `apps/portfolio/src/lib/api/axiosBaseQuery.ts` | Copied. |
| `apps/Frontend/src/lib/api/axiosInstance.ts` | `apps/portfolio/src/lib/api/axiosInstance.ts` | Copied; environment variable name only, no value. |
| `apps/Frontend/src/lib/api/endpoints.ts` | `apps/portfolio/src/lib/api/endpoints.ts` | Copied. |
| `apps/Frontend/src/lib/api/errorHandler.ts` | `apps/portfolio/src/lib/api/errorHandler.ts` | Copied. |
| `apps/Frontend/src/lib/api/types.ts` | `apps/portfolio/src/lib/api/types.ts` | Copied. |
| `apps/Frontend/src/messages/de.json` | `apps/portfolio/src/messages/de.json` | Copied and JSON parsed. |
| `apps/Frontend/src/messages/en.json` | `apps/portfolio/src/messages/en.json` | Copied and JSON parsed. |
| `apps/Frontend/src/messages/es.json` | `apps/portfolio/src/messages/es.json` | Copied and JSON parsed. |
| `apps/Frontend/src/messages/fr.json` | `apps/portfolio/src/messages/fr.json` | Copied and JSON parsed. |
| `apps/Frontend/src/messages/hi.json` | `apps/portfolio/src/messages/hi.json` | Copied and JSON parsed. |
| `apps/Frontend/src/proxy.ts` | `apps/portfolio/src/proxy.ts` | Copied; locale routing verified. |
| `apps/Frontend/src/store/hooks.ts` | `apps/portfolio/src/store/hooks.ts` | Copied. |
| `apps/Frontend/src/store/index.ts` | `apps/portfolio/src/store/index.ts` | Copied. |
| `apps/Frontend/src/store/rootReducer.ts` | `apps/portfolio/src/store/rootReducer.ts` | Copied. |

Destination `tsconfig.json` was retained because it already had the required `@/* -> src/*` alias; destination ESLint config was byte-identical to source. Destination `src/app/layout.tsx` and `src/app/page.tsx` were removed to let `[locale]/layout.tsx` own the HTML shell and preserve `/` redirect behavior.

## Step 4 completed UI and data mapping

| Source path | Destination path | Result |
|---|---|---|
| `apps/Frontend/src/components/common/{DynamicSection,EmptyState,ErrorState,LoadingState,MasterCard}.tsx` | `apps/portfolio/src/components/common/` | Active shared UI components migrated. |
| `apps/Frontend/src/components/layout/Navbar.tsx` | `apps/portfolio/src/components/layout/Navbar.tsx` | Migrated; includes locale switcher, theme toggle, and responsive navigation. |
| Footer markup in `apps/Frontend/src/features/portfolio/components/PortfolioView.tsx` | `apps/portfolio/src/components/layout/Footer.tsx` | Extracted to a new destination component; source `components/layout/Footer.tsx` was zero bytes. |
| `apps/Frontend/src/features/portfolio/components/{Hero,About,Skills,Experience,Projects}.tsx` | `apps/portfolio/src/components/sections/` | Migrated and organized by section responsibility. |
| `apps/Frontend/src/features/portfolio/components/PortfolioView.tsx` | `apps/portfolio/src/features/portfolio/components/PortfolioView.tsx` | Adapted composition of all sections, Navbar, and Footer. |
| `apps/Frontend/src/features/contact/components/ContactForm.tsx` | `apps/portfolio/src/components/forms/ContactForm.tsx` | Adapted in Step 6; connected to `/api/contact`, with localized loading/success/error handling and reset/retention behavior. |
| `apps/Frontend/src/data/portfolio.mock.json` and `portfolio.schema.json` | `apps/portfolio/src/data/` | Localized mock data and schema migrated. |
| `apps/Frontend/src/lib/api/portfolioMock.ts` | `apps/portfolio/src/lib/api/portfolioMock.ts` | Migrated mock-data helper. |
| `apps/Frontend/src/app/api/portfolio/route.ts` | `apps/portfolio/src/app/api/portfolio/route.ts` | Migrated local mock-data route; all five locales return six sections. |
| `apps/Frontend/src/messages/{en,hi,de,fr,es}.json` | `apps/portfolio/src/messages/` | Preserved and added the translated contact-unavailable message. |

`lucide-react@1.84.0` was added to the destination app manifest and lockfile for the migrated navigation icons. The full viewport browser sweep could not be rerun after the final breakpoint change because cloud browser session creation was unavailable (HTTP 402); see the project progress record.

## Step 5 asset mapping

| Source path | Destination path | Result |
|---|---|---|
| `apps/Frontend/src/app/icon.svg` | `apps/portfolio/src/app/icon.svg` | Copied byte-for-byte; Next.js registers `/icon.svg`. SHA-256 verified. |
| `apps/Frontend/src/app/favicon.ico` | `apps/portfolio/src/app/favicon.ico` | Not copied; source and destination SHA-256 hashes match. |
| `apps/Frontend/public/{file,globe,next,vercel,window}.svg` | `apps/portfolio/public/{file,globe,next,vercel,window}.svg` | Not copied; all five source assets are unreferenced scaffold images and byte-identical to destination files. |
| `apps/Frontend/public/{images,icons,projects,resume}/` | None | Empty source directories; no profile/project images, resume, certificates, or documents to migrate. |
| Generated source `.next` WOFF2 files | None | Excluded generated output; the existing `next/font/google` Inter setup builds and serves the font locally. |

No component or data-file asset paths needed edits. See [asset-inventory.md](../architecture/asset-inventory.md) for file sizes, types, purposes, hashes, references, and validation.

## Root files and workspace configuration

| Source | Destination/action |
|---|---|
| `AGENTS.md` | Exclude; generated source-root guidance, destination has app-local scaffold instructions. |
| `.github/copilot-instructions.md` | Adapt to destination `.github/copilot-instructions.md` only after migration approval. |
| `.gitignore` | Merge/adapt with destination root `.gitignore`; preserve destination rules. |
| `README.md` | Use current source setup/features when the destination README is updated later; source paths were corrected in `fffb973`. |
| `PROJECT_PROGRESS.md` | Do not copy; destination progress remains its own handover. |
| `package.json` | Keep destination root manifest; source workspace scripts are reference only. |
| `package-lock.json` | Exclude; destination has its own lockfile and the source lockfile was corrected in `fffb973`. |
| `.next/`, `node_modules/`, `tsconfig.tsbuildinfo` | Exclude generated/install artifacts. |
| `.git/` | Exclude from file migration; preserve source repository state. |

## App configuration and environment

| Source | Destination/action |
|---|---|
| `apps/Frontend/.env.local` | Exclude; secret-bearing local configuration. |
| `apps/Frontend/.next/` | Exclude the whole generated directory. |
| `apps/Frontend/package.json` | Adapted `apps/portfolio/package.json`; foundation dependencies and Step 4 `lucide-react` dependency retained. |
| `apps/Frontend/next.config.ts` | Adapted `apps/portfolio/next.config.ts`; next-intl, root redirect, global not-found, and cache settings verified. |
| `apps/Frontend/tsconfig.json` | Destination config retained; its `@/* -> src/*` alias was already correct. |
| `apps/Frontend/eslint.config.mjs` | Excluded duplicate; byte-identical to destination. |
| `apps/Frontend/next-env.d.ts` | Exclude generated. |
| `apps/Frontend/tsconfig.tsbuildinfo` | Exclude generated. |

## Public and App Router files

| Source | Destination/action |
|---|---|
| `apps/Frontend/public/{file,globe,next,vercel,window}.svg` | Exclude; each is identical to destination scaffold asset and unreferenced in source app code. |
| `src/app/[locale]/layout.tsx` | Copied as localized root layout; HTML `lang`, providers, Inter, and theme bootstrap preserved. |
| `src/app/[locale]/opengraph-image.tsx` | Copied to the same relative destination route. |
| `src/app/[locale]/page.tsx` | Adapted; metadata retained and migrated UI now rendered. |
| `src/app/api/contact/route.ts` | Migrated/adapted to `apps/portfolio/src/app/api/contact/route.ts` in Step 6; Resend config is server-only. |
| `src/app/api/portfolio/route.ts` | Migrated local mock-data API handler. |
| `src/app/favicon.ico` | Exclude duplicate; identical to destination scaffold favicon. |
| `src/app/globals.css` | Copied; Tailwind v4/theme preserved. |
| `src/app/icon.svg` | Migrated in Step 5 to `apps/portfolio/src/app/icon.svg` using the App Router icon convention. |
| `src/app/global-not-found.tsx` | Copied as standalone global 404. |
| `src/app/layout.tsx` | No longer exists in current source; destination scaffold layout was removed. `[locale]/layout.tsx` owns localized root HTML. |
| `src/app/layout.tsx.backup` | Exclude inactive backup. |
| `src/app/robots.ts` | Copied; source URL fallback preserved. |
| `src/app/sitemap.ts` | Copied; source's `en`/`hi`-only coverage preserved for later review. |

## Components and features

| Source group | Destination/action |
|---|---|
| `src/components/common/{Button,Container,SectionHeading,ThemeToggle}.tsx` | Exclude; all zero bytes and unreferenced. |
| `src/components/common/{DynamicSection,EmptyState,ErrorState,LoadingState,MasterCard}.tsx` | Copy to same relative paths. |
| `src/components/layout/{Footer,LanguageSwitcher,MainLayout}.tsx` | Exclude; zero bytes; active footer/language UI is elsewhere. |
| `src/components/layout/Navbar.tsx` | Migrated to `apps/portfolio/src/components/layout/Navbar.tsx`. |
| `src/components/providers/{StoreProvider,ThemeSync}.tsx` | Copied; store lifecycle and theme synchronization preserved. |
| `src/data/{portfolio.mock.json,portfolio.schema.json}` | Migrated with the portfolio UI/mock route. |
| `src/features/contact/components/ContactForm.tsx` | Adapted into `components/forms` and connected to the migrated contact endpoint in Step 6. |
| `src/features/contact/{contactApi,contactSchema}.ts` | Exclude; zero bytes and unreferenced. |
| `src/features/portfolio/components/{About,Experience,Hero,Projects,Skills}.tsx` | Migrated to `components/sections/`; imports adapted. |
| `src/features/portfolio/components/PortfolioView.tsx` | Adapted in `features/portfolio/components/`; composes the migrated UI. |
| `src/features/portfolio/components/Services.tsx` | Exclude; zero bytes and unreferenced. |
| `src/features/portfolio/{portfolioApi,portfolioSelectors,portfolioSlice,portfolioTypes}.ts` | Copied; RTK Query state and store type relationships preserved. |
| `src/features/theme/themeSlice.ts` | Copied; light/dark reducer toggle verified. |
| `src/hooks/useScrollProgress.ts` | Exclude; zero bytes and unreferenced. |

## i18n, API utilities, messages, state, and types

| Source | Destination/action |
|---|---|
| `src/i18n/navigation.ts` | Copied to the same relative path. |
| `src/i18n/request.ts` | Copied; kept out of global not-found rendering. |
| `src/i18n/routing.ts` | Copied; preserves five supported locales. |
| `src/layout.tsx.backup` | Exclude; duplicate of app layout backup. |
| `src/lib/api/{axiosBaseQuery,axiosInstance,endpoints,errorHandler,types}.ts` | Copied as required RTK Query/Axios support. |
| `src/lib/api/portfolioMock.ts` | Migrated; used by the local portfolio API handler. |
| `src/lib/{constants,utils,validations}.ts` | Exclude; zero bytes and unreferenced. |
| `src/messages/{de,en,es,fr,hi}.json` | Copied all five locale message files. |
| `src/proxy.ts` | Copied to destination `src/proxy.ts`; Next 16 matcher and redirects verified. |
| `src/services/storage/localStorage.ts` | Exclude; zero bytes and unreferenced. |
| `src/store/hooks.ts` | Copied to the same relative path. |
| `src/store/index.ts` | Copied; one store and exported types preserved. |
| `src/store/rootReducer.ts` | Copied; theme, UI, and RTK Query reducers registered. |
| `src/styles/animations.css` | Exclude; zero bytes and unreferenced. |
| `src/types/{common,portfolio,project}.ts` | Exclude; all zero bytes; active portfolio types live in `features/portfolio/portfolioTypes.ts`. |

## Full mapping status

The detailed mapping accounts for every discovered source file and the generated/private directories as whole exclusions, plus source-root files that affect workspace migration. Steps 3–6 completed the foundation, portfolio UI, local mock route, static asset audit/migration, and contact API integration. Only the destination scaffold's root `src/app/layout.tsx` and `src/app/page.tsx` were removed; Step 7 remains pending.
