import { Router } from "express";
import mongoose from "mongoose";

import { createPublicController } from "../controllers/public.controller.js";
import { lookupGeoLocation } from "../services/geo-location.service.js";
import { persistContactMessage } from "../services/contact.service.js";
import { createVisitorAnalyticsService } from "../services/visitor-analytics.service.js";
import type { PersistContactInput } from "../services/contact.service.js";
import { mongoRateLimitStore } from "../services/rate-limit.store.js";
import type { RateLimitStore } from "../services/rate-limit.store.js";
import { createRateLimitMiddleware } from "../middlewares/rate-limit.middleware.js";
import type { PageViewSubmission } from "../validators/public.schemas.js";
import {
  contactSubmissionSchema,
  idempotencyKeySchema,
  pageViewSubmissionSchema,
} from "../validators/public.schemas.js";
import { ApiError } from "../utils/api-error.js";
import { portfolioLocales } from "../models/model.types.js";

interface PublicRouteDependencies {
  saveContact?: (input: PersistContactInput) => Promise<{ duplicate: boolean; createdAt: Date }>;
  lookupLocation?: typeof lookupGeoLocation;
  analytics?: ReturnType<typeof createVisitorAnalyticsService>;
  databaseReady?: () => boolean;
  rateLimitStore?: RateLimitStore;
}

function localeFromHeader(value: string | undefined) {
  const locale = value?.split(",")[0]?.split(";")[0]?.split("-")[0]?.toLowerCase();
  return portfolioLocales.find((item) => item === locale) ?? "en";
}

function isDatabaseReady(): boolean {
  return mongoose.connection.readyState === 1;
}

export function createPublicRouter(dependencies: PublicRouteDependencies = {}): Router {
  const router = Router();
  const saveContact = dependencies.saveContact ?? persistContactMessage;
  const lookupLocation = dependencies.lookupLocation ?? lookupGeoLocation;
  const analytics = dependencies.analytics ?? createVisitorAnalyticsService();
  const databaseReady = dependencies.databaseReady ?? isDatabaseReady;
  const rateLimitStore = dependencies.rateLimitStore ?? mongoRateLimitStore;

  router.use(createRateLimitMiddleware({
    namespace: "public-api",
    windowMs: 60 * 1000,
    limit: 100,
    storeFailure: "open",
    identity: (request) => request.ip,
  }, rateLimitStore));
  const contactLimit = createRateLimitMiddleware({
    namespace: "public-contact",
    windowMs: 60 * 60 * 1000,
    limit: 5,
    identity: (request) => request.ip,
  }, rateLimitStore);

  router.post("/contact", contactLimit, async (request, response) => {
    if (!databaseReady()) {
      throw new ApiError(503, "Database is unavailable", "DATABASE_UNAVAILABLE");
    }
    const input = contactSubmissionSchema.parse(request.body);
    const idempotencyKey = idempotencyKeySchema.safeParse(request.header("idempotency-key"));
    if (!idempotencyKey.success) {
      throw new ApiError(400, "A valid idempotency key is required", "INVALID_IDEMPOTENCY_KEY");
    }

    const location = await lookupLocation(request.ip);
    const result = await saveContact({
      ...input,
      idempotencyKey: idempotencyKey.data,
      language_id: localeFromHeader(request.header("accept-language")),
      location,
    });
    response.status(result.duplicate ? 200 : 201).json({
      success: true,
      message: "Contact message received",
      data: { duplicate: result.duplicate, receivedAt: result.createdAt },
    });
  });

  router.post("/analytics/page-view", async (request, response) => {
    if (!databaseReady()) {
      throw new ApiError(503, "Database is unavailable", "DATABASE_UNAVAILABLE");
    }
    const input: PageViewSubmission = pageViewSubmissionSchema.parse(request.body);
    const location = await lookupLocation(request.ip);
    const result = await analytics.recordPageView(input, {
      userAgent: request.header("x-analytics-user-agent") ?? request.header("user-agent"),
      ip: request.ip,
      location,
    });
    response.status(result.duplicate ? 200 : 201).json({
      success: true,
      message: result.duplicate ? "Page view already recorded" : "Page view recorded",
      data: { duplicate: result.duplicate },
    });
  });

  router.use(createPublicController());
  return router;
}

export default createPublicRouter();
