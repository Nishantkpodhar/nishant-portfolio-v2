import { v2 as cloudinary } from "cloudinary";

import type { CloudinarySettings } from "../config/cloudinary.js";
import type { CloudinaryResourceType } from "../models/media.model.js";
import { ApiError } from "../utils/api-error.js";

export interface CloudinaryAsset {
  assetId: string;
  publicId: string;
  secureUrl: string;
  format: string;
  resourceType: string;
  bytes: number;
  width?: number;
  height?: number;
  createdAt: string;
  assetFolder?: string;
}

export interface SignedUploadParameters {
  timestamp: number;
  folder: string;
  public_id: string;
  allowed_formats: string;
  overwrite: false;
}

export interface CloudinaryAdapter {
  signUpload(parameters: SignedUploadParameters): string;
  getResource(publicId: string, resourceType: CloudinaryResourceType): Promise<CloudinaryAsset>;
  destroy(publicId: string, resourceType: CloudinaryResourceType): Promise<"deleted" | "not found">;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorHttpCode(error: unknown): number | undefined {
  if (!isRecord(error)) return undefined;
  const code = error.http_code ?? error.statusCode;
  return typeof code === "number" ? code : undefined;
}

function parseResource(value: unknown): CloudinaryAsset {
  if (!isRecord(value)) {
    throw new ApiError(502, "Cloudinary returned invalid asset metadata", "CLOUDINARY_INVALID_RESPONSE");
  }
  const { asset_id: assetId, public_id: publicId, secure_url: secureUrl, format, resource_type: resourceType, bytes, width, height, created_at: createdAt } = value;
  const assetFolder = typeof value.asset_folder === "string"
    ? value.asset_folder
    : typeof value.folder === "string"
      ? value.folder
      : undefined;
  if (
    typeof assetId !== "string" ||
    typeof publicId !== "string" ||
    typeof secureUrl !== "string" ||
    typeof format !== "string" ||
    typeof resourceType !== "string" ||
    typeof bytes !== "number" ||
    typeof createdAt !== "string"
  ) {
    throw new ApiError(502, "Cloudinary returned invalid asset metadata", "CLOUDINARY_INVALID_RESPONSE");
  }
  return {
    assetId,
    publicId,
    secureUrl,
    format,
    resourceType,
    bytes,
    ...(typeof width === "number" ? { width } : {}),
    ...(typeof height === "number" ? { height } : {}),
    createdAt,
    ...(assetFolder ? { assetFolder } : {}),
  };
}

export function createCloudinaryAdapter(settings: CloudinarySettings): CloudinaryAdapter {
  cloudinary.config({
    cloud_name: settings.cloudName,
    api_key: settings.apiKey,
    api_secret: settings.apiSecret,
    secure: true,
  });

  return {
    signUpload(parameters) {
      return cloudinary.utils.api_sign_request(parameters, settings.apiSecret);
    },

    async getResource(publicId, resourceType) {
      try {
        const resource: unknown = await cloudinary.api.resource(publicId, {
          resource_type: resourceType,
          type: "upload",
        });
        return parseResource(resource);
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (errorHttpCode(error) === 404) {
          throw new ApiError(404, "Cloudinary asset was not found", "CLOUDINARY_ASSET_NOT_FOUND");
        }
        throw new ApiError(502, "Cloudinary asset verification failed", "CLOUDINARY_UNAVAILABLE");
      }
    },

    async destroy(publicId, resourceType) {
      try {
        const result: unknown = await cloudinary.uploader.destroy(publicId, {
          resource_type: resourceType,
          type: "upload",
          invalidate: true,
        });
        if (isRecord(result) && (result.result === "ok" || result.result === "not found")) {
          return result.result === "ok" ? "deleted" : "not found";
        }
        throw new ApiError(502, "Cloudinary asset deletion failed", "CLOUDINARY_DELETE_FAILED");
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (errorHttpCode(error) === 404) return "not found";
        throw new ApiError(502, "Cloudinary asset deletion failed", "CLOUDINARY_DELETE_FAILED");
      }
    },
  };
}
