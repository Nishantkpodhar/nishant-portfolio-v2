# Media architecture — Phase 7

## Components and trust boundaries

- `apps/backend` owns Cloudinary configuration and signing, verifies completed
  assets, persists media metadata through Mongoose, validates content image
  references, and enforces safe deletion.
- `apps/admin` requests a short-lived signature through its same-origin
  server-side BFF, transfers file bytes directly to Cloudinary, and submits
  only the signed upload intent plus five-locale alt text for confirmation.
- Cloudinary's API secret and MongoDB remain backend-only. The Cloudinary
  public API key and short-lived upload signature are necessarily sent to the
  browser for direct signed uploads. The Admin BFF never receives file bytes.
- Admin media API mutations require the Phase 6 authenticated active-admin
  session and backend Origin protection. Public portfolio routes remain
  read-only and do not expose a Media collection endpoint.

## Configuration and file constraints

Configure these backend variables in local ignored `.env` or deployment
secret management:

| Variable | Purpose |
|---|---|
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | Public API key used for signed upload. |
| `CLOUDINARY_API_SECRET` | Backend-only signing/management secret. |
| `CLOUDINARY_FOLDER` | Restricted folder, default `portfolio-media`. |

Create a Cloudinary account, retrieve its cloud name and API credentials from
the account dashboard, and set the folder intended for portfolio assets.
Production should use a dedicated account/API key and keep its API secret in
backend secret management only.

Cloudinary is resolved when media functionality is invoked; unrelated health,
version, auth, and content routes do not need Cloudinary configuration. The
backend accepts JPEG (`.jpg`/`.jpeg`), PNG (`.png`), WebP (`.webp`) up to
10 MiB, and PDF (`.pdf`) up to 20 MiB. Extension and declared MIME type must
match. The backend verifies the actual Cloudinary byte count and format.

## Upload lifecycle

1. Authenticated Admin requests
   `POST /api/v1/admin/media/upload-signature` with filename, MIME type, and
   size. The backend validates input and generates a UUID-based public ID,
   resource type, configured folder, allowed formats, timestamp, and
   Cloudinary signature. It also issues a short-lived HS256 upload intent
   bound to the exact expected values.
2. The browser uploads directly to Cloudinary using only the signed fields and
   public API key. It reports progress but does not choose the final metadata.
3. Admin calls `POST /api/v1/admin/media/confirm-upload` with the signed intent
   and localized alt text. The backend revalidates the token and retrieves
   Cloudinary asset metadata server-to-server by the generated public ID.
4. The backend verifies asset ID, public ID, folder, resource type, HTTPS
   Cloudinary URL, format, exact byte size, upload time, and image dimensions.
   Only then does it persist metadata. Duplicate confirmation for the same
   verified asset is idempotent.
5. On mismatched metadata, the backend attempts to destroy the generated
   asset and stores no Media record. Cleanup failures are logged by error type
   and surfaced as a safe API error.

The Media record contains filename, HTTPS URL, MIME type, byte size,
dimensions where applicable, Cloudinary asset ID/public ID, format, resource
type (`image` or `raw`), upload timestamp, five localized alt-text values, and
Mongoose created/updated timestamps. Sparse unique indexes on asset ID and
public ID support idempotency and legacy compatibility.

## Listing, references, and deletion policy

The authenticated Media API supports paginated listing, filename/MIME search,
`image|raw` type filtering, detail retrieval, and localized alt-text updates.
The Admin Library shows previews, document details, upload progress, empty and
error states, and a destructive-action confirmation dialog.

Project image URLs use the existing `translations.<locale>.image` field.
About cards use the existing
`translations.<locale>.section.items[].image` field. Settings images are
checked in contact items. No content schema fields were invented. Create and
update operations for About, Projects, and Settings require image URLs to
exist in Media metadata. Published updates remain in `pendingChanges`; media
selection never publishes automatically.

Deletion scans About, Project, and Settings translations and their staged
changes for the URL or public ID. Any reference—draft, staged, or published—
blocks deletion. Otherwise, Cloudinary is deleted before MongoDB metadata. A
remote `not found` response is treated as already removed, allowing a safe
retry if metadata deletion previously failed. A record without a verified
generated public ID is treated as legacy and cannot be remotely deleted
through this endpoint. Removing references requires an explicit content
update and publishing workflow; the media API never rewrites content.

There is no public Media endpoint. Public portfolio data includes only the
image URLs already present in published About, Project, or Settings content.
The existing published-only queries and serializers exclude drafts and staged
references. Unreferenced Media metadata itself is never returned publicly.

## Verification limits

Tests use mocked Cloudinary and repository adapters; no Cloudinary secrets or
Atlas connection are required for local test runs. Live signature acceptance,
Cloudinary folder/response behavior, MongoDB persistence/index creation, and
end-to-end Admin upload remain unverified until real deployment credentials
are configured. Configure HTTPS and review Cloudinary account access and
folder policy before production use.
