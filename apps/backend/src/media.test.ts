import assert from "node:assert/strict";
import test from "node:test";

import { resolveCloudinarySettings } from "./config/cloudinary.js";
import type { CloudinaryAsset, CloudinaryAdapter } from "./services/cloudinary.adapter.js";
import type { MediaRecord, MediaRepository } from "./services/media.repository.js";
import { createMediaService } from "./services/media.service.js";
import type { MediaServiceDependencies } from "./services/media.service.js";
import { ApiError } from "./utils/api-error.js";

const now = new Date("2026-03-01T12:00:00.000Z");
const uploadId = "01234567-89ab-4def-8123-456789abcdef";
const mediaId = "0123456789abcdef01234567";
const settings = {
  cloudName: "portfolio-test",
  apiKey: "test-api-key",
  apiSecret: "test-api-secret",
  folder: "portfolio-media",
};
const allAltText = [
  { language_id: "en", altText: "Portrait" },
  { language_id: "hi", altText: "चित्र" },
  { language_id: "de", altText: "Porträt" },
  { language_id: "fr", altText: "Portrait" },
  { language_id: "es", altText: "Retrato" },
];

function createHarness(overrides: Partial<MediaServiceDependencies> = {}) {
  let storedRecord: MediaRecord | null = null;
  let references: string[] = [];
  let asset: CloudinaryAsset = {
    assetId: "cloudinary-asset-1",
    publicId: `media-${uploadId}`,
    secureUrl: `https://res.cloudinary.com/${settings.cloudName}/image/upload/v1/media-${uploadId}.jpg`,
    format: "jpg",
    resourceType: "image",
    bytes: 1234,
    width: 120,
    height: 100,
    createdAt: now.toISOString(),
    assetFolder: settings.folder,
  };
  const destroyed: string[] = [];
  let cleanupFails = false;
  let repositoryDeleteFails = false;
  let resourceLookupFails = false;
  let signedParameters: Parameters<CloudinaryAdapter["signUpload"]>[0] | undefined;
  const cloudinary: CloudinaryAdapter = {
    signUpload: (parameters) => {
      signedParameters = parameters;
      return "signed-upload";
    },
    getResource: async () => {
      if (resourceLookupFails) {
        throw new ApiError(502, "Cloudinary asset verification failed", "CLOUDINARY_UNAVAILABLE");
      }
      return asset;
    },
    destroy: async (publicId) => {
      destroyed.push(publicId);
      if (cleanupFails) throw new Error("Remote deletion unavailable");
      return "deleted";
    },
  };
  const repository: MediaRepository = {
    findById: async () => storedRecord,
    findByAssetId: async (assetId) =>
      storedRecord?.assetId === assetId ? storedRecord : null,
    findByPublicId: async () =>
      storedRecord,
    create: async (value) => {
      const { uploadedAt, ...record } = value;
      storedRecord = {
        ...record,
        _id: mediaId,
        status: "draft",
        uploadedAt,
        createdAt: now,
        updatedAt: now,
      };
      return storedRecord;
    },
    findContentReferences: async () => references,
    deleteById: async () => {
      if (repositoryDeleteFails) throw new Error("Database delete unavailable");
      storedRecord = null;
      return true;
    },
  };
  const service = createMediaService({
    settings,
    signingSecret: "a".repeat(48),
    cloudinary,
    repository,
    databaseReady: () => true,
    now: () => now,
    createId: () => uploadId,
    ...overrides,
  });
  return {
    service,
    setAsset(value: CloudinaryAsset) {
      asset = value;
    },
    setReferences(value: string[]) {
      references = value;
    },
    setCleanupFails(value: boolean) {
      cleanupFails = value;
    },
    setRepositoryDeleteFails(value: boolean) {
      repositoryDeleteFails = value;
    },
    setResourceLookupFails(value: boolean) {
      resourceLookupFails = value;
    },
    getStoredRecord: () => storedRecord,
    getSignedParameters: () => signedParameters,
    destroyed,
  };
}

async function uploadSignature(service: ReturnType<typeof createHarness>["service"]) {
  return service.createUploadSignature({
    filename: "portrait.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 1234,
  });
}

test("Cloudinary configuration remains optional until media is requested", () => {
  assert.throws(
    () => resolveCloudinarySettings({
      CLOUDINARY_CLOUD_NAME: undefined,
      CLOUDINARY_API_KEY: undefined,
      CLOUDINARY_API_SECRET: undefined,
      CLOUDINARY_FOLDER: "portfolio-media",
    }),
    (error: unknown) => error instanceof ApiError && error.code === "CLOUDINARY_UNAVAILABLE",
  );
  assert.deepEqual(
    resolveCloudinarySettings({
      CLOUDINARY_CLOUD_NAME: settings.cloudName,
      CLOUDINARY_API_KEY: settings.apiKey,
      CLOUDINARY_API_SECRET: settings.apiSecret,
      CLOUDINARY_FOLDER: settings.folder,
    }),
    settings,
  );
  assert.throws(
    () => resolveCloudinarySettings({
      CLOUDINARY_CLOUD_NAME: "invalid/cloud",
      CLOUDINARY_API_KEY: settings.apiKey,
      CLOUDINARY_API_SECRET: settings.apiSecret,
      CLOUDINARY_FOLDER: settings.folder,
    }),
    (error: unknown) => error instanceof ApiError && error.code === "CLOUDINARY_UNAVAILABLE",
  );
});

