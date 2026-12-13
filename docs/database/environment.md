# Database Environment Configuration

## Variables

| Variable | Development | Production |
|---|---|---|
| `MONGODB_URI` | Optional. Leave blank for database-free development, or use an isolated local/test database. | Required. Store only as a Backend service secret. |
| `MONGODB_DB_NAME` | Optional for app connections; the example uses `nishant_portfolio`. | Set explicitly to the intended database. Index and seed apply commands require it and require an exact `--confirm-database` match. |
| `NODE_ENV` | `development` or `test`. | `production`. |

`MONGODB_URI` accepts `mongodb://` and `mongodb+srv://` connection strings.
Use the Atlas-provided Node.js driver URI; URL-encode reserved characters in
database-user credentials. If both the URI path and `MONGODB_DB_NAME` specify
a database, the explicit `MONGODB_DB_NAME` option takes precedence.

Do not introduce a second alias such as `MONGODB_DATABASE`; the supported
variable is `MONGODB_DB_NAME`.

## Connection behavior

- Production sets `tls: true`, disables Mongoose automatic collection and
  index creation, and uses 30-second connection and server-selection
  timeouts.
- Development and test retain Mongoose automatic collection/index setup for
  local convenience. Read-only validation and seed dry-run explicitly disable
  those automatic behaviors for their process.
- No pool-size override is set. Keep the driver's defaults until Atlas
  connection counts, wait/checkout behavior, and application concurrency
  provide evidence for tuning.
- MongoDB connection event logs do not include the URI or raw error message.
  CLI tools report safe error categories or error types.
- Without `MONGODB_URI`, development can start without persistence. Production
  configuration rejects a missing URI.

## Secret handling

- Put the connection URI in the Backend runtime's secret store, not in a
  browser-facing variable or deployment build argument.
- Local `.env` files are ignored by Git; `.env.example` is the placeholder
  template. Never replace its blank URI with a credential.
- Avoid printing environment variables or passing credentials inline in
  commands. Use the Atlas user/connection flow and the hosting provider's
  secret UI.
- If a URI is accidentally exposed, rotate the database-user credential,
  replace the Backend secret, and review Atlas activity/access records.

The checked-in [Backend `.env.example`](../../apps/backend/.env.example)
contains the supported names and no live connection string. No ignored `.env`
file was read during this work.
