# Admin CMS activation

**Status: BLOCKED — not activated in production.** No production Admin URL,
Portfolio URL, backend URL, Atlas connection, or administrator status has been
verified. This guide describes the existing implementation and the safe
activation order; it is not evidence of live service.

## Current verified state

- The repo contains a Next.js Admin app, same-origin BFF routes, a protected
  server layout, and an Express/Mongoose backend with content, message,
  media, and analytics endpoints.
- The backend has an interactive first-admin creation script. It rejects a
  database that already contains any User document.
- Local unit tests cover auth/session behavior and CMS API/UI behavior. They
  do not prove provider, Atlas, Cloudinary, email, or production integration.
- Phase 3 reports no Render service or backend URL. Phase 4 reports no Vercel
  projects or frontend URLs. Phase 2 reports no Atlas connection or live
  database inventory.
- Existing Phase 1–3 changes are uncommitted on
  `audit/phase-1-security-and-readiness`. Do not deploy this checkout.

| Target | Status |
| --- | --- |
| Admin login URL | BLOCKED; Vercel project/domain absent. Route path will be `/admin/login`. |
| Public Portfolio URL | BLOCKED; Vercel project/domain absent. |
| Production backend URL | BLOCKED; no service deployed. |
| MongoDB Atlas connectivity/collections/indexes | NOT VERIFIED. |
| Existing production admin account | NOT VERIFIED; no database read performed. |
| Admin login/session in production | NOT TESTED. |
| CMS writes and public content integration | NOT TESTED in production. |

## Safe activation order

1. Review the [Phase 1–4 reports](../audit/PHASE-1-FINAL-REPORT.md),
   [Phase 3 backend report](../audit/PHASE-3-BACKEND-DEPLOYMENT-REPORT.md),
   [Phase 4 frontend report](../audit/PHASE-4-FRONTEND-DEPLOYMENT-REPORT.md),
   and [database operations status](../database/README.md).
2. Obtain authorized provider access and provision isolated staging and
   production services. Verify the backend's HTTPS origin, production
   database name, Atlas network access, TLS, backups, and proxy-hop count.
3. Configure exact Admin origins and production/Preview environment separation.
   Do not use localhost, guessed URLs, or production credentials in Preview.
4. Run read-only database diagnostics against the explicitly verified target.
   Confirm collection/index/TTL state and whether any User documents exist.
5. If and only if the confirmed target is the intended empty initial
   environment, have the authorized operator follow
   [admin-account-setup.md](./admin-account-setup.md). Never overwrite an
   existing account or run a seed apply as part of activation.
6. Deploy only approved `main` commits after Vercel's production branch and
   settings are configured. Vercel's first deployment is Production.
7. Test login, protected routes, CMS writes, media, messages, analytics, and
   public publishing with approved test data and services.
8. Record evidence and account/operator ownership in the team's approved
   operations system. Never record passwords, tokens, or database URIs.

Do not proceed past a failed authentication, database, backup, origin, or
authorization check. Do not execute production writes, seed, index changes,
admin creation, media deletion, or contact tests without the approvals and
target verification required by the Phase 5 prompt.

## Guides

- [Admin account setup](./admin-account-setup.md)
- [Authentication and authorization](./admin-authentication.md)
- [Content management](./cms-content-management.md)
- [Media management](./media-management.md)
- [Message management](./message-management.md)
- [Analytics management](./analytics-management.md)
- [Production security](./production-security.md)
- [Backup and recovery](./backup-and-recovery.md)
- [Troubleshooting](./admin-troubleshooting.md)
- [Phase 5 completion report](../audit/PHASE-5-ADMIN-CMS-ACTIVATION-REPORT.md)

