# Admin troubleshooting

Do not include credentials, cookies, tokens, message bodies, database URIs, or
Cloudinary signatures in a support ticket or log excerpt.

| Symptom/code | Safe checks |
| --- | --- |
| Admin login page unavailable / backend unavailable | Verify the Admin `BACKEND_API_BASE_URL` is an HTTPS backend origin in Production; check backend liveness/readiness and provider logs. Do not point to localhost. |
| `AUTHENTICATION_UNAVAILABLE` / 503 | Verify the backend signing secret and database connectivity/readiness. Do not weaken auth or cookies. |
| `UNAUTHENTICATED` / 401 | Re-enter credentials; verify account is active and session has not expired. If disabled, ask an authorized operator. Do not create another account or edit the database directly. |
| `INVALID_CREDENTIALS` / 401 | Confirm email spelling privately and verify the account through the approved operator path. Responses are intentionally generic. |
| `ORIGIN_NOT_ALLOWED` / 403 | Confirm exact HTTPS Admin Production origin in backend `CORS_ORIGINS` and trusted-origin configuration. Do not use wildcard origins or disable Origin checks. |
| `429` / `Retry-After` | Wait for the stated reset interval; inspect trusted proxy hops and rate-limit store health. Do not disable or raise limits without review. |
| Admin sees “service unavailable” | Check backend URL, deployment status, TLS, database readiness, and provider logs. The protected layout intentionally avoids loading content when session validation is unavailable. |
| Portfolio content unavailable | Verify published required records and matching locale translations in staging, then backend/API health. Public APIs intentionally do not fall back to drafts or local content. |
| Media storage unavailable | Verify Cloudinary configuration in the backend secret manager. The Cloudinary API secret must never be added to frontend settings. |
| Upload rejected / `UPLOAD_VERIFICATION_FAILED` | Check allowed JPEG/PNG/WebP/PDF type, extension and size; confirm direct upload completed and signed intent has not expired. Do not bypass backend verification. |
| `MEDIA_IN_USE` | Remove the asset reference through an approved content edit and publish flow; do not delete the file directly from Cloudinary. |
| Analytics empty | Confirm analytics consent, backend event endpoint, database, retention window, and optional GeoIP configuration. Do not fabricate metrics or infer that empty data means an outage. |
| Email notification missing | Message persistence may still have succeeded. Check optional Resend configuration and provider logs; do not resend to a real contact without approval. |

## Support evidence

Capture timestamps, deployment IDs, HTTP status/code, and sanitized provider
logs. Remove all personal message content, authorization headers, `Set-Cookie`
values, passwords, API keys, and database connection strings before sharing.

