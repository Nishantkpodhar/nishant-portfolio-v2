import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";

import { createPublicController } from "../controllers/public.controller.js";
import { lookupGeoLocation } from "../services/geo-location.service.js";
import { persistContactMessage } from "../services/contact.service.js";
import { createVisitorAnalyticsService } from "../services/visitor-analytics.service.js";
import type { PersistContactInput } from "../services/contact.service.js";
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
}

function rateLimitResponse(message: string) {
  return (_request: Request, response: Response) => {
    response.status(429).json({
      success: false,
      message,
      code: "RATE_LIMITED",
    });
  };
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

  const contactLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (request) => ipKeyGenerator(request.ip || "127.0.0.1"),
    handler: rateLimitResponse("Too many contact submissions. Try again later."),
  });
  const analyticsLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (request) => ipKeyGenerator(request.ip || "127.0.0.1"),
    handler: rateLimitResponse("Analytics request limit reached."),
  });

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

  router.post("/analytics/page-view", analyticsLimit, async (request, response) => {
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
