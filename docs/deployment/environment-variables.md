# Deployment Environment Variables

Set values in the relevant provider's **server-side** environment settings.
Use actual HTTPS origins and URLs once domains exist. Never commit production
values or copy a local `.env` file to a deployment.

## Render backend

| Variable | Required | Value / guidance |
|---|---|---|
| `NODE_ENV` | Yes | `production`. Render sets this for Node services at runtime, but set it explicitly and verify it. |
| `PORT` | Provider supplied | Do not hard-code it. The app defaults to `4000` only for local use. |
| `MONGODB_URI` | Yes, secret | Production Atlas URI for the app-scoped database user. URL-encode special characters in credentials. Never send it through chat or logs. |
| `MONGODB_DB_NAME` | Yes for operations | `nishant_portfolio`; keep it consistent with the Atlas URI and confirmed database. |
| `AUTH_ACCESS_TOKEN_SECRET` | Yes, secret | At least 32 characters. Generate locally, for example with `openssl rand -base64 48`, and store only in the provider secret manager. |
| `CORS_ORIGINS` | Yes | Comma-separated, exact HTTPS origins without paths or trailing slashes. Include the Admin origin used by its BFF; include any other origin only if that browser client directly calls the backend. |
| `TRUST_PROXY_HOPS` | Yes | Integer `1`–`10` only after verifying the actual Render ingress chain. Do not guess, use `true`, or trust arbitrary forwarded headers. Deployment is blocked until verified. |
| `APP_NAME` | Optional | Defaults to `nishant-portfolio-backend`. |
| `AUTH_ACCESS_TOKEN_TTL_SECONDS` | Optional | Defaults to `900` (15 minutes); allowed range is 300–3600. |
| `AUTH_REFRESH_TOKEN_TTL_DAYS` | Optional | Defaults to `7`; allowed range is 1–90. |
| `AUTH_ACCESS_COOKIE_PATH` | Optional | Defaults to `/admin`. |
| `AUTH_REFRESH_COOKIE_PATH` | Optional | Defaults to `/admin/api/v1/auth`. |
| `CLOUDINARY_CLOUD_NAME` | Optional feature | Configure together with the API key and secret when media operations are enabled. |
| `CLOUDINARY_API_KEY` | Optional feature | Server-side Cloudinary key; never expose in a browser bundle. |
| `CLOUDINARY_API_SECRET` | Optional feature, secret | Server-side only. |
| `CLOUDINARY_FOLDER` | Optional | Defaults to `portfolio-media`. |
| `GEOIP_DATABASE_PATH` | Optional | Leave unset unless the corresponding MaxMind database file is securely supplied and its deployed path is verified. |

In production, the backend validates that `MONGODB_URI` and the token secret
are present, every CORS origin uses HTTPS, and proxy hops are explicitly set
to a nonzero value.

The Admin BFF keeps auth cookies on the Admin origin and forwards them
server-to-server. Backend CORS does not enable credentials. If the architecture
changes to direct cross-origin cookie requests, reassess cookie and CORS
policy rather than enabling credentials broadly.

## Admin and Portfolio server environments

Configure these on their respective frontend hosting services, not on the
backend:

| Variable | Application | Guidance |
|---|---|---|
| `BACKEND_API_BASE_URL` | Admin and Portfolio | HTTPS origin of the deployed backend, with no API path. Server-only; never use a `NEXT_PUBLIC_` prefix. |
| `NEXT_PUBLIC_SITE_URL` | Portfolio | Actual public Portfolio HTTPS origin; used for canonical metadata, sitemap, and robots output. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Portfolio | Optional public contact address; this value is intentionally browser-visible. |
| `RESEND_API_KEY` | Portfolio | Optional secret for email notifications; does not determine whether contact persistence succeeds. |
| `CONTACT_TO_EMAIL` | Portfolio | Optional server-only notification recipient; configure with Resend. |
| `CONTACT_FROM_EMAIL` | Portfolio | Optional server-only verified sender; configure with Resend. |

The production domains are not yet known, so no production URLs or origins are
provided here. Do not substitute example domains into the live service.

## Rotation and handling

- Generate secrets on an authorized workstation and enter them directly into
  the secret manager; do not paste them into tickets, chat, source, or logs.
- Restrict access to production environment settings to operators who need it.
- Rotate a secret if it is exposed; plan token invalidation when rotating the
  JWT signing secret.
- Keep Atlas, Cloudinary, and Resend credentials scoped to their respective
  services. Do not share production secrets across development and production.
