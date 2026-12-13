# Phase 7 security testing report

**Test date:** 2026-12-14

**Scope:** Non-destructive local tests, local production-build smoke checks,
and dependency audit. Production security verification was blocked because no
application services or provider accounts were available.

## Confirmed vulnerability findings

No confirmed exploitable vulnerability was reproduced within the executed
scope. This is not a production security certification.

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|

## Executed checks

- Backend unit tests: 75/75 passed. Covered auth/session behavior, cookie
  settings, CORS/origin validation, rate limits, proxy IP selection, safe
  errors, upload validation, and readiness behavior.
- Admin unit tests: 39/39 passed. Covered same-origin BFF allowlists,
  production HTTPS enforcement, fail-closed behavior for missing backend
  configuration, safe error forwarding, and refresh handling.
- Portfolio unit tests: 20/20 passed. Covered input validation, response
  handling, locale/SEO functions, and unavailable-backend behavior.
- Dependency audit: `npm audit --workspaces --include-workspace-root` found
  0 vulnerabilities.
- Local production-build smoke: Admin login returned 200; an unauthenticated
  Admin BFF request returned 401; Admin, Backend, and Portfolio API routes
  returned `X-Robots-Tag: noindex, nofollow` where configured. Backend health
  returned 200; readiness returned 503 without MongoDB.
- The local Backend liveness response also included Helmet security headers
  such as CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, and
  `Referrer-Policy`. This was a local response, not a production header check.
- No production credentials were submitted, and no production writes,
  penetration tests, or database operations were attempted.

## Unverified production controls and risks

| Control/risk | Status | Required evidence |
| --- | --- | --- |
| Production authentication, authorization, and cookies | BLOCKED | Deployed Admin/Backend, authorized test account, and sanitized live response headers |
| CORS and CSRF/Origin enforcement | BLOCKED | Exact deployed origins and live allowed/rejected preflight/mutation checks |
| Trusted proxy/client IP | BLOCKED | Actual ingress hop count and BFF forwarding behavior; rate limits may aggregate BFF egress |
| Admin account recovery/RBAC | OPEN DESIGN GAP | Phase 5 documents a single-bootstrap-admin model without RBAC or password reset; owner must accept or resolve before multi-admin use |
| Atlas credentials/network/indexes | BLOCKED | Authorized non-production cluster, read-only validation, and access review |
| GitHub/Vercel/Render secrets and account security | NOT INSPECTED | Provider-side MFA, secret scanning, least-privilege review |
| Cloudinary/Resend configuration | BLOCKED | Staging credentials, domain verification, upload and test-mail checks |
| Resend delivery retry/idempotency | OPEN GAP | Documented idempotency behavior before enabling/retrying notifications |

These are deployment blockers or known design limitations, not reproduced
exploits. Do not expose secrets or attempt intrusive testing against the live
Graphy SSL site or third-party infrastructure.

