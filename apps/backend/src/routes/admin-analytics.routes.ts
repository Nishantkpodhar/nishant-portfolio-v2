import { Router } from "express";
import mongoose from "mongoose";

import { ApiError } from "../utils/api-error.js";
import { analyticsQuerySchema } from "../validators/public.schemas.js";
import { resolveAnalyticsFilters } from "../services/analytics-date-range.js";
import { createVisitorAnalyticsService } from "../services/visitor-analytics.service.js";

export function createAdminAnalyticsRouter(
  analytics = createVisitorAnalyticsService(),
  databaseReady: () => boolean = () => mongoose.connection.readyState === 1,
): Router {
  const router = Router();

  router.get("/overview", async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    if (!databaseReady()) {
      throw new ApiError(503, "Database is unavailable", "DATABASE_UNAVAILABLE");
    }
    const query = analyticsQuerySchema.parse(request.query);
    const filters = resolveAnalyticsFilters(query);
    const data = await analytics.getOverview(filters);
    response.status(200).json({
      success: true,
      message: "Visitor analytics retrieved",
      data,
    });
  });

  return router;
}

export default createAdminAnalyticsRouter();
