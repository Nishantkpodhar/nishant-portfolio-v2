# Dependency Inventory

## Manifest and runtime baseline

Source application manifest: `apps/Frontend/package.json`. Versions below are manifest ranges; installed versions are listed where confirmed from the source `node_modules`.

| Package | Source manifest | Installed/confirmed | Import/use finding |
|---|---:|---:|---|
| `next` | `16.4.6` | `16.4.6` | Used for App Router, route handlers, metadata, Next runtime. |
| `react` | `19.3.0` | `19.3.0` | Used throughout UI. |
| `react-dom` | `19.3.0` | `19.3.0` | React runtime. |
| `next-intl` | `^4.16.2` | `4.16.2` | Used by routing, request configuration, layouts, navigation, and proxy. Peer range supports Next 16 and React 19. |
| `@reduxjs/toolkit` | `^2.16.0` | `2.16.0` | Used for store, slices, and RTK Query. |
| `react-redux` | `^9.3.1` | `9.3.1` | Used for provider and Redux hooks. |
| `axios` | `^1.21.1` | `1.21.1` | Used by API client and RTK Query base adapter. |
| `resend` | `^6.41.0` | `6.41.0` | Used by contact route; requires runtime environment configuration. |
| `lucide-react` | `^1.84.0` | `1.84.0` | Imported for UI icons. |
| `framer-motion` | `^14.14.0` | `14.14.0` | Installed but no source imports found. |
| `@hookform/resolvers` | `^7.0.10` | `7.0.10` | Installed but no source imports found. |
| `react-hook-form` | `^7.92.0` | `7.92.0` | Installed but no source imports found. |
| `zod` | `^4.6.7` | `4.6.7` | Installed but no source imports found; contact schema placeholder is empty. |
| `@tailwindcss/turbopack` | `4.3.3` | `4.3.3` | Referenced by source `next.config.ts` for CSS processing. |
| `tailwindcss` | `4.3.3` | `4.3.3` | Used through the Tailwind v4 CSS import. |
| `eslint` | `^9` | `9.39.5` | Used by source lint script/config. |
| `eslint-config-next` | `16.4.6` | `16.4.6` | Next Core Web Vitals and TypeScript rules. Its peer requirement is ESLint `>=9.0.0`, TypeScript `>=3.3.1`. |
| `typescript` | `^5` | `5.9.3` | TypeScript check passed. |
| `@types/node` | `^20` | `20.19.43` | Development typings. |
| `@types/react` | `^19` | `19.3.3` | Development typings. |
| `@types/react-dom` | `^19` | `19.3.0` | Development typings. |

No source dependency was installed or removed during the Step 2 audit. Step 3 added the foundation imports listed below; Step 4 added the icon package required by the migrated navigation; Step 6 added Resend for the contact endpoint.

## Destination dependencies installed during Steps 3, 4, and 6

| Package | Exact destination version | Foundation use |
|---|---:|---|
| `@reduxjs/toolkit` | `2.16.0` | Store, slices, and RTK Query. |
| `axios` | `1.21.1` | RTK Query Axios base adapter. |
| `next-intl` | `4.16.2` | Locale routing, messages, layouts, and proxy. |
| `react-redux` | `9.3.1` | Redux provider and typed hooks. |
| `lucide-react` | `1.84.0` | Navigation, theme, and section icons used by migrated UI. |
| `resend` | `6.41.0` | Server-side email delivery from `src/app/api/contact/route.ts`; requires private runtime configuration. |

## Phase 4 test dependency

| Package | Version range | Workspace/use |
|---|---:|---|
| `tsx` | `^4.23.15` | `apps/portfolio` development dependency; runs TypeScript unit tests with Node's built-in test runner. The same package is already used by the backend workspace. |

## Phase 5 Admin Dashboard dependencies

| Package | Admin manifest version | Workspace/use |
|---|---:|---|
| `next` | `16.4.6` | Separate App Router application and server-side BFF Route Handlers. |
| `react` / `react-dom` | `19.3.0` | Admin UI and server-rendered markup. |
| `lucide-react` | `1.84.0` | Admin navigation, content, status, and workflow icons. |
| `zod` | `^4.6.7` | Client form payload validation for all five locales and backend-supported fields. |
| `tailwindcss` | `4.3.3` | Tailwind v4 stylesheet; the UI also uses local component CSS. |
| `@tailwindcss/turbopack` | `4.3.3` | Next.js/Turbopack Tailwind CSS processing, matching the portfolio workspace. |
| `tsx` | `^4.23.15` | Node's built-in test runner for API, proxy, form, navigation, and dashboard tests. |
| `eslint`, `eslint-config-next`, `typescript`, `@types/*` | Same manifest ranges as `apps/portfolio` | Admin linting and strict TypeScript checks. |

