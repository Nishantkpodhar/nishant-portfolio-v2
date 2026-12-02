# Portfolio application

The public portfolio is a Next.js App Router application in the npm workspace
`@nishant-portfolio/portfolio`. It supports English, Hindi, German, French, and
Spanish using localized routes such as `/en` and `/hi`.

## Requirements and commands

Use Node.js 20.9 or newer and npm 12 from the repository root:

```sh
npm install
npm run dev
npm run typecheck
npm run lint
npm run test --workspace=@nishant-portfolio/portfolio
npm run build
```

The development server listens on port `3000`.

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

## Contact, localization, and SEO

The existing localized contact form and its separate `POST /api/contact`
integration uses `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`
on the server. Invalid JSON and oversized requests are rejected; configure an
edge/platform rate limit before enabling public email delivery.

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
