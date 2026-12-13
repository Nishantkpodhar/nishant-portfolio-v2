# Production cost estimate

**Estimate only — no plan was selected and no purchase/upgrade was made.**
The owner confirms the existing `kumarnishant.com` is already purchased.
Usage, region, taxes, payment currency/FX fees, seats, backups, and provider
eligibility can change totals. Recheck provider pricing before approval.
Pricing pages were reviewed on 2026-12-14; conversion uses
**USD 1 = INR 92.42** from Frankfurter's 2026-12-11 rate.

## Existing domain cost

| Item | Verified status |
| --- | --- |
| Domain | `kumarnishant.com`; owner reports already purchased |
| Registrar | PDR Ltd. d/b/a PublicDomainRegistry.com (public RDAP) |
| Expiry | 2027-08-18 |
| Purchase and renewal charge | Unknown; no registrar billing/account access |
| Transfer or new registration | Not needed or recommended; no transfer initiated |

The previous `.dev` registrar comparison is not applicable to the confirmed
domain and is intentionally excluded. Public DNS shows an existing website
and Google mail records, so registrar/nameserver migration would add risk
without a deployment need.

## Monthly service list (USD and approximate INR)

| Service | Free/entry price shown | Paid baseline shown | INR approximation / caveat |
| --- | --- | --- | --- |
| DNS hosting | Cloudflare Free plan: $0 | Add-ons are usage-dependent | ₹0 baseline; optional paid features excluded |
| Vercel | Hobby $0/month | Pro $20/month | ~₹1,848/month for one baseline seat; usage/seats may add cost |
| Render Backend | Hobby workspace $0; Free compute $0; smallest paid compute $7/month | 1 CPU compute $25/month; Pro workspace $25/month | ~₹647 or ~₹2,311 compute/month; workspace/features extra |
| MongoDB Atlas | Free M0 $0 (512 MB; learning/exploration) | Flex $0.011/hour up to $30/month; Dedicated starts $56.94/month | Flex cap ~₹2,773/month; Dedicated starts ~₹5,262/month, region and backup extra |
| Cloudinary | Free Image/Video: $0, 25 monthly credits | Plus $99/month or $89/month on annual billing | ~₹9,150 monthly or ~₹8,225 monthly-equivalent annual billing; volume/credits must be checked |
| Resend | Free $0, 3,000 emails/month, 100/day | Pro $20/month, 50,000/month | ~₹1,848/month; domain add-ons/overage may apply |
| Monitoring | Not selected | Not priced | Select only after availability/retention needs and approval |

Vercel and Render include managed TLS for custom domains in their hosting
plans according to current provider docs; this does not mean this project's
domain has been configured.

## Illustrative monthly totals

- **Staging/low-cost illustration:** Vercel Hobby ($0), Render Hobby workspace
  plus smallest paid compute ($7), Atlas Free ($0), Cloudinary Free ($0), and
  Resend Free ($0): **about $7/month (~₹647)**, plus the unknown renewal cost
  for the existing domain. Atlas Free is for exploration and is not assumed
  production-ready.
- **Production-oriented illustration:** Vercel Pro ($20) + Render smallest
  paid compute ($7) + Atlas Dedicated starting price ($56.94) = **about
  $83.94/month (~₹7,758)** before usage, tax, backups, and domain. If a
  Render Pro workspace is required, add $25/month; illustrated total
  **$108.94/month (~₹10,068)**. Cloudinary/Resend remain at free tier only if
  their current limits and the workload are suitable.

These are not recommendations or final quotes. Atlas backups, storage, network
egress, Render bandwidth, Vercel consumption/seats, Cloudinary credits, email
volume, existing domain renewal, and taxes are not known. No provider has
been activated.

## Sources

- [Public RDAP lookup for `kumarnishant.com`](https://rdap.verisign.com/com/v1/domain/kumarnishant.com)
- [Vercel pricing](https://vercel.com/pricing)
- [Render pricing](https://render.com/pricing)
- [MongoDB Atlas pricing](https://www.mongodb.com/pricing)
- [Cloudinary pricing](https://cloudinary.com/pricing)
- [Resend pricing](https://resend.com/pricing)
- [Frankfurter USD/INR rates](https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR)

