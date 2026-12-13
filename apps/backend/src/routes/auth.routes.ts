import { Router, type Response } from "express";

import { env } from "../config/env.js";
import { createAdminAuthentication } from "../middlewares/admin-auth.middleware.js";
import {
  accessCookieName,
  readCookie,
  refreshCookieName,
} from "../middlewares/auth-cookies.js";
import { createTrustedOrigin } from "../middlewares/trusted-origin.middleware.js";
import { createRateLimitMiddleware } from "../middlewares/rate-limit.middleware.js";
import { getAuthService } from "../services/auth.runtime.js";
import type { IssuedSession, PublicAdmin } from "../services/auth.service.js";
import { mongoRateLimitStore } from "../services/rate-limit.store.js";
import type { RateLimitStore } from "../services/rate-limit.store.js";
import { loginBodySchema } from "../validators/auth.schemas.js";

export interface AuthRouteService {
  login(email: string, password: string): Promise<IssuedSession | null>;
  refresh(refreshToken: string | undefined): Promise<IssuedSession | null>;
  logout(refreshToken: string | undefined): Promise<void>;
  authenticateAccessToken(accessToken: string | undefined): Promise<PublicAdmin | null>;
}

export function authCookieOptions(
  nodeEnv: string,
  path: string,
): { httpOnly: true; secure: boolean; sameSite: "lax"; path: string } {
  return {
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: "lax",
    path,
  };
}

function setSessionCookies(response: Response, session: IssuedSession): void {
  const accessMaxAge = env.AUTH_ACCESS_TOKEN_TTL_SECONDS * 1000;
  const refreshMaxAge = Math.max(0, session.refreshExpiresAt.getTime() - Date.now());
  response.cookie(accessCookieName, session.accessToken, {
    ...authCookieOptions(env.NODE_ENV, env.AUTH_ACCESS_COOKIE_PATH),
    maxAge: accessMaxAge,
  });
  response.cookie(refreshCookieName, session.refreshToken, {
    ...authCookieOptions(env.NODE_ENV, env.AUTH_REFRESH_COOKIE_PATH),
    maxAge: refreshMaxAge,
    expires: session.refreshExpiresAt,
  });
}

function clearSessionCookies(response: Response): void {
  response.clearCookie(accessCookieName, {
    ...authCookieOptions(env.NODE_ENV, env.AUTH_ACCESS_COOKIE_PATH),
  });
  response.clearCookie(refreshCookieName, {
    ...authCookieOptions(env.NODE_ENV, env.AUTH_REFRESH_COOKIE_PATH),
  });
}

export function createAuthRouter(
  getService: () => AuthRouteService | undefined = getAuthService,
  rateLimitStore: RateLimitStore = mongoRateLimitStore,
): Router {
  const authRouter = Router();
  authRouter.use((_request, response, next) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Pragma", "no-cache");
    next();
  });
  const requireTrustedOrigin = createTrustedOrigin(env.CORS_ORIGINS);
  const requireAdmin = createAdminAuthentication(getService);
  const loginIpLimit = createRateLimitMiddleware({
    namespace: "auth-login",
    windowMs: 15 * 60 * 1000,
    limit: 5,
    identity: (request) => request.ip,
  }, rateLimitStore);
  const refreshLimit = createRateLimitMiddleware({
    namespace: "auth-refresh",
    windowMs: 60 * 1000,
    limit: 30,
    identity: (request) => request.ip,
  }, rateLimitStore);
  const adminApiLimit = createRateLimitMiddleware({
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
  }, rateLimitStore);

  authRouter.post(
    "/login",
    loginIpLimit,
    requireTrustedOrigin,
    async (request, response) => {
      const input = loginBodySchema.parse(request.body);
      const service = getService();
      if (!service) {
        response.status(503).json({
          success: false,
          message: "Authentication is not configured",
          code: "AUTHENTICATION_UNAVAILABLE",
        });
        return;
      }

      const session = await service.login(input.email, input.password);
      if (!session) {
        response.status(401).json({
          success: false,
          message: "Invalid email or password",
          code: "INVALID_CREDENTIALS",
        });
        return;
      }

      setSessionCookies(response, session);
      response.status(200).json({
        success: true,
        message: "Authenticated",
        data: { user: session.user },
      });
    },
  );

  authRouter.post("/refresh", refreshLimit, requireTrustedOrigin, async (request, response) => {
    const service = getService();
    if (!service) {
      response.status(503).json({
        success: false,
        message: "Authentication is not configured",
        code: "AUTHENTICATION_UNAVAILABLE",
      });
      return;
    }

    const session = await service.refresh(readCookie(request, refreshCookieName));
    if (!session) {
      clearSessionCookies(response);
      response.status(401).json({
        success: false,
        message: "Authentication required",
        code: "UNAUTHENTICATED",
      });
      return;
    }

    setSessionCookies(response, session);
    response.status(200).json({
      success: true,
      message: "Session refreshed",
      data: { user: session.user },
    });
  });

  authRouter.post("/logout", requireTrustedOrigin, async (request, response) => {
    const service = getService();
    if (!service) {
      response.status(503).json({
        success: false,
        message: "Authentication is not configured",
        code: "AUTHENTICATION_UNAVAILABLE",
      });
      return;
    }

    await service.logout(readCookie(request, refreshCookieName));
    clearSessionCookies(response);
    response.status(200).json({
      success: true,
      message: "Logged out",
      data: null,
    });
  });

  authRouter.get("/me", requireAdmin, adminApiLimit, (_request, response) => {
    response.status(200).json({
      success: true,
      message: "Current admin retrieved",
      data: { user: response.locals.adminUser },
    });
  });

  return authRouter;
}

export default createAuthRouter();
