# Portfolio CMS Admin

Separate Next.js workspace for managing portfolio content through the
authenticated backend API. It does not connect to MongoDB or call public
portfolio APIs for admin writes.

## Local setup

1. Copy `apps/backend/.env.example` to `apps/backend/.env`.
2. Set `MONGODB_URI` to the private database URI and set
   `AUTH_ACCESS_TOKEN_SECRET` to a generated random value of at least 32 bytes.
   For example, generate one with `openssl rand -base64 48`.
3. Keep `CORS_ORIGINS` set to the exact origins used by the local apps. For the
   default Portfolio (`:3000`) and Admin (`:3001`) setup, use
   `http://localhost:3000,http://localhost:3001`. If another project already
   uses `:3000`, follow the alternate ports in the root README
   (Portfolio `:3001`, Admin `:3101`) and allow those two origins instead.
4. Copy `apps/admin/.env.example` to `apps/admin/.env.local`; configure
   `BACKEND_API_BASE_URL` if the backend is not at `http://localhost:4000`.
5. Start the backend and create the initial admin account:

   ```sh
   npm run backend:dev
   npm run backend:admin:create
   ```

   The bootstrap command requires an interactive terminal and asks for the
   password without echoing it. It can provision only the first account.
6. In another terminal, start the Admin app on port 3001:

   ```sh
   PORT=3001 npm run admin:dev
   ```

Open [http://localhost:3001/admin](http://localhost:3001/admin).
Unauthenticated users are redirected to `/admin/login`. The Admin root path
`/` redirects to `/admin`; localized portfolio paths such as `/en` are served
by the Portfolio app, not Admin.

## Routes and modules

| Route | Module |
|---|---|
| `/admin` | Dashboard totals for projects (including published/draft), skills, experiences, and new messages |
| `/admin/about` | About profile, hero, and section content |
| `/admin/skills` | Skills, tags, icon, and order |
| `/admin/experiences` | Company/role, description, metadata, contributions, and order |
| `/admin/projects` | Project descriptions, technology tags, metadata, links, and order |
| `/admin/messages` | Search/filter contact messages by date and status; view details, mark read/replied, archive, restore, or delete |
| `/admin/analytics` | Consent-based visitor/page-view summaries, trends, referrers, coarse device/browser/location, and recent sessions |
| `/admin/settings` | The allowlisted public `portfolio-ui` setting |
| `/admin/media` | Signed Cloudinary uploads, five-locale alt text, search/filter/pagination, previews/details, and reference-safe deletion |
| `/admin/login` | Secure administrator sign-in |

Category and proficiency are not fields in the current backend Skill schema and
are intentionally not shown. User management is not exposed in the dashboard.

## Authentication and security

The browser sends credentials only to the same-origin Admin BFF. The BFF
forwards auth operations to `/api/v1/auth/*` and content operations to
`/api/v1/admin/*`; every backend admin request verifies the signed access token,
persisted session, and active account. The Admin server also verifies
`/api/v1/auth/me` before rendering any protected dashboard page.

Access and refresh credentials are never returned in JSON or exposed to
JavaScript. The backend sets host-only HttpOnly cookies with SameSite=Lax and
Secure in production. The access cookie is scoped to `/admin`; the refresh
cookie is restricted to `/admin/api/v1/auth`. Tokens are not stored in
localStorage or sessionStorage. Mutations require an exact same-origin check in
both the BFF and backend.

There is no public registration or default password. Production backend
startup requires `MONGODB_URI`, `AUTH_ACCESS_TOKEN_SECRET`, and HTTPS-only
`CORS_ORIGINS`. The production BFF rejects a non-HTTPS backend URL; deploy the
Admin app over HTTPS and add its exact origin to backend `CORS_ORIGINS`.
Disable an account and revoke its sessions with:

```sh
npm run backend:admin:disable -- --email admin@example.com
```

The backend uses shared MongoDB rate-limit counters: login is capped at five
requests per 15 minutes per observed IP, and authenticated Admin API traffic at
120 requests per minute per user. The deployment must set the exact verified
`TRUST_PROXY_HOPS` value; do not trust arbitrary forwarded headers. See the
[backend authentication guide](../backend/README.md) and
[Admin architecture](../../docs/architecture/admin-dashboard.md).

Visitor analytics is visible only to authenticated admins. Public tracking is
gated behind the Portfolio opt-in notice and disabled when Do Not Track or
Global Privacy Control is enabled. Analytics records do not store raw IPs or
full user-agent strings. PageView records expire after 90 days and visitor
sessions after 90 days without activity; Message and CMS content are not
covered by TTL deletion.

## Translations and publishing

Localized editors provide independent `en`, `hi`, `de`, `fr`, and `es` tabs.
Missing translations remain blank; all required locales must validate before a
save. Admin forms edit the `translations` array entries selected by
`language_id`; the backend requires exactly one entry for each supported
language. Structured About and Settings values use JSON editors validated
against the backend's required shape.

Create and ordinary save operations never publish. New records use the backend
draft default. Editing published records stages changes in `pendingChanges`;
the UI presents Republish as a separate confirmed action. Publish, republish,
unpublish, archive, restore/save-as-draft, and delete actions show confirmation
dialogs. Public visibility remains governed by backend published-only queries.

## Media uploads and image selection

The Media Library accepts JPEG, PNG, and WebP files up to 10 MiB and PDF files
up to 20 MiB. Upload signatures are requested from the backend and files are
transferred directly to Cloudinary; the backend verifies the authoritative
asset metadata before saving the record. The API secret remains server-side.
The interface includes upload progress, localized alt text, previews, details,
search, type filtering, pagination, and confirmed deletion.

Project image URLs and About card images can be selected from verified Media
Library image records. Each locale remains independently editable, and
selecting media does not publish content. Existing draft/pending-change and
explicit Republish behavior is preserved. Deletion is blocked while any About,
Project, or Settings translation references the URL or Cloudinary public ID,
including drafts and staged edits.

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` in the backend environment. Cloudinary is optional for
unrelated backend routes, but upload/deletion is unavailable until Cloudinary
and MongoDB are configured. The Admin BFF never receives the API secret. The
public portfolio continues to render only image URLs from published content.

## Commands

From the repository root:

```sh
npm run admin:dev
npm run admin:typecheck
npm run admin:lint
npm run admin:test
npm run admin:build
npm run admin:start
```

`npm run admin:start` starts the production build. Production admin access
requires the valid backend session and database; the backend rejects missing,
expired, revoked, or disabled-account sessions.
