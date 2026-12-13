# Current Workspace Analysis and Audit

**Audit date:** 2026-12-13

**Scope:** Current repository source, workspace manifests, configuration
templates, existing technical docs, offline tests/builds, and npm dependency
advisory results.

## Executive summary

This repository is a personal-portfolio/CMS monorepo. It is not a school
management, campus, or multi-tenant product.

| Inventory | Result |
|---|---:|
| Applications/workspaces | 3 |
| Frontend applications | 2 (Portfolio and Admin) |
| Backend applications | 1 (Express API) |
| Admin panels | 1 |
| npm workspaces | 3 (plus the root orchestration package) |
| Mongoose models | 11 |
| Backend HTTP method/path combinations | 80 |
| Next.js route-handler files | 5 (3 Portfolio, 2 Admin BFF) |
| Root npm scripts | 22 |
| Offline test functions passing in this audit | 109 |
| Critical dependency findings | 0 currently; the initial findings were remediated |

The three applications build, typecheck, lint, and pass their offline suites.
The initial dependency graph resolved `mongodb@6.20.0` through Mongoose
`8.24.11` and triggered Critical advisories. Mongoose was upgraded to
`9.13.4` / driver `7.9.1`; after compatibility changes, all workspace checks
pass and `npm audit` reports zero vulnerabilities.

No Prisma/PostgreSQL schema, Redis configuration, Docker/Compose files,
deployment manifests, CI workflow, or E2E test runner were found. Live database
and provider operations were not performed.

## Scope and evidence

Reviewed the current source tree, all four READMEs, workspace package scripts
and manifests, environment templates (names and placeholder values only),
route registrations, controllers, service/model definitions, validators,
admin navigation, frontend API clients, and existing architecture/security/
testing documents.

Validation executed on 2026-12-13 after dependency remediation:

- Backend: 55/55 tests, typecheck, lint, and build passed.
- Admin: 38/38 tests, typecheck, lint, and build passed.
- Portfolio: 16/16 tests, typecheck, lint, and build passed.
- `npm audit --workspaces --include-workspace-root` passed with zero
  vulnerabilities; the tree resolves `mongoose@9.13.4` and `mongodb@7.9.1`.

The first Portfolio typecheck found stale generated `.next/types` metadata for
an empty route source file removed before this audit. A successful production
build regenerated the route metadata; the subsequent typecheck and lint passed.
The verified remediation updated the backend manifest and lockfile, Mongoose
query typing/return options, and model tests. No database or environment secret
was accessed.

The local database diagnostic, seed apply, Admin bootstrap, Cloudinary,
Resend, production deployment, and browser E2E were not run. Historical live
database statements in migration documents are not treated as fresh evidence.
At the time of this audit no process was listening on ports 3000, 3001, or
4000; URLs below describe the configured/default local ports.

## Repository and directory inventory

```text
.
├── apps/
│   ├── portfolio/
│   │   ├── public/                 # Static framework SVGs
│   │   ├── src/app/[locale]/       # Localized public route/layout/OG image
│   │   ├── src/app/api/             # Portfolio, contact, analytics handlers
│   │   ├── src/components/          # Analytics, forms, layout, sections, UI
│   │   ├── src/data/                # Seed fixture and source schema
│   │   ├── src/features/            # Portfolio and theme state/features
│   │   ├── src/i18n/                # Locale routing and request configuration
│   │   ├── src/lib/api/             # Backend API composition/validation
│   │   ├── src/messages/            # en, hi, de, fr, es
│   │   └── src/store/               # Redux store, reducers, hooks
│   ├── admin/
│   │   ├── src/app/admin/           # Login, protected dashboard, BFF routes
│   │   ├── src/components/admin/    # CMS screens, editors, dashboard, media
│   │   └── src/lib/                 # Types, API client, forms, BFF/session
│   └── backend/
│       └── src/
│           ├── config/              # Zod environment/CORS/Cloudinary config
│           ├── controllers/         # Public, CMS resource, media controllers
│           ├── db/                  # Mongoose connection lifecycle
│           ├── middlewares/         # Auth, cookies, origin, errors
│           ├── models/              # Eleven Mongoose models and schemas
│           ├── routes/              # API v1 route registration
│           ├── scripts/             # Admin, diagnostics, seed commands
│           ├── services/            # Auth, resources, media, contact, analytics
│           ├── utils/                # API errors and logging
│           └── validators/          # Zod request schemas
├── docs/
│   ├── architecture/               # API, apps, database, migration, assets
│   ├── deployment/                 # Production-readiness review
│   ├── migration/                  # Migration maps and validation history
│   ├── releases/                   # Release checklist
│   ├── security/                   # Security overview
│   └── audit/                      # Current audit reports
├── package.json                    # Root scripts and npm workspaces
├── package-lock.json
├── PROJECT_PROGRESS.md             # Historical phase/progress record
└── README.md
```

