# Phase 1E — Environment and Deployment Readiness

## Environment inventory

Values are intentionally omitted. Optional values are represented by defaults
or are needed only when their feature is enabled.

| Variable | Application | Required | Scope | Purpose |
|---|---|---|---|---|
| `NODE_ENV` | Backend; framework runtime | Backend optional in development, set to `production` on deploy | Server | Environment mode and secure-cookie/production validation. |
| `PORT` | Backend | Optional; default `4000` | Server | HTTP listener port; set to provider-assigned port. |
| `APP_NAME` | Backend | Optional; default set in config | Server | Version endpoint identification. |
| `CORS_ORIGINS` | Backend | Optional in development; exact HTTPS origins in production | Server | Browser origin allowlist and mutation-origin checks. |
| `MONGODB_URI` | Backend | Required in production | Secret/server | MongoDB Atlas connection URI. |
| `MONGODB_DB_NAME` | Backend | Optional | Server | Explicit database name override. |
| `AUTH_ACCESS_TOKEN_SECRET` | Backend | Required in production; at least 32 characters | Secret/server | Signs access tokens. |
| `AUTH_ACCESS_TOKEN_TTL_SECONDS` | Backend | Optional; default `900` | Server | Access token lifetime. |
| `AUTH_REFRESH_TOKEN_TTL_DAYS` | Backend | Optional; default `7` | Server | Refresh session lifetime. |
| `AUTH_ACCESS_COOKIE_PATH` | Backend | Optional; default `/admin` | Server | Access cookie path. |
| `AUTH_REFRESH_COOKIE_PATH` | Backend | Optional; default `/admin/api/v1/auth` | Server | Refresh cookie path. |
| `CLOUDINARY_CLOUD_NAME` | Backend | Optional unless media enabled | Server | Cloudinary account identifier. |
| `CLOUDINARY_API_KEY` | Backend | Optional unless media enabled | Secret/server | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Backend | Optional unless media enabled | Secret/server | Signs/verifies Cloudinary operations; never public. |
| `CLOUDINARY_FOLDER` | Backend | Optional; default `portfolio-media` | Server | Upload folder. |
| `GEOIP_DATABASE_PATH` | Backend | Optional | Server | Path to local MaxMind database. |
| `BACKEND_API_BASE_URL` | Portfolio and Admin | Set to backend HTTPS origin in production | Server-only | Server-to-server API/BFF target. |
| `RESEND_API_KEY` | Portfolio | Optional; required for email notifications | Secret/server | Resend API authentication. |
| `CONTACT_TO_EMAIL` | Portfolio | Optional; required with Resend | Server-only | Message notification recipient. |
| `CONTACT_FROM_EMAIL` | Portfolio | Optional; required with Resend | Server-only | Verified sender identity. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Portfolio | Optional | Public/browser | Contact address rendered in UI. |
| `NEXT_PUBLIC_SITE_URL` | Portfolio | Set to actual HTTPS site origin in production | Public/build-time | Canonical metadata, sitemap, robots, and alternate URLs. |

`apps/backend/src/config/env.ts` validates backend settings and enforces a
production signing secret, database URI, and HTTPS CORS origins.
`apps/portfolio/.env.example` and app code document its values; Admin and
Portfolio use URL helpers that reject insecure production backend URLs.
Resend notification is optional and does not determine contact persistence
success. Cloudinary configuration is needed only for media workflows.

## Hosting compatibility

- **Vercel:** both Next.js apps build independently from the monorepo; deploy
  each with its workspace root/build command and configure only the environment
  variables needed by that application. Keep `BACKEND_API_BASE_URL` server-only
  and public `NEXT_PUBLIC_*` values free of secrets.
- **Render or equivalent:** Backend uses Node HTTP server, provider `PORT`,
  JSON API routes, and graceful SIGTERM/SIGINT shutdown. Health is liveness,
  not readiness. Use Node.js `20.19+` because Mongoose 9 requires it.
- **MongoDB Atlas:** provision least-privilege app credentials, network
  restrictions, storage monitoring, backups, and restore validation. Live
  Atlas compatibility was not tested.
- **Cloudinary / Resend:** keys belong in the respective server secret stores.
  No live upload, delete, or email operation was performed.
- **Domain/HTTPS:** no production domain or provider has been chosen. Configure
  exact origins and actual site URL after domains are available; nothing was
  purchased or deployed.

There are no checked-in deployment manifests, CI workflows, or provider
configuration files. No production credentials were configured by this audit.
