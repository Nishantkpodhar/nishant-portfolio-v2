import { Router } from "express";
import mongoose from "mongoose";

import { ApiError } from "../utils/api-error.js";
import type { PortfolioLocale } from "../models/model.types.js";
import { publicLanguageQuerySchema } from "../validators/admin.schemas.js";
import type { ResourceDefinition, ResourceName } from "../services/resource-definitions.js";
import { resourceDefinitions } from "../services/resource-definitions.js";

type DatabaseReady = () => boolean;

function assertDatabaseAvailable(databaseReady: DatabaseReady): void {
  if (!databaseReady()) {
    throw new ApiError(503, "Database is unavailable", "DATABASE_UNAVAILABLE");
  }
}

export function sanitizePublicRecord(
  resource: ResourceName,
  record: Record<string, unknown>,
  languageId: PortfolioLocale,
): Record<string, unknown> {
  const translations = record.translations;
  const matchingTranslations = Array.isArray(translations)
    ? translations.filter(
        (translation): translation is Record<string, unknown> =>
          typeof translation === "object" &&
          translation !== null &&
          "language_id" in translation &&
          translation.language_id === languageId,
      )
    : [];
  if (matchingTranslations.length !== 1) {
    const ambiguous = matchingTranslations.length > 1;
    throw new ApiError(
      422,
      ambiguous
        ? `Multiple translations exist for language "${languageId}"`
        : `Translation is unavailable for language "${languageId}"`,
      ambiguous ? "TRANSLATION_AMBIGUOUS" : "TRANSLATION_NOT_FOUND",
    );
  }
  const [translated] = matchingTranslations;

  if (resource === "about") {
    return { language_id: languageId, slug: record.slug, ...translated };
  }
  if (resource === "settings") {
    return { language_id: languageId, key: record.key, ...translated };
  }
  return {
    language_id: languageId,
    slug: record.slug,
    order: record.order,
    ...translated,
  };
}

export function createPublicController(
  definitions: Record<ResourceName, ResourceDefinition> = resourceDefinitions,
  databaseReady: DatabaseReady = () => mongoose.connection.readyState === 1,
): Router {
  const router = Router();

  router.get("/:resource", async (request, response) => {
    const resource = request.params.resource as ResourceName;
    if (!["about", "skills", "experiences", "projects", "settings"].includes(resource)) {
      throw new ApiError(404, "Public resource not found", "NOT_FOUND");
    }

    const definition = definitions[resource];
    const { language_id: languageId, page, limit } = publicLanguageQuerySchema.parse(request.query);
    assertDatabaseAvailable(databaseReady);

    const publicFilter = resource === "settings" ? { key: "portfolio-ui" } : {};
    const query = definition.model.findPublished(publicFilter);
    const skip = resource === "about" ? 0 : (page - 1) * limit;
    const [records, total] = await Promise.all([
      query
        .sort(
          resource === "about"
            ? { slug: 1 }
            : resource === "settings"
              ? { key: 1 }
              : { order: 1 },
        )
        .skip(skip)
        .limit(resource === "about" ? 1 : limit)
        .exec(),
      definition.model.countDocuments({ ...publicFilter, status: "published" }).exec(),
    ]);

    const items = records.map((record: Record<string, unknown>) =>
      sanitizePublicRecord(resource, record, languageId),
    );
    const data =
      resource === "about"
        ? items[0] ?? null
        : {
            items,
            pagination: {
              page,
              limit,
              total,
              pages: Math.ceil(total / limit),
            },
          };

    response.status(200).json({
      success: true,
      message: items.length === 0 ? "No published content" : "Published content retrieved",
      data,
    });
  });

  return router;
}