`.env.example`, workspace `.gitignore`, workspace `AGENTS.md`, TypeScript,
ESLint, and Next.js config files are present. The only root package is an
orchestrator. There is no shared `packages/` directory. Generated `.next`,
`dist`, `node_modules`, and TypeScript build metadata are not source modules.

## Application inventory

| Application | Directory | Purpose and responsibilities | Stack | Local port |
|---|---|---|---|---:|
| Public Portfolio | `apps/portfolio` | Localized visitor site; reads published content; handles contact/analytics forwarding and SEO | Next.js `16.4.6`, React `19.3.0`, TypeScript, Redux Toolkit/RTK Query, next-intl, Tailwind `4.3.3` | 3000 |
| Admin CMS | `apps/admin` | Authenticated CMS, content/publishing/media/analytics UI, same-origin BFF | Next.js `16.4.6`, React `19.3.0`, TypeScript, Zod, Tailwind | 3001 when `PORT=3001` |
| Backend API | `apps/backend` | Versioned HTTP API, auth, persistence, CMS resource APIs, contact, analytics, media | Express `5.3`, TypeScript, Zod, Pino, Mongoose `9.13.4` / MongoDB driver `7.9.1` | 4000 |

### Public Portfolio

- **Routes:** `/` redirects to `/en`; `/[locale]` supports `en`, `hi`, `de`,
  `fr`, and `es`. `robots.ts`, `sitemap.ts`, and `opengraph-image.tsx` provide
  metadata endpoints/assets.
- **Screens/components:** portfolio composition uses navigation, Hero,
  About, Skills, Experience, Projects, Contact, and Footer components.
- **State:** Redux Toolkit and RTK Query with explicit loading/error/empty/
  content states. No browser-side database access.
- **API:** `GET /api/portfolio?language_id=...` calls five backend public
  resources server-side with `no-store`; malformed/unavailable upstream data
  fails safely without using the seed fixture.
- **Contact:** `POST /api/contact` validates and forwards to backend persistence;
  Resend is optional and best-effort.
- **Analytics:** consent-aware page-view forwarding; DNT and GPC are honored.
- **Authentication:** not applicable to public viewing.
- **Testing:** offline API composition, route, contact, analytics, and SEO tests
  exist. Visual/responsive/browser E2E coverage is not configured.

### Admin panel: screen-by-screen

All dashboard screens require a valid session. The protected server layout
checks the session with the backend before rendering. All provisioned users
have the same Admin permissions; there are no roles or per-module permissions.

