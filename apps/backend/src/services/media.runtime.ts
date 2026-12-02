import { getCloudinarySettings } from "../config/cloudinary.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";
import { createCloudinaryAdapter } from "./cloudinary.adapter.js";
import { createMediaRepository } from "./media.repository.js";
import { createMediaService } from "./media.service.js";

export function getMediaService() {
  const settings = getCloudinarySettings();
  if (!env.AUTH_ACCESS_TOKEN_SECRET) {
    throw new ApiError(503, "Media signing is not configured", "MEDIA_UNAVAILABLE");
  }
  return createMediaService({
    settings,
    signingSecret: env.AUTH_ACCESS_TOKEN_SECRET,
    cloudinary: createCloudinaryAdapter(settings),
    repository: createMediaRepository(),
  });
}
