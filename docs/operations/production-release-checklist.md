# Production release checklist

**Current release status:** NOT APPROVED. The checked-out branch is
`audit/phase-1-security-and-readiness` at `e6ac998` with a dirty worktree.
No merge or deployment was made.

## Pre-release gates

- [ ] Review and approve the release commit; merge only through the
      repository's normal review process to `main`.
- [ ] Confirm the worktree and lockfile are intentional; no unrelated or
      unreviewed changes are included.
- [ ] Pass Backend/Admin/Portfolio tests, typechecks, linters, production
      builds, and dependency audit on the exact release commit.
- [ ] Deploy and verify isolated staging before production.
- [ ] Verify Atlas connection, collections/indexes/TTL, backups, and tested
      restore procedure. Do not seed or alter production data as part of this
      checklist.
- [ ] Verify Vercel Portfolio/Admin and Render Backend project settings,
      environment separation, secrets ownership, health/readiness paths, and
      proxy-hop count.
- [ ] Resolve the Admin recovery/RBAC decision and verify rate-limit IP
      semantics.
- [ ] Test authentication, published-content reads, non-production CRUD,
      media, contact persistence, and optional email with disposable data.
- [ ] Review the complete authoritative DNS zone and exact Vercel/Render
      targets. Preserve Google MX/SPF/DMARC records.
- [ ] Obtain final approval for the exact web DNS diff. The migration
      objective is approved, but no record-level change has been applied.
- [ ] Confirm monitoring owner, alert destination, backup status, and
      provider rollback targets.

## Deployment and smoke

1. Record approved commit, deployment IDs, current public DNS values, and
   current known-good provider deployments.
2. Deploy Backend, wait for liveness and readiness, then deploy Admin and
   Portfolio using the approved release workflow.
3. Apply only the reviewed DNS changes after explicit change approval.
4. Verify HTTPS, canonical host, Admin login page, unauthenticated API
   rejection, Backend readiness, and published public content.
5. Monitor errors and provider state. Stop the release and follow the
   [rollback procedure](./rollback-procedure.md) if critical checks fail.

No production release can proceed until all required gates pass and the owner
approves the deployment.