| Route | Implementation | Purpose and data/API | Tests and status |
|---|---|---|---|
| `/admin/login` | `apps/admin/src/app/admin/login/page.tsx`, `LoginForm.tsx` | Login/logout/session refresh through same-origin auth BFF to `/api/v1/auth/*`; MongoDB User/AuthSession | Form, API, and BFF tests; implementation verified offline, live login not verified |
| `/admin` | Protected page, `DashboardOverview.tsx`, `DashboardMetricsView.tsx` | Counts from paginated backend resource lists; no fabricated activity feed | Dashboard metrics/navigation tests; live DB values not verified |
| `/admin/analytics` | Analytics page and `VisitorAnalyticsWorkspace.tsx` | Protected `GET /api/v1/admin/analytics/overview`; PageView/VisitorSession aggregates and recent sessions | Query/BFF and view tests; live analytics not verified |
| `/admin/about` | Dynamic `[module]` page, `ResourceWorkspace`, `ContentEditor` | About profile, hero, sections, localized content; `/api/v1/admin/about` | Content validation/editor tests; live CRUD not verified |
| `/admin/skills` | Dynamic `[module]` page, `ResourceWorkspace`, `ContentEditor` | Skills, tags, icons, order, localized content; `/api/v1/admin/skills` | Form/API tests; live CRUD not verified |
| `/admin/experiences` | Dynamic `[module]` page, `ResourceWorkspace`, `ContentEditor` | Role, company, metadata, contributions, order; `/api/v1/admin/experiences` | Form/API tests; live CRUD not verified |
| `/admin/projects` | Dynamic `[module]` page, `ResourceWorkspace`, `ContentEditor` | Project descriptions, tags, links, media selection; `/api/v1/admin/projects` | Editor/media picker tests; live CRUD not verified |
| `/admin/messages` | Dynamic `[module]` page, `ResourceWorkspace` | Search/filter contact inbox, status/date, detail and lifecycle actions; `/api/v1/admin/messages` | Backend message service and form tests; live inbox not verified |
| `/admin/settings` | Dynamic `[module]` page, `ResourceWorkspace` | The BFF and backend allowlist the public `portfolio-ui` setting; `/api/v1/admin/settings` | Schema/proxy tests; live settings not verified |
| `/admin/media` | Dynamic `[module]` page dispatches to `MediaLibrary` | Signed upload, Cloudinary transfer/confirmation, details/search/filter, localized alt text, protected deletion; `/api/v1/admin/media/*` | Media API/view tests use mocks; live Cloudinary not verified |

Category/proficiency fields are absent from the Skill schema and are not
implemented in the UI. User management and registration are absent by design.

### Backend architecture

- **Entry:** `apps/backend/src/server.ts` validates environment, connects to
  MongoDB when configured, starts the server, and handles graceful shutdown.
- **Bootstrap:** `src/app.ts` installs Pino HTTP logging, Helmet, CORS, 1 MiB
  JSON parsing, API v1 routes, and common not-found/error handling.
- **Routes/controllers:** health, version, auth, public content, admin resource,
  media, and analytics.
- **Services:** authentication/session repository, content resource
  definitions/lifecycle, media/Cloudinary verification, contact persistence,
  visitor analytics, and optional offline GeoIP lookup.
- **Validation:** Zod request/environment schemas; Mongoose model validation
  and indexes.
- **External integrations:** MongoDB required for persistence/auth; Cloudinary
  optional for media; MaxMind optional local database; Resend is called by the
  Portfolio server after persistence.
- **Background jobs:** none found.

## API inventory and integration

The backend count below is the number of unique HTTP method/path combinations
after resource names are expanded. Dynamic IDs and query values remain
placeholders. Admin BFF and Portfolio handlers are separate Next.js surfaces,
not extra backend API endpoints.

