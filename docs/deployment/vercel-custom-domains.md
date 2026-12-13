# Vercel custom domains

**Status: BLOCKED — neither Vercel project has been created or authorized.**
The owner selected replacing the existing Graphy SSL site with this Portfolio
after deployment targets are ready. No DNS was changed; exact record edits
remain pending project targets and full-zone review.

## Intended project assignments

| Project root | Hostnames |
| --- | --- |
| `apps/portfolio` | `www.kumarnishant.com` canonical; `kumarnishant.com` redirects to `www` |
| `apps/admin` | `admin.kumarnishant.com` |

Use the existing separate projects. Do not combine/restructure the apps.
Configure `main` as the Production branch before the first deployment; Vercel
uses Production for its first deployment. Do not deploy the current dirty
audit branch.

## Operator steps

1. Create/authorize the Vercel projects. The owner has approved the migration
   objective, conditional on deployment targets being ready.
2. Add the verified host to the correct Vercel project under
   **Settings → Domains**.
3. Copy the exact A/CNAME/TXT values Vercel displays. Apex and subdomain
   targets can vary by project; no target is recorded here.
4. Add the records at the existing DNS provider, preserving all unrelated
   mail and verification records.
5. Set the preferred canonical host and a permanent apex-to-`www` redirect
   in Vercel. Verify both HTTP and HTTPS behavior; DNS records alone do not
   redirect.
6. Wait until Vercel reports the domain configured and its managed TLS
   certificate valid.
7. Set Portfolio Production `NEXT_PUBLIC_SITE_URL` to
   `https://www.kumarnishant.com` and deploy an approved commit.
8. Configure Admin Production `BACKEND_API_BASE_URL` to the verified HTTPS
   Backend origin; use a separate isolated staging URL in Preview.
9. Verify login page, login flow, protected page, refresh/logout, and Admin
   crawler headers after the deployment is ready.

Vercel's docs describe an A record for apex hostnames and a unique
project-specific CNAME for subdomains. Use the dashboard's actual value.
Do not change nameservers to Vercel unless the zone has been inventoried and
the domain owner explicitly approves it.

## Current evidence

No Vercel URL, custom domain, DNS record, deployment status, or account
security setting was checked. Public DNS currently resolves the existing
`www` CNAME to `graphyssl.com`; this is not evidence of a Vercel assignment.
The Admin source sets `noindex`; its routes now also receive
`X-Robots-Tag: noindex, nofollow`.

Official guide: [Adding and configuring a custom domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain).

