# Domain renewal and security

**Status: DOMAIN CONFIRMED — owner reports `kumarnishant.com` is owned.**
Public RDAP identifies the registrar and current registration metadata, but
the registrar/DNS account settings have not been accessed. No credentials
were requested or used.

## Public registration status (checked 2026-12-14)

- Registrar: **PDR Ltd. d/b/a PublicDomainRegistry.com** (RDAP).
- Registration expiry: **2027-08-18**.
- Registry status: `client transfer prohibited`; the public record does not
  reveal who enabled the lock or the registrar account settings.
- Delegated nameservers: `ns1.monsterbigapps.com`,
  `ns2.monsterbigapps.com`; DNS account ownership/access is not verified.
- DNSSEC: delegation is reported unsigned by RDAP.
- The actual purchase/renewal price, auto-renew setting, MFA, registrant
  privacy, recovery contacts, and account access controls are unknown.

The domain is already registered and has a live website and mail records.
There is no reason to purchase or transfer it as part of this deployment.
Do not change registrar, nameservers, or the transfer lock without explicit
owner approval and a complete DNS migration plan.

## Owner-operated controls

For the existing PDR registrar account, the owner should verify:

- Enable MFA/passkeys and unique account credentials.
- Use an owner-controlled, monitored recovery email and current contact data.
- Enable registrar/domain transfer lock and auto-renew; set separate renewal
  reminders and maintain a payment method.
- Enable DNSSEC only after validating registrar/DNS-provider compatibility
  and the DS record process. Avoid a DNSSEC mismatch during any DNS migration.
- Use WHOIS privacy/redaction where supported; keep legal registrant
  information accurate.
- Restrict DNS zone access by least privilege; require approval for nameserver,
  MX, SPF, DKIM, DMARC, A/CNAME, and certificate-challenge changes.
- Protect Vercel, Render, GitHub, Atlas, Cloudinary, and Resend with MFA and
  least-privilege access. Review account access periodically.
- Maintain a record inventory, owner, expiry date, renewal owner, and tested
  recovery contact in an approved password/asset manager, not Git.

The public transfer-prohibited status is observed, but no MFA, auto-renewal,
privacy, recovery, or DNS permission setting was checked for this project.