| Backend API family | Methods and paths | Auth | Request/response/data | Status |
|---|---|---|---|---|
| Health/version (2) | `GET /api/v1/health`, `GET /api/v1/version` | Public | No body; JSON `{success,message,data}`; health is liveness only | Implemented; mounted API test |
| Authentication (4) | `POST /api/v1/auth/login`, `/refresh`, `/logout`; `GET /api/v1/auth/me` | Login/refresh/logout require exact allowed Origin; `/me` requires active session | Zod login payload; session cookies; identity envelope; User/AuthSession | Implemented; auth tests |
| Public resources (5) | `GET /api/v1/public/{about,skills,experiences,projects,settings}` | Public | `language_id` plus pagination; published-only localized fields; About object/null, list envelope otherwise | Implemented; backend and Portfolio contract tests |
| Contact/analytics (2) | `POST /api/v1/public/contact`, `/api/v1/public/analytics/page-view` | Public | Validated body; contact requires UUID `Idempotency-Key`; writes Message/PageView/VisitorSession | Implemented; offline tests |
| Admin CRUD (30) | For each of `about`, `skills`, `experiences`, `projects`, `messages`, `settings`: `GET/POST /api/v1/admin/{resource}`, `GET/PATCH/DELETE /api/v1/admin/{resource}/:id` | Admin session; mutations also exact Origin | Resource Zod schemas; list query allows page/limit/search/sort/status/language filters as supported; success envelope | Implemented; backend tests |
| Publish lifecycle (30) | `POST /api/v1/admin/{about,skills,experiences,projects,settings,media}/:id/{publish,republish,unpublish,archive,draft}` | Admin session and trusted Origin | No public write; lifecycle transition response envelope; updates Mongoose record | Implemented; backend tests |
| Media operations (6) | `GET /api/v1/admin/media`, `POST .../upload-signature`, `POST .../confirm-upload`, `GET/PATCH/DELETE /api/v1/admin/media/:id` | Admin session and trusted Origin | Signed upload intent; confirmation verifies remote metadata; reference-safe delete; Media model/Cloudinary | Implemented; mocked adapter tests; live provider not verified |
| Admin analytics (1) | `GET /api/v1/admin/analytics/overview` | Admin session | Date/filter/pagination query; VisitorSession/PageView aggregation | Implemented; offline service/proxy tests |

Count: 2 + 4 + 5 + 2 + 30 + 30 + 6 + 1 = **80 backend endpoints**.

### Endpoint implementation contracts

The table below gives the controller/service mapping and common wire/data
contracts for each route family. Resource CRUD routes are generated by the
same controller/service and are expanded in the previous inventory table.

