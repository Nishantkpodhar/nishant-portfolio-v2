# Resend email setup

**Status: OPTIONAL INTEGRATION EXISTS IN SOURCE; NOT CONFIGURED OR LIVE-TESTED.**
No Resend account, API key, domain, DNS record, sender, recipient, or delivery
event was inspected. No email was sent.

## Repository behavior

The Portfolio server route persists a validated contact message through the
Backend before attempting an optional Resend notification. It uses
`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`, all on the
Portfolio server. If any are absent, contact persistence still succeeds
without sending email. If delivery fails after persistence, the server logs
only an error type and does not present a false persistence failure.

The notification uses the configured From/To, sets Reply-To to the sender's
submitted email, and escapes user fields in the HTML body. The email HTML is
currently constructed inline; no separate template system was found.

The Backend persists a message idempotently when a valid idempotency key is
reused. The Portfolio route generates a key when the caller provides none.
Separate idempotency for the Resend send is not implemented/verified; retries
can send duplicate notifications. Do not retry an uncertain real submission
or use a real contact for tests.

## Safe activation

1. Create/authorize a Resend project and verify an owner-controlled sending
   domain. Prefer an approved mail subdomain to isolate sending reputation.
2. Enter the key and sender/recipient into the Portfolio Production secret
   manager. Never expose the key as `NEXT_PUBLIC_*`.
3. Add only the exact SPF/DKIM/verification records provided by Resend. Add
   DMARC according to the owner's mail policy. Do not invent values or replace
   existing SPF/MX/TXT/DKIM records.
4. Wait for Resend domain verification and confirm the From address.
5. In isolated staging, submit one disposable message to an explicitly
   approved test mailbox; confirm one stored message, delivery state, sender,
   reply-to, and sanitized failures. Do not send to real customers.
6. Before enabling production notifications, decide how retries will avoid
   duplicate emails and document an operator-approved test method.

Current Resend pricing page lists Free at $0 for 3,000 emails/month with a
100/day cap and Pro at $20/month for 50,000/month. Plan/region eligibility,
sender verification, and current checkout terms must be rechecked before
activation. No paid plan was selected.

Official references: [Verified domains](https://resend.com/docs/dashboard/domains/introduction)
and [pricing](https://resend.com/pricing).

