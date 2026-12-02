# Nishant Portfolio v2

A fresh Next.js App Router application organized as an npm-workspaces monorepo. The original portfolio project remains separate and unchanged.

## Requirements

- Node.js 20.9 or newer (setup was performed with Node.js 24.21.0)
- npm (setup was performed with npm 12.2.0)

## Workspace

- `apps/portfolio` — Next.js, React, TypeScript, Tailwind CSS, and ESLint portfolio app.
- `apps/backend` — Express, TypeScript, Zod, Pino, Mongoose, authenticated CMS APIs, and signed Cloudinary media management.
- `apps/admin` — separate Next.js CMS dashboard protected by backend authentication and a server-side BFF.

## Development

From the repository root:

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

The development server is available at [http://localhost:3000](http://localhost:3000).

If the separate original portfolio already uses port 3000, run these workspaces
in separate terminals on the available ports:

```sh
CORS_ORIGINS=http://localhost:3001,http://localhost:3101 npm run backend:dev
PORT=3001 BACKEND_API_BASE_URL=http://localhost:4000 npm run dev
PORT=3101 BACKEND_API_BASE_URL=http://localhost:4000 npm run admin:dev
```

This serves the backend at `:4000`, the destination Portfolio at `:3001`, and
Admin at `:3101`; it does not change the original source app. Health/version
remain available without Atlas credentials, but database-backed content and
Admin authentication return unavailable responses until `MONGODB_URI` and
`AUTH_ACCESS_TOKEN_SECRET` are configured in `apps/backend/.env`.

## Backend API

Create `apps/backend/.env` from `.env.example`, then run:

```sh
npm run backend:dev
```

The API defaults to [http://localhost:4000](http://localhost:4000). Health and
version checks are available at `/api/v1/health` and `/api/v1/version`.
CMS admin routes require authenticated HttpOnly cookie sessions. Production
startup requires a MongoDB URI and signing secret. Public content APIs remain
read-only and return published records only.
Backend-specific typecheck, lint, build, and start commands are available as
`backend:typecheck`, `backend:lint`, `backend:build`, and `backend:start`.
Run `npm run backend:test` for API, model, and seed safety tests. The seed defaults to a
no-write dry run; `npm run backend:seed -- --apply` is the explicit write mode.
Run `npm run backend:db:check` for a read-only MongoDB diagnostic; it checks the
selected database, model indexes, Admin collection availability, and active
Admin count without creating collections/indexes or printing the connection string.
Run `npm run backend:admin:status` to report Admin collection availability and
active account count without displaying sensitive fields.
Use `npm run backend:admin:create` to create the one-time initial account:
type the exact word `CREATE` at the confirmation prompt, then enter the email
and display name when asked. Enter and confirm a private password at the
hidden prompts; it must be at least 12 characters and no more than 72 UTF-8
bytes. There is no default password. Use
`npm run backend:admin:disable -- --email admin@example.com` to disable an
account and revoke its sessions.
See [apps/backend/README.md](./apps/backend/README.md) for configuration and
response details, [API v1 documentation](./docs/architecture/backend-api-v1.md), and
[database architecture](./docs/architecture/database-architecture.md) for
MongoDB configuration, models, and seed safeguards.

## Admin Dashboard

The separate Admin Dashboard manages About, Skills, Experience, Projects,
Messages, the public `portfolio-ui` setting, and Cloudinary-backed media. It supports
independent English, Hindi, German, French, and Spanish editing and explicit
draft/publishing actions. Media uploads use backend-signed Cloudinary requests;
image selection is integrated with Project and About editors. User management
and public registration are not included.

For local development, configure `MONGODB_URI`, generate
`AUTH_ACCESS_TOKEN_SECRET` with `openssl rand -base64 48`, set the allowed
origins in `apps/backend/.env`, and set the backend origin in
`apps/admin/.env.local`. Create the first admin with the interactive CLI, then
run:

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
