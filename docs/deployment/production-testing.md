# Production Testing Plan

Production checks must use an authorized, correctly isolated target. This
plan does not authorize database writes, external email, media uploads, paid
resources, or account creation.

## Before deployment

From the repository root, install from the lockfile and run the backend
checks:

```sh
npm ci --include=dev
npm run backend:test
npm run backend:typecheck
npm run backend:lint
npm run backend:build
git diff --check
```

For Atlas preparation, use the read-only commands in
[database index operations](../database/indexes.md) and
[database validation](../database/validation.md):

```sh
npm run backend:db:check
npm run backend:db:check -- --check-duplicates
npm run backend:db:check -- --check-ttl-fields
npm run backend:db:indexes
```

Run them only after verifying the selected URI and database. The index command
without `--apply` is a plan. Do not run the documented index apply or seed
commands on production without separate approval and a retention/data review.

## Post-deploy read-only smoke tests

Use the actual HTTPS backend origin:

```sh
export BACKEND_URL='https://<actual-render-service-host>'
curl --fail --show-error "$BACKEND_URL/api/v1/health"
curl --fail --show-error "$BACKEND_URL/api/v1/health/ready"
curl --fail --show-error "$BACKEND_URL/api/v1/version"
curl --fail --show-error "$BACKEND_URL/api/v1/public/skills"
```

Expected:

- Liveness and version return `200`.
- Readiness returns `200` only when MongoDB is connected; a `503` is a release
  blocker, not a healthy deployment.
- Public content reads return a safe API response and do not expose drafts,
  internal database fields, or raw visitor IPs.
- HTTPS is enforced by the host; verify response security headers and that
  error responses do not reveal stack traces or credentials.

Test a CORS preflight from an approved browser origin. Confirm that only the
configured origin is reflected, the application method/header allowlists are
returned, and `Access-Control-Allow-Credentials` is absent. Repeat with an
unapproved origin and confirm it receives no allow-origin header.

## Authenticated and write-path tests

Perform these only after an operator provisions an initial Admin and approves
the writes:

- Log in through the Admin UI/BFF and verify the session works without
  exposing access or refresh tokens to browser JavaScript.
- Confirm cookies have `Secure`, `HttpOnly`, and `SameSite=Lax` attributes and
  the configured paths.
- Verify wrong/missing mutation origins are rejected and a normal Admin
  operation works.
- Use a disposable contact message and an approved idempotency key to verify
  persistence; confirm duplicate submissions are idempotent. Do not send a
  real person's data.
- If Resend or Cloudinary is enabled, use approved disposable test assets and
  recipients only. Confirm provider failures do not expose secret values.
- Exercise rate limits in staging. Production rate-limit tests can block
  shared BFF users and should not be run without an approved test window.

## Operational checks

- Verify Render's deployed commit, region, plan, runtime version, build logs,
  readiness state, and outbound egress ranges.
- Confirm Atlas connectivity and the application database role without
  printing the URI. Review collection/index/TTL results and backup status.
- Check request/error logs for unexpected 4xx/5xx responses and secret
  leakage; verify alert routing and shutdown/restart behavior.
- Confirm the deployment can be rolled back using the
  [rollback plan](./rollback-plan.md).

## Evidence boundary

Repository tests and local smoke tests are not production tests. Record exact
target, time, commit, operator, status codes, and non-sensitive evidence.
Never report a production URL, successful DB integration, or provider
verification until it has actually been observed.
