import { randomUUID } from "node:crypto";
import { basename, extname } from "node:path";
import { jwtVerify, SignJWT } from "jose";
import mongoose from "mongoose";
import { z } from "zod";

import type { CloudinarySettings } from "../config/cloudinary.js";
import type { CloudinaryAdapter, CloudinaryAsset, SignedUploadParameters } from "./cloudinary.adapter.js";
import type { CloudinaryResourceType, Media } from "../models/media.model.js";
import type { MediaRepository, MediaRecord, NewMediaRecord } from "./media.repository.js";
import { mediaUploadConfirmationSchema, mediaUploadSignatureSchema } from "../validators/media.schemas.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";

const imageMaxBytes = 10 * 1024 * 1024;
const documentMaxBytes = 20 * 1024 * 1024;
const uploadIntentTtlSeconds = 10 * 60;
const uploadIssuer = "nishant-portfolio-backend";
const uploadAudience = "cloudinary-media-upload";

const fileRules = {
  "image/jpeg": {
    extensions: [".jpg", ".jpeg"],
    formats: ["jpg", "jpeg"],
    resourceType: "image",
    maxBytes: imageMaxBytes,
  },
  "image/png": {
    extensions: [".png"],
    formats: ["png"],
    resourceType: "image",
    maxBytes: imageMaxBytes,
  },
  "image/webp": {
    extensions: [".webp"],
    formats: ["webp"],
    resourceType: "image",
    maxBytes: imageMaxBytes,
  },
  "application/pdf": {
    extensions: [".pdf"],
    formats: ["pdf"],
    resourceType: "raw",
    maxBytes: documentMaxBytes,
  },
} as const satisfies Record<
  string,
  {
    extensions: readonly string[];
    formats: readonly string[];
    resourceType: CloudinaryResourceType;
    maxBytes: number;
  }
>;

const uploadIntentPayloadSchema = z.object({
  purpose: z.literal("cloudinary-media-upload"),
  uploadId: z.uuid(),
  filename: z.string().min(1).max(255),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
  expectedSize: z.number().int().positive().max(documentMaxBytes),
  resourceType: z.enum(["image", "raw"]),
  folder: z.string().min(1).max(200),
}).passthrough();

export type UploadIntentPayload = z.infer<typeof uploadIntentPayloadSchema>;
type UploadIntentFields = Pick<
  UploadIntentPayload,
  "uploadId" | "filename" | "mimeType" | "expectedSize" | "resourceType" | "folder"
>;
export type MediaAltText = Media["altText"];

export interface MediaUploadSignature {
  uploadUrl: string;
  cloudName: string;
  apiKey: string;
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  resourceType: CloudinaryResourceType;
  allowedFormats: string[];
  overwrite: false;
  maxSizeBytes: number;
  uploadIntent: string;
}

export interface MediaServiceDependencies {
  settings: CloudinarySettings;
  signingSecret: string;
  cloudinary: CloudinaryAdapter;
  repository: MediaRepository;
  databaseReady?: () => boolean;
  now?: () => Date;
  createId?: () => string;
}

export interface MediaService {
  createUploadSignature(value: unknown): Promise<MediaUploadSignature>;
  confirmUpload(value: unknown): Promise<MediaRecord>;
  deleteMedia(id: string): Promise<void>;
}

function assertDatabaseAvailable(databaseReady: () => boolean): void {
  if (!databaseReady()) {
    throw new ApiError(503, "Database is unavailable", "DATABASE_UNAVAILABLE");
  }
}

function safeFilename(value: string): string {
  return Array.from(basename(value.replaceAll("\\", "/")))
    .filter((character) => {
      const codePoint = character.codePointAt(0);
      return codePoint !== undefined && codePoint > 31 && codePoint !== 127;
    })
    .join("")
    .trim();
}

function getPublicId(intent: UploadIntentPayload): string {
  const suffix = intent.resourceType === "raw" ? extname(intent.filename).toLowerCase() : "";
  return `media-${intent.uploadId}${suffix}`;
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

function errorType(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}

function includesValue(values: readonly string[], value: string): boolean {
  return values.some((candidate) => candidate === value);
}

function isSafeCloudinaryUrl(urlValue: string, cloudName: string, resourceType: string): boolean {
  try {
    const url = new URL(urlValue);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.startsWith(`/${cloudName}/${resourceType}/upload/`)
    );
  } catch {
    return false;
  }
}

function sameMedia(existing: MediaRecord, asset: CloudinaryAsset, intent: UploadIntentPayload): boolean {
  return (
    existing.assetId === asset.assetId &&
    existing.publicId === asset.publicId &&
    existing.url === asset.secureUrl &&
    existing.resourceType === intent.resourceType
  );
}