The Admin workspace reuses the already-selected Next.js, React, Tailwind,
ESLint, TypeScript, and Lucide versions. Browser uploads use the existing
`FormData`/`XMLHttpRequest` APIs; the Cloudinary SDK remains in the backend
workspace and is never bundled into the Admin app.

## Backend dependencies added in Phase 2

| Package | Exact version | Workspace/use |
|---|---:|---|
| `mongoose` | `9.13.4` | `apps/backend` only; typed MongoDB ODM, model validation, indexes, and connection lifecycle. Requires Node.js `20.19+`. |

## Backend authentication dependencies added in Phase 6

| Package | Manifest version | Workspace/use |
|---|---:|---|
| `bcryptjs` | `^3.0.2` | `apps/backend`; bcrypt password hashing at cost 12 without native bindings. |
| `jose` | `^6.1.3` | `apps/backend`; HS256 access-token signing and verification. |

Refresh tokens use Node's built-in `node:crypto` for random generation and
SHA-256 hashing. Session state is persisted in the existing Mongoose backend.

## Backend media dependency added in Phase 7

| Package | Manifest version | Workspace/use |
|---|---:|---|
| `cloudinary` | `^2.11.0` | `apps/backend`; official Node SDK for signed upload parameter generation, server-side asset verification, and safe deletion. |

No Cloudinary package or secret is included in the Admin or Portfolio browser
bundles. Uploads use signed server parameters and browser-to-Cloudinary transfer.

## Backend offline GeoIP dependency

| Package | Manifest version | Workspace/use |
|---|---:|---|
| `maxmind` | `^5.1.1` | `apps/backend`; optional local MaxMind database reader for coarse city/country enrichment without sending visitor IPs to an external service. |

The database path is server-only `GEOIP_DATABASE_PATH`. The package does not
include a GeoIP data file; operators must obtain and manage a licensed local
database themselves. Location enrichment is unavailable when the path is
unset, and lookup failure does not block contact or analytics persistence.

The language-ID data-contract migration changed no dependencies or package
versions.

Mongoose's MongoDB driver is transitive and currently resolves to `7.9.1`.
The backend upgrade from Mongoose 8 was validated with all workspace tests,
typechecks, linters, and builds; `npm audit` reports zero vulnerabilities.
The portfolio manifest has no
Mongoose dependency; the portfolio workspace `npm ls mongoose` check reports
empty. No connection-pool overrides were added because deployment topology and
workload measurements are not yet available.

Existing destination versions were retained for Next.js `16.4.6`, React / React DOM `19.3.0`, Tailwind `4.3.3`, ESLint `9.39.5`, and TypeScript `5.9.3`. `npm ls --workspace=@nishant-portfolio/portfolio --depth=0` passed. The destination install audited 410 packages with zero vulnerabilities; npm blocked optional lifecycle scripts for `@parcel/watcher` and `@swc/core`, but the final build completed without approving them.

## Workspace and lockfile condition

- Source root declares npm workspaces as `apps/*`; root scripts invoke workspace `nishant-portfolio`.
- The app at `apps/Frontend` declares the expected package name `nishant-portfolio`.
- At the Step 2 audit, the source root lockfile mapped the package under `apps/portfolio`; source commit `fffb973` later corrected this to the actual `apps/Frontend` workspace.
- The prior `npm ls --workspace=nishant-portfolio --depth=0` extraneous entries reflected the earlier package/lock mismatch, not a basis for destination dependency selection.
- Destination root uses workspace `apps/*` with `@nishant-portfolio/portfolio`, `@nishant-portfolio/backend`, and `@nishant-portfolio/admin`; the root lockfile contains the portfolio foundation/UI/Resend dependencies, backend foundation/Mongoose/auth/Cloudinary dependencies, and Admin UI dependencies.
- Source and destination lockfiles were not merged. npm reconciled the destination lockfile from the destination root after manifest changes in Steps 3, 4, and 6.

## Dependency-to-feature map

