# Domain and DNS setup

**The owner confirmed they own `kumarnishant.com` and approved migrating the
current `www` site to this Portfolio after hosting targets are ready.** Public
DNS currently routes the apex and `www` to an existing Graphy SSL website; the
apex redirects to `www`, which returns HTTP 200 over verified TLS. The
registrar is identified by RDAP as PDR Ltd. d/b/a PublicDomainRegistry.com.
The owner can access the registrar but needs help locating DNS management.
No provider projects or DNS changes are available yet. The migration goal
does not authorize an unreviewed record change.

## Approved migration goal; execution remains blocked

1. Create/authorize the hosting projects and obtain exact DNS targets. The
   owner has selected replacing the existing Graphy SSL site after those
   targets are ready.
2. In each Vercel project's **Settings → Domains**, add only the intended
   hostname to that project. Keep the public Portfolio and Admin on distinct
   hosts (`www.kumarnishant.com` and `admin.kumarnishant.com`).
3. Use Vercel's current per-project DNS instructions. Add the exact record
   Vercel displays at the current DNS provider. Do not copy A/CNAME targets
   from an old guide: Vercel may provide a unique CNAME target or another
   verification requirement.
4. Prefer `www` as the primary public Portfolio host and configure the apex
   host to redirect to it, consistent with Vercel's
   [domain guidance](https://vercel.com/docs/domains/working-with-domains/add-a-domain).
5. Preserve existing MX, TXT, DKIM, SPF, and other non-web records. Do not
   change nameservers to Vercel unless the domain owner explicitly approves
   the migration and all existing records have been inventoried.
6. Wait for Vercel to verify DNS and issue HTTPS certificates. Confirm both
   the canonical host and redirect in a browser before changing
   `NEXT_PUBLIC_SITE_URL` or backend allowed origins.

### Finding DNS management

The registrar is PDR, while public nameservers point to
`ns1.monsterbigapps.com` and `ns2.monsterbigapps.com`. In the registrar
account, inspect the domain's current nameserver details without editing them.
Because these are custom nameservers, the DNS zone is likely managed through
the MonsterBigApps/hosting account or the provider that set up the current
Graphy SSL site. If it is not visible in the registrar panel, ask that
provider or the person who configured the domain where the DNS zone is
managed. Do not change nameservers to find the DNS panel.

## Environment coordination

After a hostname is approved and verified:

- Set Portfolio Production `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS
  Portfolio host, without a path or trailing route.
- Set backend `CORS_ORIGINS`/trusted-origin configuration to the exact HTTPS
  Admin host required by the backend; do not use wildcards.
- Set Admin and Portfolio `BACKEND_API_BASE_URL` to the verified backend
  origin. Keep Admin Preview on a separate staging backend.
- Do not make the Admin publicly indexable. Its `noindex` metadata does not
  replace authentication.

Official reference: [Adding and configuring a custom domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain).

The current observed records and their preservation warning are in the
[DNS configuration guide](./dns-configuration.md).

For the Phase 6 readiness report, proposed host architecture, DNS record
checklist, SSL, provider-specific steps, and cost/security guidance, see the
[Phase 6 report](../audit/PHASE-6-DOMAIN-CONFIGURATION-REPORT.md) and its
[domain architecture](./domain-architecture.md) and
[DNS configuration](./dns-configuration.md) guides.

