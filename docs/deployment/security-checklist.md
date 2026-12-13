# Backend Production Security Checklist

Complete and record each item before opening production traffic.

## Provider and source

- [ ] Deploy only a reviewed commit merged to `main`; the current audit
  checkout is not the production branch.
- [ ] Use Render's Node runtime pinned by `.node-version`; keep secret values
  out of source, build arguments, logs, and client bundles.
- [ ] Use an approved always-on plan. Do not use the Free web service as a
  production substitute.
- [ ] Restrict Render dashboard and Git-provider access; keep first deploy
  manual until health, smoke tests, monitoring, and rollback are verified.

## Origins, cookies, and proxy trust

- [ ] Set `CORS_ORIGINS` to exact HTTPS origins only, with no wildcard and no
  path. Include the Admin origin because its BFF forwards that origin to
  backend mutation checks.
- [ ] CORS methods and request headers are explicit. The allowed headers cover
  JSON, contact idempotency, and analytics user-agent forwarding; credentials
  remain disabled because browser auth stays on the Admin origin.
- [ ] Verify `TRUST_PROXY_HOPS` against the real inbound proxy chain before
  setting it. Never set Express proxy trust to `true` or trust a client-supplied
  `X-Forwarded-For` value.
- [ ] Confirm the IP-rate-limit behavior through both BFF paths. The current
  Portfolio and Admin BFFs do not forward a verified end-user IP; backend
  per-IP limits therefore see the BFF/ingress source and can aggregate users.
  Do not describe those limits as per-visitor until a trusted forwarding
  design is implemented and tested.
- [ ] Confirm production auth cookies are Secure, HttpOnly, SameSite=Lax, and
  scoped to the documented Admin paths.

## Database and secrets

- [ ] Use a production-only Atlas project and a database-scoped application
  user with only the required `nishant_portfolio` permissions.
- [ ] Restrict Atlas network access to verified Render egress ranges or an
  approved private/dedicated path. Do not use `0.0.0.0/0`.
- [ ] Verify MongoDB backups and a restore into an isolated target before
  launch. Record the retention and restore owner.
- [ ] Confirm TLS and production `autoCreate: false` / `autoIndex: false`
  behavior; review actual indexes with the read-only diagnostics.
- [ ] Review TTL indexes and expiration effects before any TTL index apply.
  Never run seed, reset, destructive migration, or index apply without
  explicit target confirmation and operator approval.
- [ ] Store the Atlas URI, signing secret, and optional Cloudinary/Resend keys
  only in their intended server secret managers.

## Runtime and operations

- [ ] Require `/api/v1/health/ready` to pass before sending traffic; retain
  `/api/v1/health` as liveness only.
- [ ] Verify sanitized error/request logs and confirm no tokens, passwords,
  cookies, Mongo URI, or provider keys are logged.
- [ ] Keep Helmet protections, 1 MiB JSON limit, input validation, and generic
  auth failures enabled.
- [ ] Verify rate-limit quotas and fail-closed behavior for protected routes;
  investigate Mongo-backed rate-limit store errors.
- [ ] Provision the first Admin only after the database target is verified,
  using the interactive CLI from an authorized operator environment.
- [ ] Verify monitoring, alert ownership, deploy notifications, rollback
  access, and an incident contact before enabling auto-deploy.

## Remaining deployment-specific risks

The exact proxy hop count, production domains, Atlas network allowlist, and
the BFF-observed client-IP behavior are not verified. These are launch
blockers, not values to infer from local tests.
