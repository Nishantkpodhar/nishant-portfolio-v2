import type { RequestHandler } from "express";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export function createTrustedOrigin(allowedOrigins: readonly string[]): RequestHandler {
  return (request, response, next) => {
    if (safeMethods.has(request.method)) {
      next();
      return;
    }

    const origin = request.header("origin");
    if (!origin || !allowedOrigins.includes(origin)) {
      response.status(403).json({
        success: false,
        message: "Request origin is not allowed",
        code: "ORIGIN_NOT_ALLOWED",
      });
      return;
    }
    next();
  };
}
