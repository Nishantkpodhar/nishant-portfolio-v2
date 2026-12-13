import { Router } from "express";

import { env } from "../config/env.js";
import { createAdminResourceController } from "../controllers/admin-resource.controller.js";
import { createAdminMediaController } from "../controllers/admin-media.controller.js";
import { adminAuthentication } from "../middlewares/admin-auth.middleware.js";
import { createRateLimitMiddleware } from "../middlewares/rate-limit.middleware.js";
import { createTrustedOrigin } from "../middlewares/trusted-origin.middleware.js";
import { mongoRateLimitStore } from "../services/rate-limit.store.js";
import adminAnalyticsRouter from "./admin-analytics.routes.js";
import { resourceDefinitions, type ResourceName } from "../services/resource-definitions.js";

const adminRouter = Router();
adminRouter.use((_request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  next();
});
adminRouter.use(
  adminAuthentication,
  createRateLimitMiddleware({
    namespace: "admin-api",
    windowMs: 60 * 1000,
    limit: 120,
    identity: (_request, response) => {
      const admin = response.locals.adminUser;
      return typeof admin === "object" &&
        admin !== null &&
        "id" in admin &&
        typeof admin.id === "string"
        ? admin.id
        : undefined;
    },
  }, mongoRateLimitStore),
  createTrustedOrigin(env.CORS_ORIGINS),
);
adminRouter.use("/analytics", adminAnalyticsRouter);

for (const name of Object.keys(resourceDefinitions) as ResourceName[]) {
  if (name === "media") {
    adminRouter.use("/media", createAdminMediaController());
    continue;
  }
  adminRouter.use(`/${name}`, createAdminResourceController(resourceDefinitions[name]));
}

export default adminRouter;
