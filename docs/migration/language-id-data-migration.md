# Language-ID CMS Data Migration

## Status and safety

The Backend, Admin, and Portfolio now use `language_id` to address localized
content. Local seed data has been transformed and validated, and a read-only
dry run was completed against the local MongoDB database `nishant_portfolio`.
The report contains 19 planned inserts, zero unchanged records, and zero
conflicts. The user approved the exact insert-only operation, which has now
completed and been verified.

The prior database named `portfolio` is separate and has not been read or
changed by this migration. `nishant_portfolio` now contains the nine
application collections and all 15 schema-declared indexes.

## Storage and API contract

Localized database documents use an array, not an object keyed by locale:

```json
{
  "translations": [
    { "language_id": "en", "title": "Example" },
    { "language_id": "hi", "title": "उदाहरण" },
    { "language_id": "de", "title": "Beispiel" },
    { "language_id": "fr", "title": "Exemple" },
    { "language_id": "es", "title": "Ejemplo" }
  ]
}
```

`About`, `Skill`, `Experience`, `Project`, `Setting`, and localized Media
alt-text records require exactly one entry for each supported ID:
`en`, `hi`, `de`, `fr`, and `es`. Backend Mongoose and Zod validation rejects
missing, duplicate, or unsupported IDs. The `Message` model uses one scalar
`language_id` because each contact submission has a single source language.

Public Backend routes accept `?language_id=<id>` and serialize the chosen
translation with its `language_id`. A missing or ambiguous translation
returns a safe validation error; it never falls back to English. Admin forms,
media alt text, ContentEditor staging, and the Portfolio BFF use the same
contract. Draft and `pendingChanges` behavior is unchanged.

## JSON inventory

The authored project JSON inventory contains 15 files. Generated `.next`
manifests, `node_modules`, and other build artifacts are not data sources.

### CMS seed source and source schema

- `apps/portfolio/src/data/portfolio.mock.json` — the single CMS seed input.
- `apps/portfolio/src/data/portfolio.schema.json` — validates the input
  fixture's structure.

These are intentionally retained in their original locale-keyed input shape.
The fixture represents complete localized portfolio page compositions,
whereas MongoDB stores normalized CMS records with typed `translations`
arrays. `seed-content.ts` validates and maps each fixture locale into the
database shape. The fixture is not imported by the public Portfolio runtime.

### UI message data

- `apps/portfolio/src/messages/de.json`
- `apps/portfolio/src/messages/en.json`
- `apps/portfolio/src/messages/es.json`
- `apps/portfolio/src/messages/fr.json`
- `apps/portfolio/src/messages/hi.json`

These are next-intl interface strings, not CMS records. Their file names are
locale identifiers required by the localized routing/message loader; they are
not part of the database contract and remain unchanged.

### Workspace/configuration JSON

- `package.json`
- `package-lock.json`
- `apps/admin/package.json`
- `apps/admin/tsconfig.json`
- `apps/backend/package.json`
- `apps/backend/tsconfig.json`
- `apps/portfolio/package.json`
- `apps/portfolio/tsconfig.json`

These manifests and compiler configuration files are not CMS data. No
dependencies or package versions were changed for this migration.

## Source-to-record mapping and dry-run report

The seed builder reads only `portfolio.mock.json`, validates all five source
languages and matching card IDs, and creates these draft records:

| Model | Records | Translation entries |
|---|---:|---:|
| About | 1 | 5 |
| Skills | 7 | 35 |
| Experiences | 5 | 25 |
| Projects | 5 | 25 |
| Settings | 1 | 5 |
| **Total** | **19** | **95** |

It preserves the source content and localized values; creates no Message,
Media, User, or AuthSession records; and does not publish content. Slugs and
setting keys remain the stable insert-only identities.

Executed:

```sh
npm run backend:seed -- --dry-run
npm run backend:db:check
```

The dry-run result for `nishant_portfolio` was:

```json
{
  "mode": "dry-run",
  "database": "nishant_portfolio",
  "counts": {
    "records": 19,
    "insert": 19,
    "unchanged": 0,
    "conflicts": 0
  }
}
```

The second command connected read-only and reported all nine application
collections as not initialized. It exited with status 1 because missing
collections/indexes are reported as incomplete; this is the expected state
before apply. The dry-run disables Mongoose auto-create and
auto-index, uses database reads for conflict detection, and performs no
inserts, updates, collection creation, or index creation.

## Apply safeguards

After the user reviewed the report and explicitly approved, this exact command
was run:

```sh
npm run backend:seed -- --apply
```

It first compares all stable identifiers with the database again. Any conflict
stops the entire seed before writes. For a conflict-free plan it initializes
all nine registered model collections and 15 schema-declared indexes, then
uses `$setOnInsert` only for records classified as missing. Existing documents
are never updated or deleted. New content remains `draft`; publication
requires a separate Admin action.

The apply result was 19 inserted, 0 unchanged, and 0 conflicts. It did not
update or delete records, publish content, or create User, Message, Media, or
AuthSession documents. No production, Atlas, Cloudinary, email, deployment, or
source-project operation is part of this migration.

## Post-apply verification

`npm run backend:db:check` passed against `nishant_portfolio`: all nine models
were registered and all schema-declared indexes matched the database.
`mongosh` read-only counts verified 1 About, 7 Skills, 5 Experiences,
5 Projects, and 1 Setting (19 total). All records are drafts. Every record
has exactly five unique supported language IDs; 95 translation entries were
verified with zero invalid records.

The compiled Backend was started temporarily against the target database.
Health and version returned HTTP 200. All five public resources (About,
Skills, Experiences, Projects, Settings) returned HTTP 200 for each supported
`language_id`; no draft records appeared. The Portfolio BFF returned
`{ "data": null, "source": "backend" }` for all five IDs, and `/en`, `/hi`,
`/de`, `/fr`, and `/es` rendered with the matching HTML `lang`. Temporary
services were stopped after verification.

## Validation completed

- Backend: 37 tests, typecheck, lint, and production build passed.
- Admin: 36 tests, typecheck, lint, and production build passed.
- Portfolio: 13 tests, typecheck, lint, and production build passed.
- Local MongoDB apply, collection/index verification, document counts, draft
  states, and translation-array integrity passed.
- All five language IDs are covered by Backend and Portfolio tests. No content
  was published; public live API smoke checks therefore must return no drafts.
- Live authenticated Admin workflows were not run because no local signing
  secret or admin account is configured. Live Cloudinary operations also
  remain unverified; no Cloudinary credentials were configured.
- No dependency or package-lock changes were made for the data-contract
  migration.