| Method and endpoint | Module/controller | Service | Authentication/authorization | Request → response | Database and status |
|---|---|---|---|---|---|
| `GET /api/v1/health` | Health; `routes/health.routes.ts` | None | Public | No body → health envelope with `data.status = "UP"` | No DB; `200` |
| `GET /api/v1/health/ready` | Health; `routes/health.routes.ts` | Mongoose connection readiness | Public | No body → `READY` or safe database-unavailable response | MongoDB connection; `200`, `503` |
| `GET /api/v1/version` | Version; `routes/version.routes.ts` | Validated env | Public | No body → application name, API version, runtime environment | No DB; `200` |
| `POST /api/v1/auth/login` | Auth; `routes/auth.routes.ts` | `services/auth.service.ts`, repository | Trusted Origin; rate limited | Email/password Zod body → safe user identity and HttpOnly cookies | User/AuthSession; `200`, `401`, `429`, `503` |
| `POST /api/v1/auth/refresh` | Auth; `routes/auth.routes.ts` | Auth service/repository | Trusted Origin; refresh cookie; rate limited | Refresh cookie → rotated cookies and safe user identity | User/AuthSession; `200`, `401`, `429`, `503` |
| `POST /api/v1/auth/logout` | Auth; `routes/auth.routes.ts` | Auth service/repository | Trusted Origin; refresh cookie | No JSON credential → `data: null`; clears cookies | AuthSession; `200`, `503` |
| `GET /api/v1/auth/me` | Auth; `routes/auth.routes.ts` | Auth service/repository via middleware | Active access session | Access cookie → safe current user identity | User/AuthSession; `200`, `401`, `503` |
| `GET /api/v1/public/{about,skills,experiences,projects,settings}` | Public; `controllers/public.controller.ts` | Public model adapter and Mongoose query | Public | `language_id`, `page`, `limit` → one localized About object/null or paginated localized list envelope | Published About/Skill/Experience/Project/Setting; `200`, `400`, `404`, `422`, `503` |
| `POST /api/v1/public/contact` | Public; `routes/public.routes.ts` | `services/contact.service.ts`, optional GeoIP lookup | Public; MongoDB-backed 5/observed IP/hour | Validated contact fields + UUID `Idempotency-Key` → persistence envelope with duplicate/received timestamp | Message; `201` new, `200` duplicate, `400`, `429`, `503` |
| `POST /api/v1/public/analytics/page-view` | Public; `routes/public.routes.ts` | `services/visitor-analytics.service.ts`, optional GeoIP lookup | Public; MongoDB-backed 100/public requests per observed IP/minute | Validated event/visitor/session UUIDs, path, title, locale, optional referrer → duplicate flag | PageView/VisitorSession; `201` new, `200` duplicate, `400`, `429`, `503` |
| `GET/POST /api/v1/admin/{about,skills,experiences,projects,messages,settings}` | Admin resource; `controllers/admin-resource.controller.ts` | `services/resource.service.ts` using resource definitions/model adapter | Active Admin session; mutations require exact trusted Origin | GET list query → paginated envelope; POST resource-specific Zod body → created record (publishable records draft) | Corresponding model; GET `200`, POST `201`, common `400/401/403/404/409/503` |
| `GET/PATCH/DELETE /api/v1/admin/{resource}/:id` | Admin resource controller | Resource service | Active Admin session; PATCH/DELETE require trusted Origin | 24-hex ObjectId; PATCH resource-specific body → record/staged edits; DELETE → `data: null` | Corresponding model; common `200/400/401/403/404/409/503` |
| `POST /api/v1/admin/{about,skills,experiences,projects,settings,media}/:id/{publish,republish,unpublish,archive,draft}` | Admin resource or media controller | Resource lifecycle service | Active Admin session and trusted Origin | No lifecycle fields accepted in ordinary bodies; action → updated record | Publishable model; `200`, `400`, `401`, `403`, `404`, `409`, `503` |
| `GET /api/v1/admin/media`, `GET/PATCH/DELETE /api/v1/admin/media/:id` | Media; `controllers/admin-media.controller.ts` | Resource/media service | Active Admin session; mutations require trusted Origin | List query, ID, or localized alt-text body → Media/list envelope or null after delete | Media; common admin statuses; Cloudinary deletion may report provider/partial-operation error |
| `POST /api/v1/admin/media/upload-signature` | Media controller | `services/media.service.ts`, Cloudinary adapter | Active Admin session and trusted Origin | Filename, MIME type, size → short-lived signature and upload intent | No DB write until confirmation; `200`, validation/provider errors |
| `POST /api/v1/admin/media/confirm-upload` | Media controller | Media service and Cloudinary adapter | Active Admin session and trusted Origin | Signed upload intent and five localized alt-text entries → verified Media record | Media; `201`, validation/provider errors |
| `GET /api/v1/admin/analytics/overview` | Analytics; `routes/admin-analytics.routes.ts` | `services/visitor-analytics.service.ts` | Active Admin session | Validated date/filter/pagination query → metrics, grouped series, recent visitors | PageView/VisitorSession; `200`, `400`, `401`, `503` |

All backend success responses use `{ success: true, message, data }`; errors
use a safe failure envelope. The Admin BFF route handlers in
`apps/admin/src/app/admin/api/v1/` validate methods/paths, bound bodies, check
same-origin mutations, forward only the required cookies, and do not access
MongoDB directly. The Portfolio handlers in `apps/portfolio/src/app/api/`
validate and proxy their respective public operations.

The additional route-handler files are:

| Application | Route handler | Methods | Integration |
|---|---|---|---|
| Admin | `/admin/api/v1/auth/[action]` | GET, POST | Allowlisted server-side auth BFF |
| Admin | `/admin/api/v1/admin/[...path]` | GET, POST, PATCH, DELETE | Allowlisted server-side Admin API BFF |
| Portfolio | `/api/portfolio` | GET | Composes five published public backend resources |
| Portfolio | `/api/contact` | POST | Persists via backend, then optional email notification |
| Portfolio | `/api/analytics/page-view` | POST | Validates and forwards consented page-view event |

