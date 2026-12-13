import type { Request, RequestHandler, Response } from "express";

import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { mongoRateLimitStore } from "../services/rate-limit.store.js";
import type {
  RateLimitResult,
  RateLimitStore,
} from "../services/rate-limit.store.js";

export interface RateLimitOptions {
  namespace: string;
  limit: number;
  windowMs: number;
  storeFailure?: "closed" | "open";
  identity: (request: Request, response: Response) => string | undefined;
}

export function createRateLimitMiddleware(
  options: RateLimitOptions,
  store: RateLimitStore = mongoRateLimitStore,
): RequestHandler {
  return async (request, response, next) => {
    const identity = options.identity(request, response);
    if (!identity) {
      next(new ApiError(503, "Rate limit identity is unavailable", "RATE_LIMIT_UNAVAILABLE"));
      return;
    }

    let result: RateLimitResult;
    try {
      result = await store.consume(options.namespace, identity, options.windowMs);
    } catch (error: unknown) {
      logger.error(
        { errorType: error instanceof Error ? error.name : "UnknownError" },
        "Rate-limit store unavailable",
      );
      if (options.storeFailure === "open") {
        next();
        return;
      }
      next(new ApiError(503, "Rate limit service is unavailable", "RATE_LIMIT_STORE_UNAVAILABLE"));
      return;
    }

    const remaining = Math.max(0, options.limit - result.totalHits);
    const retryAfter = Math.max(1, Math.ceil((result.resetAt.getTime() - Date.now()) / 1000));
    response.setHeader("RateLimit-Limit", String(options.limit));
    response.setHeader("RateLimit-Remaining", String(remaining));
    response.setHeader("RateLimit-Reset", String(Math.ceil(result.resetAt.getTime() / 1000)));

    if (result.totalHits > options.limit) {
      response.setHeader("Retry-After", String(retryAfter));
      response.status(429).json({
        success: false,
        message: "Too many requests. Try again later.",
        code: "RATE_LIMITED",
      });
      return;
    }

    next();
  };
}
