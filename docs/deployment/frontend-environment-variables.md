# Frontend environment variables

Vercel variables must be configured per project and environment. Values below
are names and policies, not production credentials. The backend URL is
intentionally unavailable until backend deployment is verified.

| Variable | Project | Exposure | Production | Preview |
| --- | --- | --- | --- | --- |
| `BACKEND_API_BASE_URL` | Portfolio and Admin | Server only | Required; verified HTTPS backend origin | Required for integration; isolated staging backend only |
| `NEXT_PUBLIC_SITE_URL` | Portfolio | Public/client-visible | Required; actual HTTPS production Portfolio origin | Leave unset to use Vercel's generated Preview URL |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Portfolio | Public/client-visible | Optional; only an address intended for publication | Optional |
| `RESEND_API_KEY` | Portfolio | Server-only secret | Optional; only if email notification is enabled | Leave unset unless a separate test provider/key is approved |
| `CONTACT_TO_EMAIL` | Portfolio | Server only | Optional; recipient for enabled contact notifications | Leave unset unless using a test recipient |
| `CONTACT_FROM_EMAIL` | Portfolio | Server only | Optional; verified sender for enabled notifications | Leave unset unless using a test sender |

`NODE_ENV`, `VERCEL_ENV`, and `VERCEL_URL` are platform/runtime values; do not
manually set them as ordinary Vercel variables. Enable Vercel system
environment variables. Vercel documents `VERCEL_ENV` and `VERCEL_URL` as
available at build and runtime in its
[system environment variables reference](https://vercel.com/docs/environment-variables/system-environment-variables).

## Scope and handling

- Add Production values only after the deployment target is verified. For
  Preview, use a separate staging backend and test mail configuration.
- Scope `NEXT_PUBLIC_SITE_URL` to Production only. If it is set to the
  production host in Preview, it overrides the generated Preview host and can
  produce incorrect Preview canonicals. The Preview fallback uses Vercel's
  `VERCEL_URL`.
- Never use `localhost`, `127.0.0.1`, `.env.example` values, or
  `example.invalid` as a Vercel production backend/site URL.
- Do not place API keys, database URLs, auth tokens, or backend credentials in
  any `NEXT_PUBLIC_*` variable. These variables are embedded in client output.
- Do not reuse production backend credentials in Preview. If no staging
  backend is ready, leave backend integration unconfigured and treat Preview
  integration tests as blocked.
- Never pull Vercel environment values into a shared log, commit, screenshot,
  or report. Keep `.env.local` untracked and do not read/copy private `.env`
  files during deployment preparation.
- The repo's `.env.example` files are for local development. They are not a
  Vercel production configuration.
- Changing an environment variable does not retroactively change an existing
  deployment; create a new deployment after approved changes.