Frontend-to-backend coverage is present for the intended workflows:

| Workflow | Trace | Evidence/status |
|---|---|---|
| Public content | Browser → RTK Query → `GET /api/portfolio` → five backend public GETs → published MongoDB documents → localized UI | Contract tests/build; live DB rendering not verified |
| Admin login | Login form → same-origin BFF → backend login → User/password check → AuthSession + HttpOnly cookies → protected layout `/me` check | Auth/BFF tests; live session not verified |
| CMS edits/publishing | ResourceWorkspace → Admin API client → Admin BFF allowlist → authenticated backend CRUD/lifecycle service → Mongoose model | Tests cover service/proxy/forms; live end-to-end not verified |
| Media | Admin → signature BFF/backend → browser Cloudinary upload → confirmation backend verification → Media metadata | Mock tests; live Cloudinary not verified |
| Contact | ContactForm → Portfolio route → backend validation/idempotent Message write → optional Resend notification | Offline route/backend tests; live DB/email not verified |
| Analytics | Consent tracker → Portfolio route → backend event validation/rate limit → PageView/VisitorSession → protected Admin overview | Offline service/proxy tests; live DB/UI not verified |

Operational health/version endpoints have no frontend consumer. No duplicate
backend path is apparent from the route registrations. User management APIs
are intentionally absent.

## Database analysis

MongoDB with Mongoose is the only persistence implementation. Server version
and a compatible supported range are not pinned in the repository. Documents
use MongoDB-generated ObjectId `_id` values; there are no relational SQL
foreign-key constraints, Prisma models, RLS policies, or migration files.

| Model | Important fields and types | Relationships / indexes |
|---|---|---|
| About | `slug`; five localized translations with profile, hero, section; publication fields; timestamps | Unique slug; optional `publishedBy` User ref |
| Skill | `slug`, integer `order`, localized title/description/tags/icon; publication fields; timestamps | Unique slug; `(status, order)` |
| Experience | `slug`, integer `order`, localized title/subtitle/description/metadata/tags/contributions | Unique slug; `(status, order)` |
| Project | `slug`, integer `order`, localized title/subtitle/description/image/imageAlt/icon/badge/tags/metadata/actions/links/contributions | Unique slug; `(status, order)` |
| Setting | `key`, localized navigation/sections/contact/footer; publication fields | Unique key; optional `publishedBy` User ref |
| Media | filename, URL, MIME type, byte size, optional dimensions/asset IDs/format/resource type/upload date, localized alt text | URL lookup; sparse unique Cloudinary assetId/publicId; publication fields |
| User | normalized unique email, display name, hidden bcrypt hash, active/disabled, bootstrap flag, login/password dates | Unique email; partial unique index on bootstrap marker |
| AuthSession | User ObjectId, hidden refresh hash, expiry/revocation/last-used dates | `userId` references User; `(userId, revokedAt)` and TTL `expiresAt` |
| Message | name/email/subject/message, locale, inbox status, unique sparse idempotency UUID, coarse location, state timestamps | `(status, createdAt desc)`; unique sparse idempotency key |
| VisitorSession | visitor/session UUIDs, first/last-seen, returning flag, count, path/referrer, coarse location, parsed browser/OS/device | Unique sessionId; visitor/firstSeen, firstSeen, lastSeen TTL, country/firstSeen, device/firstSeen |
| PageView | event/visitor/session UUIDs, path/title/referrer, coarse location, browser/OS/device, locale | Unique eventId; session/date, date TTL, country/date, device/date |
| RateLimitCounter | string bucket ID, hit count, reset date | TTL on resetAt; explicit `rate_limit_counters` collection |

Publication models share `status` (`draft`, `published`, `archived`),
`publishedAt`, `archivedAt`, optional `publishedBy`, and `pendingChanges`.
Translation arrays require exactly one record for each of `en`, `hi`, `de`,
`fr`, and `es`. Embedded translation/action/metadata schemas disable their
own `_id` fields.

