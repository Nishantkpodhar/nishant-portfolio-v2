import { Router } from "express";

import { env } from "../config/env.js";

const versionRouter = Router();

versionRouter.get("/", (_request, response) => {
  response.status(200).json({
    success: true,
    message: "Version information",
    data: {
      applicationName: env.APP_NAME,
      apiVersion: "v1",
      environment: env.NODE_ENV,
    },
  });
});

export default versionRouter;
