# Cloudinary setup

**Status: IMPLEMENTED IN SOURCE; NOT CONFIGURED OR LIVE-TESTED.** The backend
uses signed direct uploads and verifies Cloudinary's authoritative asset
metadata before saving a Media record. No Cloudinary account, plan,
credentials, asset, or public URL was inspected.

## Backend-only variables

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER` (defaults to `portfolio-media`)
- `AUTH_ACCESS_TOKEN_SECRET` (signs short-lived upload intent)

Set these only in the Backend's secret manager. The API secret must never be
sent to Vercel frontend variables, a browser bundle, Git, chat, or logs.

## Existing upload contract

- Signed upload intent expires after 10 minutes.
- JPEG, PNG, and WebP are accepted up to 10 MiB.
- PDF is accepted up to 20 MiB.
- MIME/extension pairing, metadata, folder, public ID, resource type, size,
  timestamp, and HTTPS URL are validated server-side.
- A confirmed upload stores localized alt text for `en`, `hi`, `de`, `fr`,
  and `es`. Content image references must point to registered media.
- Deletion is confirmed and rejected when referenced by draft, staged, or
  published content.
- Configuration is optional until a media operation is requested.

## Approved staging verification

After an owner configures the service, test signed upload, expiry, limits,
invalid MIME/extension, metadata verification, localized alt text, listing,
public rendering, referenced-asset protection, and an explicitly approved
test-asset deletion. Do not delete existing production media.

Source search found no separate responsive transformation URL builder or
Cloudinary-specific optimization profile. Test actual image delivery and
optimization before claiming it. Cloudinary's current pricing page lists a
free Image/Video plan with 25 monthly credits; paid plans are not approved.
Actual credits needed depend on storage, transformations, and delivery.

Official pricing: [Cloudinary plans](https://cloudinary.com/pricing).