`AuthSession.userId` is an ObjectId reference to User; publishable records may
reference User through `publishedBy`. PageView and VisitorSession connect
logically through UUID fields, not MongoDB refs. Message is independent.
No explicit multi-document transaction or tenant-isolation mechanism was
found.

The seed derives 19 draft content records from
`apps/portfolio/src/data/portfolio.mock.json` (1 About, 7 Skills, 5
Experiences, 5 Projects, 1 Setting). `--dry-run` is the default and read-only;
`--apply --confirm-database <name>` is the explicit insert-only write path;
missing TTL indexes additionally require `--allow-ttl-indexes`. There is no
reset command. The read-only DB diagnostic checks all 12 models/indexes, but
was not run in this audit.

## Environment and local setup

Node.js `20.9+` and npm `12` are documented prerequisites. This audit used
Node.js `24.21.0` and npm `12.2.0`. No MongoDB server version is pinned.
There is no PostgreSQL, Redis, or Docker dependency.

Environment values are listed in the root README and app `.env.example` files.
Key rules:

- Backend `.env` owns `MONGODB_URI`, auth signing secret, CORS origins, and
  optional Cloudinary/GeoIP configuration.
- Admin `.env.local` may set server-only `BACKEND_API_BASE_URL`; default is
  `http://localhost:4000`.
- Portfolio `.env.local` may set server-only backend URL, public site/contact
  values, and optional Resend credentials. Email variables must all be valid
  to send notifications; contact persistence does not require Resend.
- Production requires MongoDB, a signing secret of at least 32 bytes, exact
  HTTPS CORS origins, and HTTPS backend URLs for the Next.js server apps.
- No environment secret was copied into this report.

Setup commands verified against manifests:

```sh
npm install
# Configure apps/backend/.env privately before database-backed features.
npm run backend:dev
npm run dev
PORT=3001 npm run admin:dev
```

Start the backend first, then Portfolio and Admin in separate terminals.
Portfolio defaults to port 3000, backend to 4000, and Admin should be assigned
3001. There is no root command to run all three or stop all three. Stop each
process with Ctrl+C.

Production commands after each workspace build:

```sh
npm run backend:build && npm run backend:start
npm run build && npm run start
npm run admin:build && PORT=3001 npm run admin:start
```

Safe DB checks:

```sh
npm run backend:db:check
npm run backend:seed -- --dry-run
```

These commands connect to the configured MongoDB database. Use only with an
authorized target; never run seed `--apply` or a destructive reset without
review and explicit approval.

## Implementation status and gaps

| Feature | Frontend | Backend | Database | Tests/evidence | Status |
|---|---|---|---|---|---|
| Localized public portfolio | Implemented | Published content API | About/Skill/Experience/Project/Setting | API composition/SEO tests and build pass | IMPLEMENTED AND VERIFIED (offline contracts); live DB not verified |
| Admin dashboard and CMS CRUD | Implemented | Authenticated CRUD/lifecycle APIs | Content models | 38 Admin and 55 backend tests pass | IMPLEMENTED AND VERIFIED (offline); authenticated live UI not verified |
| Admin authentication | Login/protected BFF | Cookie session/refresh/auth checks | User/AuthSession | Auth and BFF tests pass | IMPLEMENTED AND VERIFIED (offline); live session not verified |
| Media | Upload/list/edit/pick/delete UI | Signed intent, verification, safe deletion | Media | Mock adapter/UI tests pass | IMPLEMENTED BUT NOT VERIFIED against Cloudinary |
| Contact | Form and same-origin route | Validation, rate limit, idempotent persistence | Message | Portfolio/backend tests pass | IMPLEMENTED AND VERIFIED (offline); DB/email not live-tested |
| Visitor analytics | Opt-in tracker/admin reports | Event and overview APIs | PageView/VisitorSession | Offline route/service/proxy tests pass | IMPLEMENTED AND VERIFIED (offline); live reporting not verified |
| Multi-tenant/school/campus/student workflows | Absent | Absent | Absent | No source/schema/routes | NOT APPLICABLE to current product; not approved scope |
| AI chatbot | Absent | Absent | Absent | No source/dependency | NOT IMPLEMENTED |
| Docker/CI/CD | No config | No config | N/A | No files found | NOT IMPLEMENTED |
| Production MongoDB compatibility | N/A | Mongoose 9 with patched MongoDB driver | MongoDB | `npm audit` zero vulnerabilities; checks pass | REMEDIATED; live Atlas compatibility still unverified |
| Browser E2E / responsive workflow suite | UI exists | APIs exist | Needs isolated data | No E2E runner/scripts | NOT IMPLEMENTED / BLOCKED on approval and environment |

