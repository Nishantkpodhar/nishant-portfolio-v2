import pino from "pino";
import { pinoHttp } from "pino-http";

import { env } from "../config/env.js";

export const logger = pino({
  level: env.NODE_ENV === "development" ? "debug" : "info",
});

export function serializeRequestError(error: unknown): { type: string } {
  const type =
    typeof error === "object" && error !== null && "type" in error && typeof error.type === "string"
      ? error.type
      : error instanceof Error
        ? error.name
        : "UnknownError";

  return { type };
}

export const requestLogger = pinoHttp({
  logger,
  serializers: {
    req: (request) => ({
      method: request.method,
      url: new URL(request.url ?? "/", "http://localhost").pathname,
    }),
    err: serializeRequestError,
  },
});
