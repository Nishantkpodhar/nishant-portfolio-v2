# Nishant Portfolio v2

## 1. Project Overview

A localized personal-portfolio platform in an npm-workspaces monorepo. It has
a public Next.js portfolio, a separate authenticated CMS dashboard, and an
Express API backed by MongoDB/Mongoose. The project is a portfolio/CMS, not a
school, campus, or multi-tenant management system.

The current inventory and evidence-based status are in
[the workspace audit](./docs/audit/PROJECT_AUDIT.md). Historical migration
notes remain in [PROJECT_PROGRESS.md](./PROJECT_PROGRESS.md).

## 2. Product Objectives

- Present portfolio content in English, Hindi, German, French, and Spanish.
- Manage localized portfolio content through a protected CMS.
- Publish content explicitly and expose only published, allowlisted fields.
- Persist contact submissions and optionally send email notifications.
- Provide consent-based, privacy-minimized visitor analytics.

## 3. Features

- Localized portfolio sections: hero, about, skills, experience, projects,
  contact, navigation, and footer.
- CMS CRUD, search/filter/pagination, staged edits, and explicit publishing.
- Admin sign-in backed by persisted MongoDB sessions and HttpOnly cookies.
- Signed Cloudinary media uploads and reference-safe deletion.
- Contact persistence with idempotency; optional best-effort Resend email.
- Consent-based page-view tracking, SEO metadata, sitemap, robots, and
  Open Graph image generation.

## 4. Applications and Portals

| Workspace | Role | Default development URL |
|---|---|---|
| `apps/portfolio` | Public localized portfolio and same-origin API handlers | `http://localhost:3000` |
| `apps/admin` | Authenticated CMS dashboard and server-side BFF | `http://localhost:3001` when started with `PORT=3001` |
| `apps/backend` | Express API and MongoDB data access | `http://localhost:4000` |

These are three npm workspaces: two frontend applications and one backend
application. The root package is an orchestration manifest, not another app.

## 5. User Roles and Permissions

- **Visitor:** reads published portfolio content; may submit a contact message
  and opt in to analytics.
- **Administrator:** a provisioned account can access the CMS and all current
  Admin resources.

There are no role tiers, public registration, tenant/campus scopes, or
dashboard user-management endpoints. All provisioned Admin accounts have the
same permissions.

## 6. Technology Stack

| Area | Technologies |
|---|---|
| Portfolio and Admin | Next.js `16.4.6`, React `19.3.0`, TypeScript, Tailwind CSS `4.3.3` |
| Portfolio state/i18n | Redux Toolkit/RTK Query, React Redux, Axios, next-intl |
| Backend | Express `5.3`, TypeScript, Zod, Pino, Helmet, MongoDB-backed rate limits |
| Persistence | MongoDB via Mongoose `9.13.4`; lock resolves `mongodb` driver `7.9.1` |
| Media/email/location | Cloudinary SDK, optional Resend, optional local MaxMind database |
| Testing | Node.js built-in test runner via `tsx`; no E2E runner configured |