### Gaps and priority

- **P0 — Critical (resolved):** upgraded Mongoose to `9.13.4` and the driver
  to `7.9.1`; updated Mongoose 9 query typing and result-return options; all
  workspace tests, typechecks, linters, builds, and dependency audit pass.
- **P1 — High (implementation complete):** MongoDB-backed limits and explicit
  proxy-hop configuration are implemented. The live Render proxy count and
  client IP seen through the Portfolio BFF still require verification.
- **P2 — Medium:** establish an isolated MongoDB integration environment,
  browser E2E coverage, and live verification of analytics TTL/readiness.
- **P3 — Low:** add CI/CD and deployment manifests after release blockers and
  operational prerequisites are approved.

Generic school/campus/admission/attendance/fee requirements from broad audit
checklists are not missing portfolio features; they do not belong to this
product without an explicit product decision.

## Documentation conflicts found

The following legacy statements were corrected in existing docs:

1. Contact Message persistence, Message status values, and the number of
   registered models were outdated in database/API documentation.
2. The integration/security docs now document the MongoDB-backed contact and
   public API rate limits, with the Portfolio BFF source-IP caveat.
3. Historical database verification statements are now identified as
   historical and not revalidated by this audit.

The source-specific migration audit and release documents are historical
records; they were not rewritten as current implementation evidence.

## Security audit

See the current [security overview](../security/security-overview.md) for
findings, advisories, and release actions. In summary:

- **Resolved P0:** the prior `mongodb@6.20.0` / Mongoose `8.24.11` dependency
  was affected by three reviewed GHSA advisories. The current lockfile resolves
  MongoDB `7.9.1` through Mongoose `9.13.4`; npm audit is clean.
- **Resolved P1:** MongoDB atomic counters now apply the documented public,
  contact, login, refresh, and Admin quotas; proxy and BFF client-IP behavior
  still need live deployment verification.
- **Resolved P2:** `/api/v1/health/ready` checks MongoDB, and PageView and
  VisitorSession have 90-day TTL indexes. TTL indexes and timing are not
  verified against a live Atlas deployment.
- The review was source/offline-test/dependency-advisory based, not a
  penetration test or live service verification.

## Test and validation report

| Check | Backend | Admin | Portfolio |
|---|---:|---:|---:|
| Tests (follow-up) | 67 passed | 38 passed | 18 passed |
| Typecheck | PASS | PASS | PASS |
| Lint | PASS | PASS | PASS |
| Production build | PASS | PASS | PASS |

The follow-up suites total 123 passing tests, 0 failed. The initial Phase 1
audit recorded 109 tests before the additional rate-limit/readiness coverage.
No test threshold is configured. The post-remediation npm audit passes with
zero vulnerabilities.
No live database/provider, browser E2E, production deployment, reset, or seed
write was run. Full command and result details are in
[`docs/TEST_EXECUTION_REPORT.md`](../TEST_EXECUTION_REPORT.md).

## Next recommended phase

Verify proxy-hop/client-IP behavior and TTL index creation in an isolated
MongoDB deployment, then approve E2E/provider validation. Keep all database
writes and production changes separately gated.
