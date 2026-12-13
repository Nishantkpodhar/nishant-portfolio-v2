# MongoDB Atlas Setup

Atlas is an external prerequisite, not a resource verified or provisioned by
this repository change. These steps are an operator guide; no Atlas account,
project, cluster, database user, or IP access-list entry was inspected or
created.

## 1. Create an isolated project and cluster

1. In Atlas, create a project dedicated to this application and environment.
   Keep development, staging, and production data isolated; do not point local
   tests or seed commands at production.
2. Create an Atlas Core cluster in a region close to the Backend host. For
   development, use an eligible low-cost tier if it meets the current feature
   and quota requirements. Do not assume a free tier is suitable for
   production: MongoDB's current cluster guidance recommends M30 or higher
   for production. Re-check current pricing, storage, backup, connection, and
   availability limits before selecting a tier.
3. Use Atlas's default TLS configuration. Production Backend connections also
   set `tls: true`.
4. Configure backups and retention appropriate to the data. Before relying on
   backups, perform and record a restore test into an isolated database.

Official references:

- [Create an Atlas cluster](https://www.mongodb.com/docs/atlas/tutorial/create-new-cluster/)
- [Configure Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/)
- [Configure the Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
- [MongoDB connection strings](https://www.mongodb.com/docs/manual/reference/connection-string/)

## 2. Add database users with limited scope

Atlas application database users are distinct from Atlas console users.

- Use a separate database identity per environment and rotate its credential
  if it is exposed or no longer needed.
- Grant access only to the `nishant_portfolio` database. A database-scoped
  `readWrite` role is the straightforward application role; never grant
  project-owner, `readWriteAnyDatabase`, or global administrative access to
  the Backend.
- Keep operational account access separate from application access when the
  deployment can support it. A read-only validation identity is preferable
  for `db:check`; the index-apply command needs permission to inspect indexes
  and create indexes, while seed apply also needs insert/write access.
- Do not put database-user credentials in source files, browser variables,
  screenshots, tickets, or shell history.

## 3. Restrict network access

Add only the Backend's verified outbound egress IP address(es) or a supported
private-network path. Atlas access-list entries apply at the project level.
The inbound address of a web request or the Backend's trusted-proxy hop count
is not the MongoDB outbound address.

For hosted environments, confirm whether the provider supplies static
outbound IPs, and use the provider's documented egress ranges or private
connectivity where possible. Do not use `0.0.0.0/0` as a permanent setting.
For local development, add the current developer IP only when needed and
remove temporary access afterward.

## 4. Configure the Backend

From Atlas, copy the Node.js driver connection string and store it as the
server-only `MONGODB_URI` secret on the Backend service. URL-encode special
characters in the username and password. Explicitly set:

```text
MONGODB_DB_NAME=nishant_portfolio
```

The database path in the URI may also name the database; `MONGODB_DB_NAME`
overrides that path. Never expose the URI to the Portfolio or Admin browser
bundle. Do not copy it into `.env.example`.

Use the [environment guide](./environment.md) for all settings and the
[validation guide](./validation.md) for read-only connectivity and schema
checks. A successful connection alone does not establish that the database
has the expected collections, indexes, backups, or retention behavior.

## 5. Verify, monitor, and keep evidence

After applying the reviewed schema to a non-production cluster, run
`npm run backend:db:check` and inspect its output and exit status. Use
`--check-duplicates` and `--check-ttl-fields` when reviewing existing data.
Record the Atlas project/cluster identifiers, environment, database name,
date, operator, tier, network approach, backup policy, and validation status
in the team's approved operations system—never include credential values.

No Atlas status, cluster tier, IP allow list, role assignment, backup
configuration, or connection result is asserted by these instructions.
