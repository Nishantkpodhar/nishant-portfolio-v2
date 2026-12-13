# SSL and HTTPS configuration

**Status: PARTIALLY VERIFIED — the existing public website has valid HTTPS;
the Portfolio, Admin, and API hosting certificates are not configured.**
The check below applies to the current Graphy SSL site, not a verified
Portfolio deployment.

## Current public website check (2026-12-14)

- `https://kumarnishant.com/` redirects once to
  `https://www.kumarnishant.com/`; the final GET returned HTTP 200.
- Curl TLS verification succeeded for the public site.
- The `www` certificate subject is `CN=www.kumarnishant.com`, issued by
  Let's Encrypt YE1; validity is 2026-11-18 12:53:25 GMT through
  2027-02-16 12:53:24 GMT.
- Public DNS points `www` to `graphyssl.com`; this certificate/site is not
  evidence of Vercel configuration for this repository.
- `admin.kumarnishant.com` and `api.kumarnishant.com` currently return
  NXDOMAIN; no certificate can be validated for either host.

The owner selected replacing the existing website after deployment targets are
ready. No DNS edit has been authorized for execution before the full zone and
exact change plan are reviewed.

## Provider behavior

- Vercel issues managed TLS after a domain is correctly assigned and DNS
  verifies. It redirects HTTP to HTTPS on configured domains.
- Render automatically creates/renews TLS for verified custom domains and
  documents HTTP-to-HTTPS redirects.
- Neither provider account, hostname, certificate, redirect, or renewal state
  has been checked.

## Verification checklist

For `www.kumarnishant.com`, `admin.kumarnishant.com`, and
`api.kumarnishant.com` independently after their provider setup:

1. Confirm DNS resolves to the intended Vercel/Render service.
2. Confirm provider dashboard marks the hostname configured and certificate
   valid.
3. Visit the HTTPS URL in a browser and confirm no warning/mixed-content
   errors.
4. Verify certificate hostname/SAN, issuer, chain, and expiry.
5. Verify an HTTP request redirects to the intended HTTPS hostname and that
   apex/www canonical redirects do not loop.
6. Confirm cookies on Admin are `Secure`, `HttpOnly`, `SameSite=Lax`, and
   host-only, with their expected paths.
7. Verify the API liveness/readiness routes over HTTPS.

Example read-only checks after hostnames exist:

```sh
curl -sS -D - -o /dev/null http://www.kumarnishant.com/
curl -sS -D - -o /dev/null https://www.kumarnishant.com/
openssl s_client -connect www.kumarnishant.com:443 -servername www.kumarnishant.com </dev/null
```

Do not enable HSTS preload until every affected subdomain has verified HTTPS
and the domain owner approves the permanent browser policy. The backend uses
Helmet's HSTS behavior in production; this does not prove provider TLS is
valid. Admin auth cookies are Secure in production and will not be sent over
HTTP.

The current public site passes its TLS check; no SSL success is claimed for
the Portfolio, Admin, or API applications. See the [Phase 6
report](../audit/PHASE-6-DOMAIN-CONFIGURATION-REPORT.md).

