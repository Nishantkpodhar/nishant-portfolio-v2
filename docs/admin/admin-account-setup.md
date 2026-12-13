# Admin account setup

## Account model

The backend provisions one initial administrator through
`npm run backend:admin:create`. It prompts for the exact word `CREATE`, then
email/display name, then a hidden password and hidden confirmation. The
password is hashed with bcrypt cost 12. The script verifies persistence and
does not print the password or hash.

The account is created as `status: active` and `bootstrapAdmin: true`. The
User email and bootstrap-admin indexes enforce unique identities and at most
one bootstrap administrator. Provisioning refuses to create an account when
**any** User document already exists. It does not update or overwrite an
existing account.

## Required operator procedure

This procedure must only be run by an authorized operator against a
verified, approved database. It was not run for Phase 5 because no production
database target or credentials are available.

1. In the approved one-off backend environment, set `MONGODB_URI` and
   explicitly set `MONGODB_DB_NAME` to the verified database. Keep both in
   the platform's secret mechanism, not in command history or this document.
2. Run the read-only diagnostics and confirm the selected database and
   collection/index state:

   ```sh
   npm run backend:db:check
   npm run backend:admin:status
   ```

   `admin:status` reports collection availability and active account count,
   not account identities. A zero active count is **not** proof that no
   disabled User exists. Before provisioning, an authorized read-only check
   must confirm the total `users` collection count is zero. If any User
   document exists, stop; do not run the creation script.
3. Confirm required schema indexes have been applied through the separately
   approved database-index process. Do not run index apply or seed here without
   a reviewed database plan.
4. In a private interactive terminal with password echo disabled, run:

   ```sh
   npm run backend:admin:create
   ```

5. Type `CREATE` exactly. Supply the authorized administrator's email and
   display name. Use a unique random password of at least 12 characters, at
   most 128 characters, and at most 72 UTF-8 bytes. Do not paste it into a
   shell command, environment variable, chat, ticket, or transcript.
6. Verify only the non-secret result and account status. Authenticate through
   the approved Admin URL. Never include the password or token in test logs.

The script requires `AUTH_ACCESS_TOKEN_SECRET`, `MONGODB_URI`, and an
interactive TTY. It disconnects after the operation and prints a safe error
instead of MongoDB connection details. Production target verification and
explicit operator approval are still required.

## Existing or disabled administrator

- If an account already exists, do not run `admin:create`. Its duplicate guard
  is intentional.
- For local development recovery, run
  `npm run backend:admin:password-reset`. It requires `NODE_ENV=development`,
  an explicitly configured `MONGODB_DB_NAME`, an interactive terminal, and
  typed confirmation containing that database name and the existing Admin
  email. It changes only the password hash and password-change timestamp, then
  revokes the account's active sessions. It does not enable a disabled account
  or delete/recreate any user. Verify that `MONGODB_URI` points to the intended
  local development database before running it; production mode is refused.
- `npm run backend:admin:disable -- --email <authorized-email>` is a
  destructive account/session write. It asks for the email as confirmation,
  disables that account, and revokes its sessions. Use only after approval and
  confirmation of the exact database and account.
- There is no password-reset UI or production password-recovery workflow in
  this repository. Do not run the local recovery command in production or
  update password hashes directly. Establish an approved recovery procedure
  before production activation.
- There is no re-enable command. Do not disable the only administrator without
  a separately verified recovery path.

No default credentials or production account status are known.

