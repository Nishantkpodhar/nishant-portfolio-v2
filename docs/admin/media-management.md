# Media management

**Cloudinary is not configured or verified in a live environment.** The
backend configuration is optional until a media operation is requested.

## Required backend variables

Configure these only in the backend's secret manager:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER` (defaults to `portfolio-media`)
- `AUTH_ACCESS_TOKEN_SECRET` (signs short-lived upload intents)

Never place `CLOUDINARY_API_SECRET` in the Admin/Portfolio environment or a
`NEXT_PUBLIC_*` variable. The Cloudinary API key is public upload metadata;
the API secret remains backend-only.

## Existing upload workflow

1. Sign in to the Admin and open **Media library**.
2. Select a non-sensitive JPEG, PNG, WebP image (maximum 10 MiB) or PDF
   (maximum 20 MiB). The browser checks MIME, filename extension, and size.
3. Enter alternative text in all five supported languages.
4. The authenticated Admin BFF requests a signature and a 10-minute signed
   upload intent from the backend.
5. The browser uploads directly to Cloudinary with a short-lived signature.
   Progress and errors are shown.
6. The backend retrieves authoritative Cloudinary metadata, verifies file
   format, size, folder, public ID, resource type, time, and HTTPS URL, then
   stores the media record. A mismatched upload is rejected and cleanup is
   attempted.
7. Select registered Media Library URLs for About/Project/Settings image
   references. The backend rejects unknown references.

Deletion requires a UI confirmation. The backend rejects unsafe legacy
records and media referenced by draft, staged, or published content. Never
delete production media during testing.

## Live verification

No Cloudinary credentials or provider calls were made. Before activation,
test signed upload, file limits, invalid formats, progress/error handling,
confirmation, listing, alt text, public rendering, reference protection, and
deletion using an approved non-sensitive sample asset in staging. Do not use
or remove existing production assets.

