import { env } from "../config/env.js";
import { MongoAuthRepository } from "./auth.repository.js";
import { AuthService } from "./auth.service.js";

let authService: AuthService | undefined;

export function getAuthService(): AuthService | undefined {
  if (!env.AUTH_ACCESS_TOKEN_SECRET) return undefined;
  authService ??= new AuthService(new MongoAuthRepository(), {
    accessTokenSecret: env.AUTH_ACCESS_TOKEN_SECRET,
    accessTokenTtlSeconds: env.AUTH_ACCESS_TOKEN_TTL_SECONDS,
    refreshTokenTtlDays: env.AUTH_REFRESH_TOKEN_TTL_DAYS,
  });
  return authService;
}
