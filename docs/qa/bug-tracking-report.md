# Phase 7 bug and risk tracking

**Review date:** 2026-12-14

**Reproducible application bugs found in executed local checks:** None.
Passing builds and unit tests do not establish production readiness.

## Release blockers and open risks

| Ref | Priority | Type | Status | Evidence / next action |
| --- | --- | --- | --- | --- |
| P7-01 | P1 | Release blocker, not a code defect | OPEN | No Vercel projects, Render service, production origins, or deployed app; provision and verify authorized services |
| P7-02 | P1 | Data/recovery blocker, not a code defect | OPEN | Atlas connectivity, indexes, TTL behavior, backups, and restore are unverified; validate in authorized staging first |
| P7-03 | P1 | Domain migration blocker | OPEN | Owner approved replacing the existing `www` site after targets are ready; DNS manager/full zone/provider targets remain unavailable |
| P7-04 | P1 | Authentication operations/design gap | OPEN | Phase 5 reports a single-bootstrap-admin model without RBAC or password-reset UI; resolve recovery and role requirements before expanding accounts |
| P7-05 | P2 | Rate-limit semantics risk | OPEN | Verify `TRUST_PROXY_HOPS` and BFF client-IP behavior; visitors may aggregate under backend-observed egress |
| P7-06 | P2 | Optional email reliability gap | OPEN | Resend notification idempotency/retry behavior is not implemented/verified; test before enabling or retrying uncertain submissions |
| P7-07 | P2 | Monitoring/recovery gap | OPEN | No production alerts or restore/rollback test; establish owner, thresholds, backups, and recovery evidence |

Priority labels are risk triage, not proof of exploitable vulnerabilities.
No finding was reproduced against production. Do not fix or deploy changes
without review and approval.

