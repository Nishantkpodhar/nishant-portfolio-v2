# Production environment variables

**No provider variables were changed.** The owner-confirmed hostnames are
known, but projects and provider secret stores are not available. This is the repository's variable map,
not a set of production values. Use the existing
[deployment variable guide](./environment-variables.md) for fuller handling
instructions.

## Portfolio Vercel project

| Variable | Required / visibility | Production policy |
| --- | --- | --- |
| `BACKEND_API_BASE_URL` | Required, server-only | Verified HTTPS API origin, intended `https://api.kumarnishant.com`; no path. Not yet available. |
| `NEXT_PUBLIC_SITE_URL` | Required, public | Canonical HTTPS host, intended `https://www.kumarnishant.com`; no path. Not yet available. |
| `RESEND_API_KEY` | Optional secret, server-only | Only if notification delivery is enabled. |
| `CONTACT_TO_EMAIL` | Optional, server-only | Approved notification recipient. |
| `CONTACT_FROM_EMAIL` | Optional, server-only | Sender verified by Resend. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional, public | Only an address intended for publication. |

## Admin Vercel project

| Variable | Required / visibility | Production policy |
| --- | --- | --- |
| `BACKEND_API_BASE_URL` | Required, server-only | Same verified HTTPS API origin, intended `https://api.kumarnishant.com`; no path. Missing/invalid production URL now fails closed rather than targeting localhost. |

Do not add `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_ADMIN_URL`, or other variables
unless the source actually consumes them. Preview should use a separate
staging backend and approved test mail settings; never reuse production
secrets.

## Render Backend

| Variable | Required / visibility | Policy |
| --- | --- | --- |
| `NODE_ENV` | Required | `production`. |
| `PORT` | Platform-provided | Do not hard-code. |
| `MONGODB_URI` | Required secret | Approved, least-privilege Atlas URI. |
| `MONGODB_DB_NAME` | Required for database operations | Explicit verified database name. |
| `AUTH_ACCESS_TOKEN_SECRET` | Required secret | Random secret meeting the source minimum; do not reuse across environments. |
| `CORS_ORIGINS` | Required | Exact HTTPS browser origins required by the architecture; no wildcard. |
| `TRUST_PROXY_HOPS` | Required | Verified Render ingress hop count, never guessed. |
| `CLOUDINARY_CLOUD_NAME` | Optional feature | Set only when media is configured. |
| `CLOUDINARY_API_KEY` | Optional feature | Backend only. |
| `CLOUDINARY_API_SECRET` | Optional secret | Backend only; never send to either frontend. |
| `CLOUDINARY_FOLDER` | Optional | Source default is `portfolio-media`. |
| `GEOIP_DATABASE_PATH` | Optional | Backend path only; no value unless a licensed database is installed. |

The code does not define a `COOKIE_DOMAIN` setting. Leave the host-only cookie
default intact; do not add a parent-domain cookie. Backend auth cookies have
Secure/HttpOnly/SameSite/path settings in source.

Never place MongoDB URIs, token secrets, Cloudinary secrets, or Resend keys in
`NEXT_PUBLIC_*`, source, logs, screenshots, this report, or the read-only
attachment. Do not read private local `.env` files.

