# Portfolio application

The public portfolio is a Next.js App Router application in the npm workspace
`@nishant-portfolio/portfolio`. It supports English, Hindi, German, French, and
Spanish using localized routes such as `/en` and `/hi`.

## Requirements and commands

Use Node.js 20.19 or newer and npm 12 from the repository root. The backend
workspace's Mongoose version sets the monorepo's minimum Node.js version:

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm run test --workspace=@nishant-portfolio/portfolio
npm run build
```

The development server listens on port `3000`.

The localized routes (`/en`, `/hi`, `/de`, `/fr`, `/es`) belong to the
Portfolio app. The root route `/` redirects to `/en`. The Admin app serves
`/admin` and `/admin/login`; requesting `/en` from its server correctly returns
404.

To run this Portfolio alongside the Admin app, use explicit ports so the
second Next.js server does not silently select another available port:

```sh
# Start the backend with these exact browser origins allowed.
CORS_ORIGINS=http://localhost:3000,http://localhost:3001 npm run backend:dev

# In separate terminals:
npm run dev
PORT=3001 npm run admin:dev
```

Open the Portfolio at `http://localhost:3000/en` and Admin at
`http://localhost:3001/admin`. If another project already occupies port 3000,
use the alternate three-app ports documented in the root README instead.

## Backend public content

The UI continues to use Redux Toolkit and RTK Query. Its single
`GET /api/portfolio?language_id=<language>` request is handled by a same-origin Next.js
route, which fetches the published public resources from the Express backend:

- `GET /api/v1/public/about?language_id=<language>`
- `GET /api/v1/public/skills?language_id=<language>`
- `GET /api/v1/public/experiences?language_id=<language>`
- `GET /api/v1/public/projects?language_id=<language>`
- `GET /api/v1/public/settings?language_id=<language>` (only the `portfolio-ui` setting)

Set the server-only backend URL in `apps/portfolio/.env.local`:

```dotenv
BACKEND_API_BASE_URL=http://localhost:4000
```

The backend defaults to port `4000`; see [`apps/backend/README.md`](../backend/README.md)
for its database configuration. Public content must be explicitly published.
The seed command creates drafts, so an empty portfolio is expected until the
required About and `portfolio-ui` Settings records are published.

The same-origin route validates the backend response, requests data without
caching, and returns a safe error if the backend is unavailable or malformed.
The browser never calls admin APIs or connects to MongoDB. RTK Query drops
unused data immediately and refetches when mounted; no stale response or mock
fallback is used after an unpublish or backend failure.

All five supported `language_id` values are sent to the backend. Stored CMS
records use `translations` arrays with one entry per `language_id`. The UI
does not silently substitute English when a requested translation is missing:
invalid/incomplete backend content is treated as unavailable. Missing About or `portfolio-ui` Settings
shows a localized empty state; configured sections with no published items use
their localized empty message.

The source `portfolio.mock.json` remains only as the explicit seed input and
migration reference. It is not imported by the public portfolio runtime.

## Contact, analytics, localization, and SEO

The localized contact form posts to same-origin `POST /api/contact`, which
validates and forwards an idempotency-keyed submission to backend Message
persistence. Success is returned only after the backend confirms persistence.
Resend (`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`) is optional
and sends a best-effort notification after the database write. Invalid JSON
and oversized requests are rejected. The backend applies a MongoDB-backed
limit of five contact submissions per hour per backend-observed IP and returns
the upstream `Retry-After` header when limited. Since the Portfolio BFF
forwards server-to-server, visitors may share its egress-IP bucket until the
trusted client-IP proxy chain is verified. Do not forward arbitrary
client-supplied `X-Forwarded-For`.

The privacy notice asks visitors to opt in before page-view events are sent.
Do Not Track and Global Privacy Control are respected; visitors can change
consent later, and declining removes locally stored analytics IDs. Events
contain a localized path, title, first-party random IDs, locale, referrer, and
browser user-agent only for coarse parsing. The backend does not persist raw
IP addresses or full user-agent strings. PageView records expire after 90
days; visitor sessions expire 90 days after last activity. Optional location
enrichment uses a local
MaxMind City database; no external GeoIP service is called.

Localized metadata, canonical URLs, language alternates, Open Graph/Twitter
metadata, sitemap, robots, localized routes, and HTML `lang` use all five
supported locales. Set `NEXT_PUBLIC_SITE_URL` to the production HTTPS origin;
the build default is a placeholder for local/offline use. Production
server-to-server requests require an HTTPS backend URL. Portfolio content
requests use `Cache-Control: no-store`; this avoids serving unpublished
records from a server or RTK Query cache.

See [`docs/architecture/api-integration.md`](../../docs/architecture/api-integration.md)
for response contracts, error behavior, cache policy, and live-integration
limitations.