export function createMediaService(dependencies: MediaServiceDependencies): MediaService {
  const now = dependencies.now ?? (() => new Date());
  const databaseReady = dependencies.databaseReady ?? (() => mongoose.connection.readyState === 1);
  const secret = new TextEncoder().encode(dependencies.signingSecret);

  async function signUploadIntent(intent: UploadIntentFields, timestamp: number): Promise<string> {
    return new SignJWT({ ...intent, purpose: "cloudinary-media-upload" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer(uploadIssuer)
      .setAudience(uploadAudience)
      .setIssuedAt(timestamp)
      .setExpirationTime(timestamp + uploadIntentTtlSeconds)
      .sign(secret);
  }

  async function verifyUploadIntent(token: string): Promise<UploadIntentPayload & { iat: number }> {
    try {
      const verified = await jwtVerify(token, secret, {
        issuer: uploadIssuer,
        audience: uploadAudience,
        algorithms: ["HS256"],
        currentDate: now(),
      });
      const payload = uploadIntentPayloadSchema.parse(verified.payload);
      if (
        typeof verified.payload.iat !== "number" ||
        payload.folder !== dependencies.settings.folder
      ) {
        throw new Error("Invalid upload intent");
      }
      return { ...payload, iat: verified.payload.iat };
    } catch {
      throw new ApiError(400, "Upload authorization is invalid or expired", "INVALID_UPLOAD_INTENT");
    }
  }

  async function cleanupRejectedAsset(intent: UploadIntentPayload, message: string): Promise<never> {
    try {
      await dependencies.cloudinary.destroy(getPublicId(intent), intent.resourceType);
    } catch (error) {
      logger.error({ errorType: errorType(error) }, "Rejected media asset cleanup failed");
      throw new ApiError(
        502,
        "The uploaded asset could not be verified or cleaned up",
        "MEDIA_CLEANUP_FAILED",
      );
    }
    throw new ApiError(400, message, "UPLOAD_VERIFICATION_FAILED");
  }

  function verifyAsset(
    asset: CloudinaryAsset,
    intent: UploadIntentPayload & { iat: number },
  ): void {
    const rule = fileRules[intent.mimeType];
    const extension = extname(intent.filename).toLowerCase();
    const createdAt = Date.parse(asset.createdAt);
    const intentTime = intent.iat * 1000;
    const currentTime = now().getTime();

    if (
      !includesValue(rule.extensions, extension) ||
      rule.resourceType !== intent.resourceType ||
      intent.expectedSize > rule.maxBytes ||
      asset.assetFolder !== dependencies.settings.folder ||
      asset.publicId !== getPublicId(intent) ||
      asset.resourceType !== intent.resourceType ||
      !includesValue(rule.formats, asset.format.toLowerCase()) ||
      asset.bytes !== intent.expectedSize ||
      asset.bytes > rule.maxBytes ||
      !asset.assetId ||
      !Number.isFinite(createdAt) ||
      createdAt < intentTime - 120_000 ||
      createdAt > currentTime + 120_000 ||
      !isSafeCloudinaryUrl(asset.secureUrl, dependencies.settings.cloudName, intent.resourceType) ||
      (intent.resourceType === "image" && (!asset.width || !asset.height || asset.width < 1 || asset.height < 1))
    ) {
      throw new ApiError(400, "Uploaded file does not match its signed upload", "UPLOAD_VERIFICATION_FAILED");
    }
  }

  return {
    async createUploadSignature(value) {
      const request = mediaUploadSignatureSchema.parse(value);
      const filename = safeFilename(request.filename);
      if (!filename) {
        throw new ApiError(400, "A valid filename is required", "INVALID_FILENAME");
      }

      const rule = fileRules[request.mimeType];
      const extension = extname(filename).toLowerCase();
      if (!includesValue(rule.extensions, extension)) {
        throw new ApiError(400, "Filename extension does not match the file type", "INVALID_MEDIA_TYPE");
      }
      if (request.sizeBytes > rule.maxBytes) {
        throw new ApiError(413, "File exceeds the upload size limit", "FILE_TOO_LARGE");
      }

      const timestamp = Math.floor(now().getTime() / 1000);
      const intent: UploadIntentFields = {
        uploadId: (dependencies.createId ?? randomUUID)(),
        filename,
        mimeType: request.mimeType,
        expectedSize: request.sizeBytes,
        resourceType: rule.resourceType,
        folder: dependencies.settings.folder,
      };
      const publicId = getPublicId({ ...intent, purpose: "cloudinary-media-upload" });
      const allowedFormats = [...rule.formats];
      const signedParameters: SignedUploadParameters = {
        timestamp,
        folder: dependencies.settings.folder,
        public_id: publicId,
        allowed_formats: allowedFormats.join(","),
        overwrite: false,
      };
      const signature = dependencies.cloudinary.signUpload(signedParameters);
      const uploadIntent = await signUploadIntent(intent, timestamp);

      return {
        uploadUrl: `https://api.cloudinary.com/v1_1/${dependencies.settings.cloudName}/${rule.resourceType}/upload`,
        cloudName: dependencies.settings.cloudName,
        apiKey: dependencies.settings.apiKey,
        signature,
        timestamp,
        folder: dependencies.settings.folder,
        publicId,
        resourceType: rule.resourceType,
        allowedFormats,
        overwrite: false,
        maxSizeBytes: rule.maxBytes,
        uploadIntent,
      };
    },

    async confirmUpload(value) {
      assertDatabaseAvailable(databaseReady);
      const confirmation = mediaUploadConfirmationSchema.parse(value);
      const intent = await verifyUploadIntent(confirmation.uploadIntent);
      const publicId = getPublicId(intent);
      let asset: CloudinaryAsset;
      try {
        asset = await dependencies.cloudinary.getResource(publicId, intent.resourceType);
      } catch (error) {
        if (error instanceof ApiError && error.code === "CLOUDINARY_ASSET_NOT_FOUND") {
          throw new ApiError(409, "The signed upload has not completed", "UPLOAD_NOT_FOUND");
        }
        throw error;
      }

      try {
        verifyAsset(asset, intent);
      } catch (error) {
        if (error instanceof ApiError && error.code === "UPLOAD_VERIFICATION_FAILED") {
          return cleanupRejectedAsset(intent, error.message);
        }
        throw error;
      }

      const existing = await dependencies.repository.findByAssetId(asset.assetId);
      if (existing) {
        if (sameMedia(existing, asset, intent)) return existing;
        throw new ApiError(409, "Cloudinary asset is already registered", "MEDIA_ALREADY_REGISTERED");
      }

      const record: NewMediaRecord = {
        filename: intent.filename,
        url: asset.secureUrl,
        mimeType: intent.mimeType,
        sizeBytes: asset.bytes,
        ...(asset.width === undefined ? {} : { width: asset.width }),
        ...(asset.height === undefined ? {} : { height: asset.height }),
        assetId: asset.assetId,
        publicId: asset.publicId,
        format: asset.format.toLowerCase(),
        resourceType: intent.resourceType,
        uploadedAt: new Date(asset.createdAt),
        altText: confirmation.altText,
      };
      try {
        return await dependencies.repository.create(record);
      } catch (error) {
        if (isDuplicateKeyError(error)) {
          throw new ApiError(409, "Cloudinary asset is already registered", "MEDIA_ALREADY_REGISTERED");
        }
        logger.error({ errorType: errorType(error) }, "Media metadata persistence failed");
        try {
          await dependencies.cloudinary.destroy(publicId, intent.resourceType);
        } catch (cleanupError) {
          logger.error({ errorType: errorType(cleanupError) }, "Media metadata failure cleanup failed");
          throw new ApiError(
            503,
            "Media metadata could not be saved and the uploaded asset needs cleanup",
            "MEDIA_PERSISTENCE_FAILED",
          );
        }
        throw new ApiError(503, "Media metadata could not be saved", "MEDIA_PERSISTENCE_FAILED");
      }
    },

    async deleteMedia(id) {
      assertDatabaseAvailable(databaseReady);
      const record = await dependencies.repository.findById(id);
      if (!record) throw new ApiError(404, "Media record not found", "NOT_FOUND");
      if (
        !record.assetId ||
        !record.publicId ||
        !record.resourceType ||
        !/^media-[\da-f-]{36}(?:\.pdf)?$/i.test(record.publicId)
      ) {
        throw new ApiError(409, "This legacy media record cannot be safely deleted", "MEDIA_ASSET_UNVERIFIED");
      }

      const references = await dependencies.repository.findContentReferences(record.url, record.publicId);
      if (references.length > 0) {
        throw new ApiError(
          409,
          `Media is referenced by ${references.join(", ")} content and cannot be deleted`,
          "MEDIA_IN_USE",
        );
      }

      await dependencies.cloudinary.destroy(record.publicId, record.resourceType);
      try {
        const deleted = await dependencies.repository.deleteById(id);
        if (!deleted) {
          throw new Error("Media metadata was not deleted");
        }
      } catch (error) {
        logger.error({ errorType: errorType(error) }, "Media metadata deletion failed");
        throw new ApiError(
          503,
          "Cloudinary asset was removed but media metadata remains; retry the deletion",
          "MEDIA_METADATA_DELETE_FAILED",
        );
      }
    },
  };
}