| Feature | Direct package or local dependency path |
|---|---|
| App Router, route metadata, API handlers | `next`, `react`, `react-dom` |
| Locale routing/translations | `next-intl` + `src/i18n/{routing,request,navigation}.ts`, `src/proxy.ts`, `src/messages/*.json` |
| Portfolio data state | `@reduxjs/toolkit`, `react-redux`, `portfolioApi`, `rootReducer`, store provider/hooks |
| HTTP adapter and portfolio data access | `axios`, `src/lib/api/*`, `src/features/portfolio/portfolioApi.ts` |
| Contact persistence / notification | `apps/backend` public contact route / `resend` optional notification from `src/app/api/contact/route.ts` |
| Consent-based visitor analytics | Local Portfolio consent tracker and BFF; backend analytics service; optional `maxmind` offline lookup |
| Icons | `lucide-react` |
| Styling | `tailwindcss` and `@tailwindcss/turbopack` 4.3.3 |
| Lint/type checking | `eslint`, `eslint-config-next`, `typescript`, type packages |
| Admin dashboard, API proxy, locale validation | `apps/admin/src/components/admin/*`, `apps/admin/src/lib/{api,forms,server}/*`, `zod`, `lucide-react` |
| Admin authentication and sessions | `bcryptjs`, `jose`, Mongoose `User` / `AuthSession` / `RateLimitCounter` models, same-origin Admin BFF |

## Peer and version compatibility

- Source and destination use the same Next.js, React, React DOM, and Tailwind versions, so no framework-major migration is currently required.
- Installed `next-intl@4.16.2` peer ranges include Next `^16.0.0` and React `^19.0.0`.
- Installed `eslint-config-next@16.4.6` accepts ESLint `>=9.0.0`, matching source ESLint `9.39.5`.
- No peer incompatibility was observed from the manifests and installed package metadata inspected. The destination TypeScript check, ESLint, and production build passed after adding `lucide-react@1.84.0` and `resend@6.41.0`.
- The source package versions are not automatically the destination dependency plan; unused packages should not be added without an active import or approved feature requirement.

## Environment variable names (values intentionally omitted)

Names referenced by source code or the private local env file:

- `RESEND_API_KEY`
- `CONTACT_TO_EMAIL`
- `CONTACT_FROM_EMAIL`
- `NEXT_PUBLIC_CONTACT_EMAIL`
- `BACKEND_API_BASE_URL` (server-only backend origin; defaults to localhost:4000)
- `AUTH_ACCESS_TOKEN_SECRET` (backend-only JWT signing secret; at least 32 bytes)
- `AUTH_ACCESS_TOKEN_TTL_SECONDS`, `AUTH_REFRESH_TOKEN_TTL_DAYS`
- `AUTH_ACCESS_COOKIE_PATH`, `AUTH_REFRESH_COOKIE_PATH`
- `CORS_ORIGINS` (backend mutation-origin allowlist, including the Admin origin)
- `NEXT_PUBLIC_SITE_URL`
- `NODE_ENV` (runtime environment)

The `.env.local` file was not read for values and must not be copied. The source project has inconsistent URL fallbacks; it was not modified. The destination now resolves page metadata, canonical URLs, robots, and sitemap from the shared `NEXT_PUBLIC_SITE_URL` setting, with an HTTPS placeholder for local/offline builds.

## Audit limits

“No imports found” was established by source import search, not by removal from the source project. Step 2 itself was read-only; the migration added only destination packages needed by migrated code. Resend provider delivery was not tested because no credentials were available, and no real email was sent.

## Phase 8 dependency and vulnerability review (historical snapshot)

- `npm audit --workspaces --include-workspace-root`: **0 vulnerabilities** reported across the workspace dependency graph after upgrading Mongoose to `9.13.4` / MongoDB driver `7.9.1`.
- The Phase 8 `npm outdated` output was a point-in-time snapshot; its listed Mongoose `8.24.12` is superseded by the Phase 1 remediation below.
- No packages were upgraded during the Phase 8 audit. The later Mongoose major upgrade was compatibility-checked and regression-tested as recorded below.
- The audit used the npm advisory database available at audit time. A clean audit does not replace code review, runtime monitoring, or regular dependency maintenance.

## Phase 1 dependency remediation

The backend now pins its supported major through manifest range
`mongoose@^9.13.4`; the lockfile resolves `mongoose@9.13.4` and
`mongodb@7.9.1`. This resolves the three reviewed MongoDB driver advisories.
The update was validated with 55 backend tests, backend typecheck/lint/build,
all other workspace checks, and a clean workspace `npm audit`. Mongoose 9
requires Node.js `20.19.0` or newer.
