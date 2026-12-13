# Production monitoring and alerting

**Status:** Not configured. No Vercel projects, Render service, Atlas cluster,
monitoring account, or notification destination was verified. Do not purchase
monitoring or connect an alert channel without approval.

## Monitor after deployment

Prefer built-in provider capabilities first:

| Signal | Source/check | Recommended response |
| --- | --- | --- |
| Public availability | Vercel deployment/domain status and HTTPS GET to `https://www.kumarnishant.com/` | Investigate sustained failures and deployment changes |
| Admin availability | Vercel status and login-page GET at `https://admin.kumarnishant.com/admin/login` | Check deployment; never include credentials in a probe |
| Backend liveness | `GET https://api.kumarnishant.com/api/v1/health` | Investigate non-200 or repeated timeouts |
| Backend readiness | `GET https://api.kumarnishant.com/api/v1/health/ready` | Investigate database connectivity and provider events |
| HTTP 5xx/deployment failure | Vercel/Render deployment and request logs | Correlate with release ID; redact cookies, content, and secrets |
| Database availability | Atlas alerts and Backend readiness | Check cluster/network status; do not broaden network access |
| TLS expiration | Vercel/Render managed certificate status or a certificate monitor | Suggested alerts at 30, 14, and 7 days |
| Contact/email failures | Sanitized Backend/application logs and Resend dashboard if activated | Do not retry uncertain submissions until idempotency is known |

These are recommended checks, not currently active monitors or alert rules.
Public liveness/readiness endpoints must not expose credentials, personal
data, or detailed internal diagnostics.

## Thresholds and notification owner

No alert thresholds or notification destination have been configured. For
owner review after deployment, a conservative starting proposal is:

| Alert | Proposed threshold (not active) | Destination |
| --- | --- | --- |
| Public/Admin/backend availability | 3 consecutive failed checks over 5 minutes | Not selected |
| Backend readiness | 3 consecutive failures over 5 minutes | Not selected |
| TLS certificate | 30, 14, and 7 days before expiry | Not selected |
| HTTP 5xx rate | Set after observing a real baseline; no threshold selected | Not selected |
| Atlas connection/backup | Provider alert based on agreed recovery objectives | Not selected |

Obtain approval for thresholds and the owner-controlled notification channel
before enabling alerts. Do not send test alerts to an unapproved recipient.

## Manual checklist until alerts exist

- At each release: verify public/Admin HTTPS, Backend liveness/readiness,
  deployment IDs, and error logs.
- Daily while onboarding: review provider incidents, 5xx rates, database
  connectivity, certificate status, and email delivery failures if enabled.
- Weekly: review access/secret changes, backup status, and unresolved incidents.
- Record timestamp, URL, status, release ID, and owner; exclude secrets,
  tokens, cookies, and message content.

No notification destination or paid plan has been configured.