test("upload signature enforces MIME/extension pairing and per-type byte limits", async () => {
  const harness = createHarness();
  const signature = await uploadSignature(harness.service);
  assert.equal(signature.publicId, `media-${uploadId}`);
  assert.equal(signature.folder, settings.folder);
  assert.equal(signature.resourceType, "image");
  assert.equal(signature.overwrite, false);
  assert.deepEqual(signature.allowedFormats, ["jpg", "jpeg"]);
  assert.equal(harness.getSignedParameters()?.public_id, `media-${uploadId}`);
  assert.equal(harness.getSignedParameters()?.folder, settings.folder);
  assert.equal(harness.getSignedParameters()?.overwrite, false);

  await assert.rejects(
    harness.service.createUploadSignature({
      filename: "portrait.png",
      mimeType: "image/jpeg",
      sizeBytes: 1234,
    }),
    (error: unknown) => error instanceof ApiError && error.code === "INVALID_MEDIA_TYPE",
  );
  await assert.rejects(
    harness.service.createUploadSignature({
      filename: "portrait.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 10 * 1024 * 1024 + 1,
    }),
    (error: unknown) => error instanceof ApiError && error.code === "FILE_TOO_LARGE",
  );
});

test("upload confirmation verifies authoritative Cloudinary metadata and is idempotent", async () => {
  const harness = createHarness();
  const signature = await uploadSignature(harness.service);
  const confirmation = { uploadIntent: signature.uploadIntent, altText: allAltText };

  const created = await harness.service.confirmUpload(confirmation);
  const repeated = await harness.service.confirmUpload(confirmation);

  assert.equal(created.assetId, "cloudinary-asset-1");
  assert.equal(created.publicId, `media-${uploadId}`);
  assert.equal(created.url, `https://res.cloudinary.com/${settings.cloudName}/image/upload/v1/media-${uploadId}.jpg`);
  assert.deepEqual(created.altText, allAltText);
  assert.equal(repeated._id, created._id);
  assert.equal(harness.getStoredRecord()?._id, mediaId);
});

test("mismatched Cloudinary assets are removed and never persisted", async () => {
  const harness = createHarness();
  const signature = await uploadSignature(harness.service);
  harness.setAsset({
    assetId: "forged-asset",
    publicId: `media-${uploadId}`,
    secureUrl: `https://res.cloudinary.com/${settings.cloudName}/image/upload/v1/media-${uploadId}.jpg`,
    format: "jpg",
    resourceType: "image",
    bytes: 9999,
    width: 120,
    height: 100,
    createdAt: now.toISOString(),
    assetFolder: settings.folder,
  });

  await assert.rejects(
    harness.service.confirmUpload({ uploadIntent: signature.uploadIntent, altText: allAltText }),
    (error: unknown) => error instanceof ApiError && error.code === "UPLOAD_VERIFICATION_FAILED",
  );
  assert.deepEqual(harness.destroyed, [`media-${uploadId}`]);
  assert.equal(harness.getStoredRecord(), null);
});

test("Cloudinary lookup failures do not persist media metadata", async () => {
  const harness = createHarness();
  const signature = await uploadSignature(harness.service);
  harness.setResourceLookupFails(true);

  await assert.rejects(
    harness.service.confirmUpload({ uploadIntent: signature.uploadIntent, altText: allAltText }),
    (error: unknown) => error instanceof ApiError && error.code === "CLOUDINARY_UNAVAILABLE",
  );
  assert.equal(harness.getStoredRecord(), null);
});

test("referenced media cannot be deleted", async () => {
  const harness = createHarness();
  const signature = await uploadSignature(harness.service);
  await harness.service.confirmUpload({ uploadIntent: signature.uploadIntent, altText: allAltText });
  harness.setReferences(["projects"]);

  await assert.rejects(
    harness.service.deleteMedia(mediaId),
    (error: unknown) => error instanceof ApiError && error.code === "MEDIA_IN_USE",
  );
  assert.deepEqual(harness.destroyed, []);
  assert.equal(harness.getStoredRecord()?._id, mediaId);
});

test("media deletion retries safely after remote deletion and metadata failure", async () => {
  const harness = createHarness();
  const signature = await uploadSignature(harness.service);
  await harness.service.confirmUpload({ uploadIntent: signature.uploadIntent, altText: allAltText });
  harness.setRepositoryDeleteFails(true);

  await assert.rejects(
    harness.service.deleteMedia(mediaId),
    (error: unknown) => error instanceof ApiError && error.code === "MEDIA_METADATA_DELETE_FAILED",
  );
  harness.setRepositoryDeleteFails(false);
  await harness.service.deleteMedia(mediaId);
  assert.deepEqual(harness.destroyed, [`media-${uploadId}`, `media-${uploadId}`]);
  assert.equal(harness.getStoredRecord(), null);
});

test("failure to clean up an unverified upload is reported", async () => {
  const harness = createHarness();
  const signature = await uploadSignature(harness.service);
  harness.setCleanupFails(true);
  harness.setAsset({
    assetId: "forged-asset",
    publicId: `media-${uploadId}`,
    secureUrl: `https://res.cloudinary.com/${settings.cloudName}/image/upload/v1/media-${uploadId}.jpg`,
    format: "jpg",
    resourceType: "image",
    bytes: 9999,
    width: 120,
    height: 100,
    createdAt: now.toISOString(),
    assetFolder: settings.folder,
  });

  await assert.rejects(
    harness.service.confirmUpload({ uploadIntent: signature.uploadIntent, altText: allAltText }),
    (error: unknown) => error instanceof ApiError && error.code === "MEDIA_CLEANUP_FAILED",
  );
});
