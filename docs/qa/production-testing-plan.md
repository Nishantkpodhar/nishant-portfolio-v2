# Phase 7 production testing plan

**Status:** Production testing is gated; local verification is complete for
the safe checks listed in the [results report](./production-test-results.md).
**Plan date:** 2026-12-14

## Release gate

Phase 7 does not assume prior phases are operationally complete. Current
evidence from the Phase 1–6 reports and fresh read-only checks:

| Prerequisite | Status | Gate |
| --- | --- | --- |
| Phase 1 code/security audit | Local audit and remediation reported complete; production still NO-GO | Re-run tests against the reviewed release commit |
| Phase 2 Atlas database | No Atlas connection, production indexes, backup, or restore evidence | Must verify a staging/production target and retention before writes |
| Phase 3 Backend | No Render service or production API URL | Must deploy an approved build and pass health/readiness |
| Phase 4 frontends | No Vercel projects or production frontend URLs | Must deploy approved code and pass app smoke checks |
| Phase 5 Admin/CMS | No production Admin account or live CMS tests | Must use an authorized test account and non-production records first |
| Phase 6 domain/integrations | Domain is owned; current `www` site is not this Portfolio; migration goal approved conditionally | Hosting targets and complete DNS zone are still required; preserve mail records |

## Sequence

1. **Confirm release inputs:** approved commit on `main`, Vercel/Render/Atlas
   access, environment ownership, test account, and a complete DNS export.
2. **Verify staging first:** database indexes/TTL, health/readiness, origins,
   authentication, CMS CRUD, media, contact persistence, and optional email
   using disposable records and a test mailbox.
3. **Run non-destructive production smoke:** DNS/TLS, liveness/readiness,
   public published-content reads, Admin login page and protected-route
   behavior. Do not write to production content or send customer email.
4. **Measure quality:** browser/device matrix, accessibility, SEO and
   performance on the deployed Portfolio. Record URLs, browser/device,
   environment, timestamps, and sanitized evidence.
5. **Review risks and rollback:** verify backups, last-known-good deploys,
   alert ownership, and exact DNS rollback values before release approval.
6. **Launch decision:** do not approve while critical availability, security,
   data integrity, or recovery gates remain unresolved.

## Safety constraints

- Production writes, account creation, index application, email delivery,
  DNS edits, paid services, and deployment require explicit operational
  approval and verified targets.
- Do not use production for seed, duplicate, TTL-expiry, upload-delete,
  failure-injection, or load tests.
- Never copy credentials, cookies, contact contents, or provider secrets into
  reports or logs.
- Use read-only GET requests for public smoke checks. Keep the current domain
  mail records intact during the approved web migration.

## Current safe checks

The current local evidence includes unit tests, typechecks, lint, builds,
dependency audit, local HTTP smoke, and Chromium checks of the local
production builds. See [production test results](./production-test-results.md).
Live application integration and production E2E remain blocked.

