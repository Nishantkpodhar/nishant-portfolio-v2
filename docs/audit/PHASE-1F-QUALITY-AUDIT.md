# Phase 1F — Build, Test, and Quality Audit

**Final verification:** 2026-12-13, after the Mongoose/driver remediation.

## Script availability

The root `package.json` provides Portfolio-oriented dev/build/start/lint/
typecheck commands, plus separate Backend and Admin scripts. Each workspace
defines its own tests. There is no root test-all script and no E2E script or
runner. The tests were run using the actual workspace scripts, without
inventing missing commands.

## Results

| Check | Portfolio | Admin | Backend |
|---|---:|---:|---:|
| Unit/API tests | PASS — 16/16 | PASS — 38/38 | PASS — 55/55 |
| TypeScript typecheck | PASS | PASS | PASS |
| ESLint | PASS | PASS | PASS |
| Production build | PASS | PASS | PASS |

Total: **109 passing tests, 0 failures**. Production builds were run
independently for each workspace. The workspace dependency audit passed with
zero vulnerabilities after the Backend dependency remediation.

## Upgrade compatibility result

The Mongoose 9 migration initially exposed removed `FilterQuery` exports and
type inference differences in the publication schema hook. These were
resolved using `QueryFilter` and an explicit `HydratedDocument<T>` hook type.
`findOneAndUpdate` result selection now uses `returnDocument: "after"`.
Mongoose model tests use asynchronous `validate()` rather than deprecated
`validateSync()`. All Backend tests, typecheck, lint, and build pass after
these changes.

The install emitted warnings that lifecycle scripts for `esbuild`, `fsevents`,
`@parcel/watcher`, and `@swc/core` were blocked by npm's install-script
approval policy. Builds passed without approving those scripts.

## Not run / limitations

- No live MongoDB integration, database diagnostic, seed apply, or admin
  account operation was run.
- No Cloudinary or Resend credentials were used.
- No browser E2E, Lighthouse, or production smoke test was run.
- No test coverage threshold is configured.
- No CI workflow exists to make these checks automatic.

No test failure remains from the final local workspace validation.
