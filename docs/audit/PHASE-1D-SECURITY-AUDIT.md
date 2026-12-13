# Phase 1D — Security Audit

**Scope:** Source/configuration review, offline tests, `npm audit`, installed
dependency tree, and current GitHub advisory pages. No penetration test or
live service assessment was performed.

## Dependency security and remediation

The initial lockfile resolved `mongoose@8.24.11` with `mongodb@6.20.0`.
`npm audit --workspaces --include-workspace-root` identified MongoDB driver
security advisories. The three explicitly requested advisories were verified
against the GitHub Advisory Database on 2026-12-13:

| Package/version | Advisory | Severity | Affected behavior | Patched version | Compatibility/action |
|---|---|---|---|---|---|
| `mongodb@6.20.0` → `7.9.1` | [GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) | Critical | MongoDB driver `<7.8.0`; crafted SRV response can redirect traffic outside the expected domain. | `7.8.0` | Upgraded through Mongoose `9.13.4`; current `7.9.1` is patched. |
| `mongodb@6.20.0` → `7.9.1` | [GHSA-77w5-j825-v4qm](https://github.com/advisories/GHSA-77w5-j825-v4qm) | High | Driver `6.11.0–<6.22.0` and `7.0.0–<7.8.0`; with `timeoutMS`, a pooled connection may expose a prior operation's response. | `6.22.0` / `7.8.0` | Upgraded through Mongoose `9.13.4`; app source does not set `timeoutMS`. |
| `mongodb@6.20.0` → `7.9.1` | [GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj) | Moderate | Driver `6.7.0–<7.9.0`; with OIDC callback/environment configuration, a bearer token may be disclosed. | `7.9.0` | Upgraded through Mongoose `9.13.4`; no OIDC callback configuration was found in source. |

The backend was upgraded to Mongoose `9.13.4`, whose declared MongoDB driver
range resolves to `7.9.1`. Mongoose 9 migration changes were compatibility
checked and the lockfile was regenerated using npm. Final `npm audit`
reported zero vulnerabilities. The final package versions are in
`apps/backend/package.json` and `package-lock.json`.

### Required security-review finding summary

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🔴 CRITICAL | `package-lock.json`; `apps/backend/package.json` | 7245, 7304; 39 | Resolved: former `mongodb@6.20.0` through Mongoose `8.24.11` was affected by GHSA-qmhq-mh7j-xr7c; the package tree now resolves Mongoose `9.13.4` / MongoDB `7.9.1`. | 8/10 |

Line references point to current lockfile package entries (now patched);
the security-review agent's finding described the pre-remediation dependency
tree.

## Application security controls observed

- Auth uses bcrypt password hashes, short-lived signed access tokens,
  rotating opaque refresh tokens stored as hashes, persisted sessions, active
  user checks, generic login errors, and revocation on logout/reuse.
- Cookies are HttpOnly, SameSite=Lax, Secure in production, and path-scoped.
  Admin routes use a same-origin BFF; mutating requests are checked against
  exact trusted origins.
- Admin resource and public request bodies use Zod schemas. Search, filters,
  sort fields, and media actions are constrained; media uploads have
  per-type size/MIME checks and provider-side metadata verification.
- Helmet is installed; Express JSON bodies are capped at 1 MiB. Contact
  forwarding is separately bounded and HTML-escaped for optional email.
- Backend errors and request logs avoid returning stack traces, raw error
  messages, query strings, and credentials.
- Public content projects only published records and selected locale fields.
- The security-review agent did not reproduce an application-level
  Critical/High exploit path.

## Remaining risks and limitations

| Priority | Finding | Evidence and action |
|---|---|---|
| Resolved (P1) | Contact/public API/auth rate limits previously used process-local state. Portfolio BFF requests may still share a backend-observed IP. | Added MongoDB atomic fixed-window counters, HMAC identity hashing, configured quotas, `Retry-After`, and fail-closed handling for login/refresh/contact/Admin. Proxy-hop count must match deployed topology; do not trust arbitrary XFF. |
| Resolved (P2) | PageView and VisitorSession had no TTL retention policy. | Added 90-day PageView and VisitorSession TTL indexes. Message and CMS content are not TTL-deleted. Live Atlas index creation/TTL timing remains unverified. |
| Resolved (P2) | `/api/v1/health` was liveness-only and could succeed without an available database. | Preserved liveness and added `/api/v1/health/ready`; deployment alert wiring remains unverified. |
| Operational prerequisite | The exact Render proxy count and client IP seen through the Portfolio BFF have not been verified against a live deployment. | Set `TRUST_PROXY_HOPS` only after confirming the real topology. Do not equate BFF egress IP with individual visitors. |

The local ignored `apps/backend/.env` and any other private environment values
were not read or printed. Consequently the MongoDB URI scheme, Atlas DNS
records, production credentials, and production configuration were not
verified. A heuristic scan of reachable Git history and current source found
matches in test-only token/secret fixtures, server-side environment-variable
references, and placeholder/example MongoDB URIs; no values were printed.
This is not a substitute for GitHub secret scanning or a dedicated secret
scanner. No live login, provider
operation, production deployment, or penetration test is claimed.
