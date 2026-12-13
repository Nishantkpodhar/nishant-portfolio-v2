# Production deployment readiness

No deployment has been performed. Render is the documented backend target,
but no Render service or provider-specific infrastructure manifest is
configured in this repository. Keep credentials in the provider secret
manager.

## Required environment

### Backend

Set `NODE_ENV=production`, `PORT`, `MONGODB_URI`, and a random
`AUTH_ACCESS_TOKEN_SECRET` of at least 32 bytes. `MONGODB_DB_NAME` and auth TTL
values may be set explicitly. Set `CORS_ORIGINS` to the exact HTTPS origins
that are permitted to make browser requests (at minimum the Admin origin).
The backend rejects production configurations containing HTTP origins.

For media operations, also set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
`CLOUDINARY_API_SECRET`, and `CLOUDINARY_FOLDER`. The API secret is backend
only. `GEOIP_DATABASE_PATH` is optional and should point to a locally managed
MaxMind City database if coarse location enrichment is approved. No external
GeoIP service is used.

### Admin

Set server-only `BACKEND_API_BASE_URL` to the backend's HTTPS origin. The
production Admin BFF and server-side session check reject an HTTP backend URL.
Run the Admin over HTTPS so its Secure, HttpOnly session cookies are sent.

### Portfolio

Set server-only `BACKEND_API_BASE_URL` to the backend HTTPS origin and
`NEXT_PUBLIC_SITE_URL` to the public Portfolio HTTPS origin. The metadata,
canonical links, robots file, and sitemap derive from this site URL. Configure
`NEXT_PUBLIC_CONTACT_EMAIL` only if it is intended to be public. Resend is
optional; set `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`
on the Portfolio server only if email notifications are desired. Contact
Message persistence requires the backend database independently of Resend.

## Build and launch

From the repository root:

```sh
npm ci
npm run backend:typecheck
npm run backend:lint
npm run backend:test
npm run backend:build
npm run admin:typecheck
npm run admin:lint
npm run admin:test
npm run admin:build
npm run typecheck
npm run lint
npm run test --workspace=@nishant-portfolio/portfolio
npm run build --workspace=@nishant-portfolio/portfolio
```

Deploy the backend as a long-running Node.js service that supports SIGTERM and
graceful shutdown. `/api/v1/health` is liveness; `/api/v1/health/ready`
checks MongoDB readiness. Run the Admin and Portfolio Next.js servers in
compatible Node.js runtimes. Use the checked-in workspace lockfile and Node.js
20.19 or newer (Mongoose 9 requirement).

## Operational setup

1. Provision MongoDB Atlas with a least-privilege application user, network
   restrictions, backups, and a tested restore procedure.
2. Provide production secrets through the platform secret manager; never copy
   a local `.env` file into an image or client bundle.
3. Configure HTTPS and exact origins for the Admin, Portfolio, and backend.
   The Admin BFF carries authentication cookies server-to-server.
4. Configure a shared/edge rate limit for backend authentication before
   horizontally scaling. Apply platform-level limits to contact and analytics
   ingestion; Portfolio BFF requests share a backend-visible source address.
5. Provision the initial Admin through the interactive backend CLI in a
   controlled one-off environment. Do not use the CLI against production
   without an approved operator and a verified target database.
7. Configure Cloudinary and Resend only if those features are enabled. Verify
   upload restrictions and delivery with disposable test assets/messages.
8. Monitor liveness at `/api/v1/health` and readiness at
   `/api/v1/health/ready`; alert on MongoDB connectivity, auth failures,
   contact provider errors, and Cloudinary failures.
9. Test rollback and recovery, including restoring MongoDB backups and
   disabling/revoking an Admin account. No database migration or production
   seed is automatic.
9. Approve an analytics privacy notice, consent implementation, and manual
   retention/deletion schedule. Analytics collections intentionally have no
   TTL index or automated cleanup.

## Deployment blockers

- Live MongoDB, Cloudinary, and Resend integration checks have not been run.
- No production domains, Render service, secret-manager values, backup
  policy, monitoring setup, or rollback procedure have been supplied.
- Contact endpoint edge rate limiting must be configured and verified before
  production contact collection or optional email delivery is enabled.
- Manual analytics retention/deletion ownership and schedule are not defined.
- The backend's built-in auth rate limiter is process-local; use shared or edge
  enforcement for multiple instances.
- Lighthouse or equivalent production performance measurements have not been
  run. Production configuration and real published content are needed for a
  representative measurement.

See the [Phase 8 release checklist](../releases/phase-8-release-checklist.md)
and [security overview](../security/security-overview.md).
