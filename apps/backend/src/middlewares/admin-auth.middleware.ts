import type { RequestHandler } from "express";

import { getAuthService } from "../services/auth.runtime.js";
import type { PublicAdmin } from "../services/auth.service.js";
import { accessCookieName, readCookie } from "./auth-cookies.js";

export function createAdminAuthentication(
  getService: () => { authenticateAccessToken: (token: string | undefined) => Promise<PublicAdmin | null> } | undefined = getAuthService,
): RequestHandler {
  return async (request, response, next) => {
    const service = getService();
    if (!service) {
      response.status(503).json({
        success: false,
        message: "Authentication is not configured",
        code: "AUTHENTICATION_UNAVAILABLE",
      });
      return;
    }

    const user = await service.authenticateAccessToken(
      readCookie(request, accessCookieName),
    );
    if (!user) {
      response.status(401).json({
        success: false,
        message: "Authentication required",
        code: "UNAUTHENTICATED",
      });
      return;
    }

    response.locals.adminUser = user;
    next();
  };
}

export const adminAuthentication = createAdminAuthentication();
