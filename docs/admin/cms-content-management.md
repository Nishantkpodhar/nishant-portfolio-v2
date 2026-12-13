# CMS content management

The Admin exposes Overview, Website visitors, About, Skills, Experience,
Projects, Messages, Settings, and Media Library. There is no User/Profile
management module.

## Common publishing workflow

- Create operations on publishable resources create `draft` records; the
  client cannot choose a status in the create payload.
- Publish, republish, unpublish, archive, and restore-to-draft are explicit
  backend transitions. The Admin asks for confirmation before destructive or
  publishing actions.
- Editing published content stages the changed fields in `pendingChanges`.
  They remain private until the operator explicitly republishes. Public APIs
  select only `status: published`.
- Inputs are validated by strict Zod schemas and Mongoose schemas. Local
  forms require all five locales (`en`, `hi`, `de`, `fr`, `es`) with one
  translation each for localized records.
- Admin reads/writes use the same-origin BFF and the backend's authenticated,
  origin-checked `/api/v1/admin/*` routes. Direct database editing bypasses
  these rules and is not an operating procedure.

## Modules and actual supported fields

| Module | Operations | Actual contract and limitations |
| --- | --- | --- |
| About | Read, create, update, publish/unpublish/archive, delete | Localized profile, hero, and section content; unique slug. |
| Skills | Read, create, update, publish/unpublish/archive, delete | Localized title, description, tags, icon, and order. No category or proficiency fields exist. |
| Experience | Read, create, update, publish/unpublish/archive, delete | Localized title, subtitle, description, metadata, tags, contributions, and order. Dates/current-employment fields are not structured; use existing metadata conventions. |
| Projects | Read, create, update, publish/unpublish/archive, delete | Localized title, description, tags, image/alt text, icon, badge, metadata, actions/links, contributions, and order. There is no `featured` field. |
| Settings | Read, create, update, publish/unpublish/archive, delete | The BFF restricts the settings record to `portfolio-ui`, which stores localized navigation, section configuration, contact section, and footer. It does not configure domains or SEO metadata. |
| Messages | Read/list, status update, delete | Created by the public contact workflow. Statuses: `new`, `unread`, `read`, `replied`, `archived`. No public integration of message contents. |
| Media | List/read, upload, update localized alt text, publish/archive, delete | Uses signed Cloudinary uploads; deletion is blocked while referenced. |
| Analytics | Read overview only | No create/update/delete Admin operation. Public consented events populate it. |

## Public integration and cache behavior

The path is Admin → same-origin BFF → authenticated Backend → MongoDB.
Public Portfolio reads use Portfolio server routes → public Backend APIs →
MongoDB. Public endpoints return only published About, Skills, Experience,
Projects, and the `portfolio-ui` Settings record. Drafts, archived items,
publication fields, and MongoDB metadata are not projected to the public
response. Each locale must have exactly one matching translation; the API
returns an error for missing/duplicate translations rather than silently
falling back.

Backend Admin/auth and Portfolio API routes send `Cache-Control: no-store`.
Portfolio backend fetches use `cache: "no-store"` and RTK Query uses
`keepUnusedDataFor: 0` with refetch-on-mount. There is no tag-based Next.js
revalidation mechanism. A published change appears on a new/refetched public
request; an already-open browser may need to reload. These behaviors have not
been verified against a live deployment.

## Safety

Never delete or overwrite existing production content during testing. Use
approved disposable staging records, verify public output, and remove test
records only with explicit approval. Production CRUD and persistence have not
been tested.

