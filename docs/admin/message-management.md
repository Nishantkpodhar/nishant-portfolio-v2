# Contact messages

## Public submission path

The public form calls the Portfolio same-origin `POST /api/contact` route.
The server validates fields and body size, then forwards to backend
`POST /api/v1/public/contact` with an idempotency key. The backend validates
the payload and persists the message before reporting success.

- Name: 1–100 characters.
- Email: valid address, maximum 254 characters.
- Subject: 1–150 characters, no line breaks/control characters.
- Message: 10–5000 characters; request body is bounded.
- Backend contact limit: 5 requests per backend-observed IP per hour.
- Public API limit: 100 requests per backend-observed IP per minute.
- There is no CAPTCHA/honeypot integration in the reviewed flow. Do not
  describe the rate limit as complete spam prevention.
- The backend requires a valid idempotency key; the Portfolio route generates
  one when the client does not supply it.

The Portfolio server may send an optional Resend notification **after**
database persistence. It uses `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and
`CONTACT_FROM_EMAIL` on the Portfolio server only. Delivery errors are logged
by error type and do not undo a persisted message. No production mail
configuration or delivery was tested.

## Admin inbox

Open **Messages** after authentication. The Admin supports list/detail,
search/filter/date range, mark read/unread, mark replied, archive, and
confirmed deletion. `new` filtering includes `new` and legacy `unread`.
Deleting a message is permanent; archive is non-destructive.

Message content is private. Do not copy it to public APIs, logs, screenshots,
or reports. Use disposable test submissions only, with an approved test
recipient if email notifications are enabled. No real messages or emails were
used in Phase 5.

