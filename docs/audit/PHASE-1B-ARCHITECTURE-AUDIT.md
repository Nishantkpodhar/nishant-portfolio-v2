# Phase 1B — Architecture Audit

## Public Portfolio

`apps/portfolio` is a Next.js App Router application. The localized page and
layout are under `src/app/[locale]/`; the supported locales are `en`, `hi`,
`de`, `fr`, and `es`. `src/proxy.ts` and `src/i18n/` provide locale routing.
`src/features/portfolio/components/PortfolioView.tsx` composes the portfolio
sections. Redux Toolkit and RTK Query manage browser-side view state and
same-origin API access; public data reads are performed server-side by
`src/app/api/portfolio/route.ts` and `src/lib/api/backendPortfolio.ts`.

The app has loading/error/empty states, localized metadata, canonical and
language alternates, Open Graph/Twitter metadata, an Open Graph image route,
`robots.ts`, and `sitemap.ts`. `next.config.ts` configures the monorepo
Turbopack root, Cache Components, partial prefetching, and `/` to `/en`.
Contact and consent-based page-view handlers are in `src/app/api/`.

## Admin CMS

`apps/admin` is a separate Next.js application. Protected routes are under
`src/app/admin/(protected)/`; `layout.tsx` calls the server-side session
check before rendering protected content and renders an unavailable state if
the backend cannot be reached. Login and protected calls use same-origin BFF
handlers under `src/app/admin/api/v1/`.

Admin screens and editors are under `src/components/admin/`. API types/clients,
form schemas, route allowlists, and server-side session/proxy logic live under
`src/lib/`. The BFF keeps backend credentials and cookies server-side. The
implemented dashboard includes content CRUD and publishing, media, messages,
settings, and visitor analytics. All provisioned admins share the same
permissions; no role or user-management UI is present.

## Backend

`apps/backend/src/server.ts` initializes environment handling, conditionally
connects MongoDB, listens on `PORT`, and handles SIGINT/SIGTERM. `src/app.ts`
installs Pino HTTP logging, Helmet, CORS, a 1 MiB JSON body limit, versioned
routes, and common not-found/error handling.

| Concern | Implementation |
|---|---|
| API prefix | `/api/v1` |
| Health/version | `routes/health.routes.ts`, `routes/version.routes.ts` |
| Authentication | `routes/auth.routes.ts`, `services/auth.service.ts`, `services/auth.repository.ts` |
| Admin resources/media | `routes/admin.routes.ts`, `controllers/`, `services/resource.service.ts`, `services/media.service.ts` |
| Public API | `routes/public.routes.ts`, `controllers/public.controller.ts`, `validators/public.schemas.ts` |
| Analytics | `routes/admin-analytics.routes.ts`, `services/visitor-analytics.service.ts` |
| Validation/configuration | `validators/`, `config/env.ts`, `config/cors.ts` |
| Database | `db/connection.ts`, `models/` |
| Error/logging | `middlewares/error.middleware.ts`, `utils/logger.ts`, `utils/api-error.ts` |

Admin mutations require a trusted Origin as well as an authenticated session.
Public content queries select published records and project only the requested
locale. Resource listing is paginated with a bounded `limit`, allowlisted
filters/sorts, and escaped search text. The health endpoint is liveness-only,
not a database readiness probe.

## External service flow

- MongoDB Atlas: Backend-only persistence and authentication/session storage.
- Cloudinary: Backend issues signed upload intent, verifies returned asset
  metadata, and prevents deletion while content references an asset.
- Resend: Optional server-side notification after contact persistence.
- MaxMind: Optional local GeoIP database; no external geolocation service is
  required.

Detailed endpoint contracts and request flows are in
[`PROJECT_AUDIT.md`](./PROJECT_AUDIT.md),
[`docs/architecture/api-integration.md`](../architecture/api-integration.md),
and [`docs/architecture/backend-api-v1.md`](../architecture/backend-api-v1.md).

## Architecture findings

- The separation of browser, Next.js BFF, Express API, and database is
  consistent; no browser-side MongoDB access was found.
- No shared workspace package exists; there is no code-sharing dependency
  between the apps beyond the root npm workspace installation.
- There is no checked-in deployment or CI configuration; hosting commands and
  required environment values must be set in provider configuration.
- Process-local rate-limit storage does not aggregate across API replicas.
- No live external service or production integration was exercised.
