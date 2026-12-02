import { z } from "zod";

import { ApiError } from "../utils/api-error.js";
import { env } from "./env.js";

export interface CloudinarySettings {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

const cloudinarySettingsSchema = z.object({
  cloudName: z.string().min(1).regex(/^[A-Za-z0-9_-]+$/),
  apiKey: z.string().min(1),
  apiSecret: z.string().min(1),
  folder: z.string().min(1).regex(/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/),
}).strict();

export function resolveCloudinarySettings(
  values: Pick<
    typeof env,
    "CLOUDINARY_CLOUD_NAME" | "CLOUDINARY_API_KEY" | "CLOUDINARY_API_SECRET" | "CLOUDINARY_FOLDER"
  >,
): CloudinarySettings {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret, CLOUDINARY_FOLDER: folder } = values;
  const parsed = cloudinarySettingsSchema.safeParse({ cloudName, apiKey, apiSecret, folder });
  if (!parsed.success) {
    throw new ApiError(503, "Media storage is not configured", "CLOUDINARY_UNAVAILABLE");
  }
  return parsed.data;
}

export function getCloudinarySettings(): CloudinarySettings {
  return resolveCloudinarySettings(env);
}