See the [dependency inventory](./docs/architecture/dependency-inventory.md)
for details. A current dependency-audit blocker is documented in
[Authentication and Security](#14-authentication-and-security).

## 7. System Architecture

```mermaid
flowchart LR
  Visitor --> Portfolio[Next.js Portfolio]
  Portfolio -->|no-store public reads/contact/analytics| API[Express API]
  Admin[Admin Browser] --> AdminApp[Next.js Admin + same-origin BFF]
  AdminApp -->|cookie-authenticated requests| API
  API --> Mongo[(MongoDB)]
  Admin -->|upload with backend-issued signature| Cloudinary[(Cloudinary)]
  API -->|sign/verify/delete| Cloudinary
  Portfolio -->|optional notification| Resend[Resend]
  API -. optional local lookup .-> GeoIP[MaxMind database]
```

The browser never connects directly to MongoDB. Admin writes go through the
Admin BFF; public Portfolio reads are composed server-side from backend
published-only APIs. See [API integration architecture](./docs/architecture/api-integration.md).

## 8. Repository Structure

```text
.
├── apps/
│   ├── portfolio/       # Public localized Next.js app and same-origin handlers
│   ├── admin/           # Protected CMS UI and server-side BFF
│   └── backend/         # Express API, Mongoose models, services and scripts
├── docs/
│   ├── architecture/   # API, app, database, migration and dependency docs
│   ├── deployment/     # Production-readiness review (not deployment config)
│   ├── migration/      # Migration records and source mappings
│   ├── releases/       # Release checklist
│   ├── security/       # Security overview and findings
│   └── audit/          # Current workspace analysis
├── package.json         # Root npm scripts/workspaces
├── package-lock.json
├── README.md
└── PROJECT_PROGRESS.md  # Historical phase/progress record
```

There is no shared `packages/` workspace. No Prisma schema, SQL migration
directory, Redis configuration, Dockerfile/Compose file, or GitHub Actions
workflow was found.

## 9. Frontend Applications

### Public Portfolio

- **Entry/routing:** App Router at `apps/portfolio/src/app/[locale]`; `/`
  redirects to `/en`; five locales are configured.
- **UI:** localized layouts and portfolio composition using Navbar, Hero,
  About, Skills, Experience, Projects, Contact, and Footer components.
- **State:** Redux Toolkit and RTK Query; loading, error, empty, and content
  view states are explicit.
- **Data:** `GET /api/portfolio?language_id=...` calls the Express public APIs
  server-side, validates/composes results, and does not fall back to the
  retained seed fixture.
- **Other handlers:** contact submission and analytics forwarding.
- **SEO:** locale metadata, canonical/alternate links, sitemap, robots, and
  generated Open Graph image.
- **Authentication:** none for public reads.

See [apps/portfolio/README.md](./apps/portfolio/README.md).

## 10. Admin Panel

The separate Next.js Admin app uses a protected server-rendered layout and a
same-origin BFF. Screens include Overview, Website visitors, About, Skills,
Experience, Projects, Messages, Settings, Media library, and Login. Editors
support all five locales and explicit draft/publish actions. The dashboard
does not provide user/role management.

Unauthenticated users are redirected to `/admin/login`. Admin API requests
forward through the BFF and are checked by the backend on every request.
See [apps/admin/README.md](./apps/admin/README.md) and
[Admin architecture](./docs/architecture/admin-dashboard.md).

## 11. Backend Architecture

`apps/backend/src/server.ts` loads validated configuration, optionally connects
to MongoDB, then starts the HTTP server. `src/app.ts` installs request logging,
Helmet, CORS, JSON body limits, API routes, and safe not-found/error handling.

The backend contains auth, public content, contact, analytics, CMS resource,
publishing, and media services. Zod schemas validate requests; Mongoose models
define persistence. Health/version routes can run without MongoDB, while
database-backed routes return unavailable responses if persistence is not
configured. See [apps/backend/README.md](./apps/backend/README.md).

## 12. API Documentation

The API base path is `/api/v1`. Success/error envelopes and detailed
request/response contracts are in
[Backend API v1](./docs/architecture/backend-api-v1.md).

| Surface | Routes |
|---|---|
| Health/version | `GET /api/v1/health`, `GET /api/v1/version` |
| Auth | `POST /api/v1/auth/login`, `/refresh`, `/logout`; `GET /api/v1/auth/me` |
| Public content | `GET /api/v1/public/{about,skills,experiences,projects,settings}` |
| Contact/analytics | `POST /api/v1/public/contact`, `/api/v1/public/analytics/page-view` |
| Admin | CRUD for About, Skills, Experiences, Projects, Messages, Settings; publishing for publishable content; Media upload/manage; visitor analytics overview |

The current source expands to 80 backend method/path combinations. The
Portfolio and Admin each also expose same-origin Next.js route handlers/BFFs;
the complete matrix is in the [workspace audit](./docs/audit/PROJECT_AUDIT.md).

## 13. Database Architecture

MongoDB/Mongoose is the only database implementation. Twelve models are
registered: About, Skill, Experience, Project, Setting, User, AuthSession,
Message, Media, VisitorSession, PageView, and RateLimitCounter. Localized
content has exactly one translation for each supported `language_id`;
publishable records use draft/published/archived states and optional staged
changes.

`User` is referenced by `AuthSession.userId` and optional publication
metadata. Analytics events and sessions relate by UUID fields. There is no
Prisma, PostgreSQL, RLS, or destructive reset script. See the
[database architecture](./docs/architecture/database-architecture.md) and
[database operations guides](./docs/database/README.md).

## 14. Authentication and Security

Admin sessions use bcrypt-hashed passwords, short-lived HS256 access tokens,
opaque rotating refresh tokens, and host-only HttpOnly SameSite=Lax cookies
(Secure in production). There is no public registration or default password.
Mutations require exact allowed origins; production requires HTTPS origins and
server-only secrets.

The MongoDB driver findings reported during this audit were remediated by
upgrading Mongoose to `9.13.4` and resolving MongoDB driver `7.9.1`.
`npm audit --workspaces --include-workspace-root` now reports zero
vulnerabilities, and backend tests, typecheck, lint, and build pass. Mongoose 9
requires Node.js `20.19.0` or newer. See the
[security overview](./docs/security/security-overview.md).

Follow-up hardening added atomic MongoDB rate limits, an explicit trusted-proxy
hop setting, 90-day analytics retention, and database readiness. The Portfolio
BFF may still cause visitors to share a backend-observed IP bucket until its
verified proxy chain is configured. This is not a penetration test.

## 15. Environment Configuration

Environment files are app-local and ignored by Git. Examples below are safe
placeholders, not working credentials. Never commit populated `.env` files.

| Variable | Application | Required | Purpose / safe example |
|---|---|---:|---|
| `NODE_ENV` | Backend/Next apps | No | Runtime mode; backend defaults to `development`. |
| `PORT` | Backend/Next apps | No | Listener override; backend defaults to `4000`, Next defaults to `3000`. |
| `APP_NAME` | Backend | No | Version response label; default `nishant-portfolio-backend`. |
| `CORS_ORIGINS` | Backend | No locally | Exact browser mutation origins; local default is ports 3000 and 3001. Production must use HTTPS. |
| `MONGODB_URI` | Backend | For DB features; mandatory in production | Private `mongodb://` or `mongodb+srv://` URI; keep secret. |
| `MONGODB_DB_NAME` | Backend | No | Optional database override, e.g. `nishant_portfolio`. |
| `AUTH_ACCESS_TOKEN_SECRET` | Backend | For Admin auth; mandatory in production | Random secret of at least 32 bytes; generate privately with `openssl rand -base64 48`. |
| `AUTH_ACCESS_TOKEN_TTL_SECONDS` | Backend | No | Access-token lifetime; default `900`. |
| `AUTH_REFRESH_TOKEN_TTL_DAYS` | Backend | No | Refresh-session lifetime; default `7`. |
| `AUTH_ACCESS_COOKIE_PATH` | Backend | No | Cookie scope; default `/admin`. |
| `AUTH_REFRESH_COOKIE_PATH` | Backend | No | Refresh cookie scope; default `/admin/api/v1/auth`. |
| `CLOUDINARY_CLOUD_NAME` | Backend | For media operations | Cloudinary account name. |
| `CLOUDINARY_API_KEY` | Backend | For media operations | Server-side Cloudinary key. |
| `CLOUDINARY_API_SECRET` | Backend | For media operations | Secret; backend only. |
| `CLOUDINARY_FOLDER` | Backend | No | Allowed asset folder; default `portfolio-media`. |
| `GEOIP_DATABASE_PATH` | Backend | No | Optional local MaxMind City database path. |
| `BACKEND_API_BASE_URL` | Admin | No locally | Server-only API origin; default `http://localhost:4000`; HTTPS required in production. |
| `BACKEND_API_BASE_URL` | Portfolio | No locally | Server-only API origin; default `http://localhost:4000`; HTTPS required in production. |
| `RESEND_API_KEY` | Portfolio | No | Optional Resend notification credential; never expose publicly. |
| `CONTACT_TO_EMAIL` | Portfolio | No | Optional notification recipient. |
| `CONTACT_FROM_EMAIL` | Portfolio | No | Optional verified sender. Configure all three Resend values to enable notifications. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Portfolio | No | Public contact address shown by the UI. |
| `NEXT_PUBLIC_SITE_URL` | Portfolio | Recommended for production | Public HTTPS canonical site origin. |

No Redis environment variable is used. Exact parsing/defaults are implemented
in the workspace config and `.env.example` files.

## 16. Prerequisites

- Node.js `20.19` or newer and npm `12` (the audit environment used Node
  `24.21.0` / npm `12.2.0`).
- A MongoDB/Atlas deployment for CMS persistence and Admin auth. The server
  version is not pinned in this repository; verify it against the approved
  Mongoose/driver versions.
- Optional Cloudinary account for Media operations.
- Optional Resend account and verified sender for email notifications.
- Optional local MaxMind City database for location enrichment.

PostgreSQL and Redis are not prerequisites.

## 17. Installation Guide

From the repository root:

```sh
npm install
```

Create `apps/backend/.env` from `apps/backend/.env.example`; set the private
MongoDB URI, generate an auth secret, and keep `CORS_ORIGINS` aligned with the
Admin and Portfolio origins. `apps/admin/.env.local` and
`apps/portfolio/.env.local` are only needed to override the default backend
origin or configure the Portfolio's optional public/email settings. Do not
copy real secrets into documentation or source control.

## 18. Database Setup

Use an authorized MongoDB database and set `MONGODB_URI`. The application uses
Mongoose models/indexes; there are no Prisma generation or SQL migration
commands.

```sh
npm run backend:db:check
npm run backend:db:indexes
npm run backend:seed -- --dry-run
```

The diagnostic and default index plan are read-only and do not create
collections/indexes. Production connections disable automatic collection and
index creation. Use the [validation guide](./docs/database/validation.md)
before any explicit apply. Index and seed apply require an exact
`--confirm-database` value matching `MONGODB_DB_NAME`; missing TTL indexes
also require `--allow-ttl-indexes`. Seeded content is draft-only and must be
explicitly published. No database reset command is provided; do not reset or
delete data without explicit approval. Atlas and live database setup have not
been verified by this repository documentation.

## 19. Redis Setup

Not applicable: no Redis client, configuration, cache, or queue was found.

## 20. Docker Setup

Not currently available: no Dockerfile or Compose configuration is present.
Run the applications with npm workspace scripts.

## 21. Running Backend

In its own terminal, after configuring `apps/backend/.env`:

```sh
npm run backend:dev
```

It listens on port `4000` by default. Without MongoDB, liveness/version remain
available, but CMS persistence, public content, and authentication are
unavailable.

To provision the first Admin, run `npm run backend:admin:create` in an
interactive terminal with the required database/auth configuration. It
requires explicit `CREATE` confirmation and hidden password entry; there is no
default account. Use `npm run backend:admin:status` for a safe status report.
For local development only, `npm run backend:admin:password-reset` resets the
existing bootstrap Admin password after database/account confirmation and
revokes its active sessions. It requires `NODE_ENV=development` and an
explicit `MONGODB_DB_NAME`; verify the URI targets the intended local database.

## 22. Running Public Portfolio

In another terminal:

```sh
npm run dev
```

The Next.js app uses port `3000` by default. Open
[http://localhost:3000/en](http://localhost:3000/en). Published backend
About/Settings records are required for populated content; no mock fallback is
used at runtime.

## 23. Running Admin Panel

In another terminal:

```sh
PORT=3001 npm run admin:dev
```

The Admin app uses a same-origin server BFF and verifies the backend session
server-side before rendering protected routes. Access and refresh tokens are
HttpOnly cookies; browser JavaScript never receives or stores them. The
backend authenticates every admin API request in development and production.
The Messages workspace supports search, status/date filters, read/replied/
archive actions, and a detail view. `/admin/analytics` shows aggregated visitor
reporting only after opt-in; Do Not Track and Global Privacy Control disable
tracking. Raw IP addresses are not persisted, and analytics data uses manual
retention (no automatic TTL deletion).
Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` only in the backend environment for media operations.
The secret never reaches the browser; media upload and deletion remain
unavailable until Cloudinary and MongoDB are configured.
See
[Admin Dashboard setup](./apps/admin/README.md) and
[Admin architecture](./docs/architecture/admin-dashboard.md) and
[media architecture](./docs/architecture/media-architecture.md).

## Portfolio public API integration

The portfolio server proxies and composes only the backend's published public
About, Skills, Experiences, Projects, and `portfolio-ui` Settings endpoints.
Configure `BACKEND_API_BASE_URL` in `apps/portfolio/.env.local` (defaults to
`http://localhost:4000`). The server-to-server fetches and responses are
uncached; the browser never calls admin APIs or accesses MongoDB. No mock
fallback is used. Because seed records are drafts, publish the required About
and Settings records before expecting portfolio content.
See [portfolio integration documentation](./docs/architecture/api-integration.md)
and the [portfolio README](./apps/portfolio/README.md).

## Migration status

The portfolio application and backend remain separate workspaces. See [PROJECT_PROGRESS.md](./PROJECT_PROGRESS.md)
for completed work and the current phase status.

## Localized CMS data

The Backend, Admin, and Portfolio APIs use `language_id` to select a
translation. CMS records store localized fields in `translations` arrays, with
one entry for each of `en`, `hi`, `de`, `fr`, and `es`. The existing
`portfolio.mock.json` remains an input fixture in its original locale-keyed
layout; the seed builder validates it and transforms it into the database
contract. The configured local database target is `nishant_portfolio`. Seed
dry-run is read-only and reports conflicts before any writes; `--apply` is a
separate explicit action and must not be used until its dry-run report is
reviewed. See the [language-ID migration record](./docs/migration/language-id-data-migration.md)
and [database architecture](./docs/architecture/database-architecture.md).

The contact form posts through the Portfolio server to the backend's
idempotent contact endpoint, which persists a Message before returning
success. Resend is optional best-effort notification, not the persistence
layer. The privacy notice gates page-view events to consent; declining removes
the first-party visitor/session IDs. See the [API contract](./docs/architecture/backend-api-v1.md)
and [security overview](./docs/security/security-overview.md).

## Production readiness

Phase 8 validation and deployment review are recorded in the
[production readiness guide](./docs/deployment/production-readiness.md),
[security overview](./docs/security/security-overview.md), and
[release checklist](./docs/releases/phase-8-release-checklist.md). No deployment
was performed. Live MongoDB, Cloudinary, and email-provider checks remain
blocked until credentials and isolated test services are configured.
