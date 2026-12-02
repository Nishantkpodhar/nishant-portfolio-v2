import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";

import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";

function isBodyParserError(error: unknown): error is { status?: number; type?: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    ("type" in error || "status" in error)
  );
}

export const errorMiddleware: ErrorRequestHandler = (error, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.issues.map(({ path, message }) => ({
        path: path.join("."),
        message,
      })),
    });
    return;
  }

  if (error instanceof ApiError) {
    response.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.code ? { code: error.code } : {}),
    });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    response.status(400).json({
      success: false,
      message: "Record validation failed",
    });
    return;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    response.status(409).json({
      success: false,
      message: "A record with the same unique value already exists",
      code: "DUPLICATE_RECORD",
    });
    return;
  }

  if (
    error instanceof Error &&
    ["MongoNetworkError", "MongoServerSelectionError", "MongooseServerSelectionError", "MongoNotConnectedError"]
      .includes(error.name)
  ) {
    response.status(503).json({
      success: false,
      message: "Database is unavailable",
      code: "DATABASE_UNAVAILABLE",
    });
    return;
  }

  if (error instanceof mongoose.Error.VersionError) {
    response.status(409).json({
      success: false,
      message: "Record changed during this request; reload and retry",
      code: "CONCURRENT_MODIFICATION",
    });
    return;
  }

  if (isBodyParserError(error) && error.type === "entity.parse.failed") {
    response.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
    return;
  }

  if (isBodyParserError(error) && error.status === 413) {
    response.status(413).json({
      success: false,
      message: "Request body too large",
    });
    return;
  }

  logger.error({ errorType: error instanceof Error ? error.name : "UnknownError" }, "Request failed");
  response.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
