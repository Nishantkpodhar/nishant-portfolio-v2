import { Router } from "express";
import mongoose from "mongoose";

export function createHealthRouter(
  databaseReady: () => boolean = () => mongoose.connection.readyState === 1,
): Router {
  const healthRouter = Router();

  healthRouter.get("/", (_request, response) => {
    response.status(200).json({
      success: true,
      message: "Backend is healthy",
      data: { status: "UP" },
    });
  });

  healthRouter.get("/ready", (_request, response) => {
    if (!databaseReady()) {
      response.status(503).json({
        success: false,
        message: "Database is unavailable",
        code: "DATABASE_UNAVAILABLE",
      });
      return;
    }

    response.status(200).json({
      success: true,
      message: "Backend is ready",
      data: { status: "READY" },
    });
  });

  return healthRouter;
}

export default createHealthRouter();
