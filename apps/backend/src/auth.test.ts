import assert from "node:assert/strict";
import test from "node:test";
import express, { type Express } from "express";

import { environmentSchema } from "./config/env.js";
import { createAdminAuthentication } from "./middlewares/admin-auth.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { InMemoryRateLimitStore } from "./test-utils/in-memory-rate-limit.store.js";
import {
  AuthService,
  bcryptPasswordHasher,
  hashRefreshToken,
} from "./services/auth.service.js";
import type {
  AuthRepository,
  AuthSessionRecord,
  AuthUserRecord,
  BootstrapAdminInput,
  PasswordHasher,
  PublicAdmin,
} from "./services/auth.service.js";
import {
  authCookieOptions,
  createAuthRouter,
  type AuthRouteService,
} from "./routes/auth.routes.js";

const config = {
  accessTokenSecret: "test-secret-with-at-least-thirty-two-bytes",
  accessTokenTtlSeconds: 900,
  refreshTokenTtlDays: 7,
};

const fastHasher: PasswordHasher = {
  hash: async (password) => `test-hash:${password}`,
  verify: async (password, passwordHash) => passwordHash === `test-hash:${password}`,
};

class FakeAuthRepository implements AuthRepository {
  readonly users = new Map<string, AuthUserRecord>();
  readonly sessions = new Map<string, AuthSessionRecord>();

  async countUsers(): Promise<number> {
    return this.users.size;
  }

  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    return cloneUser([...this.users.values()].find((user) => user.email === email) ?? null);
  }

  async findUserById(id: string): Promise<AuthUserRecord | null> {
    return cloneUser(this.users.get(id) ?? null);
  }

  async createBootstrapAdmin(input: BootstrapAdminInput): Promise<AuthUserRecord> {
    if ([...this.users.values()].some((user) => user.email === input.email)) {
      throw Object.assign(new Error("duplicate"), { code: 11000 });
    }
    const user: AuthUserRecord = {
      id: "0123456789abcdef01234567",
      email: input.email,
      displayName: input.displayName,
      status: "active",
      passwordHash: input.passwordHash,
    };
    if ([...this.users.values()].some((existing) => existing.id === user.id)) {
      throw Object.assign(new Error("duplicate bootstrap admin"), { code: 11000 });
    }
    this.users.set(user.id, user);
    return cloneUser(user)!;
  }

  async updateLastLogin(): Promise<void> {}

  async createSession(
    input: Omit<AuthSessionRecord, "lastUsedAt" | "revokedAt">,
    now: Date,
  ): Promise<void> {
    this.sessions.set(input.id, {
      ...input,
      revokedAt: null,
      lastUsedAt: now,
    });
  }

  async findSessionById(id: string): Promise<AuthSessionRecord | null> {
    const session = this.sessions.get(id);
    return session ? { ...session } : null;
  }

  async rotateSession(
    id: string,
    currentHash: string,
    nextHash: string,
    now: Date,
  ): Promise<AuthSessionRecord | null> {
    const session = this.sessions.get(id);
    if (
      !session ||
      session.refreshTokenHash !== currentHash ||
      session.revokedAt ||
      session.expiresAt <= now
    ) {
      return null;
    }
    session.refreshTokenHash = nextHash;
    session.lastUsedAt = now;
    return { ...session };
  }

  async revokeSession(id: string, revokedAt: Date): Promise<void> {
    const session = this.sessions.get(id);
    if (session && !session.revokedAt) session.revokedAt = revokedAt;
  }

  async disableUser(id: string): Promise<AuthUserRecord | null> {
    const user = this.users.get(id);
    if (!user) return null;
    user.status = "disabled";
    return cloneUser(user);
  }

  async revokeUserSessions(userId: string, revokedAt: Date): Promise<void> {
    for (const session of this.sessions.values()) {
      if (session.userId === userId && !session.revokedAt) session.revokedAt = revokedAt;
    }
  }
}

function cloneUser(user: AuthUserRecord | null): AuthUserRecord | null {
  return user ? { ...user } : null;
}

async function provision(
  repository: FakeAuthRepository,
  now: () => Date = () => new Date(),
): Promise<AuthService> {
  const service = new AuthService(repository, config, now, fastHasher);
  await service.createBootstrapAdmin({
    email: " ADMIN@example.com ",
    displayName: "Portfolio Admin",
    password: "correct horse battery staple",
  });
  return service;
}

async function listen(app: Express): Promise<{ baseUrl: string; close: () => Promise<void> }> {
  const server = app.listen(0);
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    }),
  };
}

test("bcrypt password hashing uses a salted hash and verifies without storing plaintext", async () => {
  const firstHash = await bcryptPasswordHasher.hash("correct horse battery staple");
  const secondHash = await bcryptPasswordHasher.hash("correct horse battery staple");

  assert.match(firstHash, /^\$2[aby]\$12\$/);
  assert.notEqual(firstHash, secondHash);
  assert.equal(await bcryptPasswordHasher.verify("correct horse battery staple", firstHash), true);
  assert.equal(await bcryptPasswordHasher.verify("incorrect", firstHash), false);
  assert.equal(firstHash.includes("correct horse battery staple"), false);
});

test("production environment requires a signing secret and MongoDB session persistence", () => {
  const missingRequirements = environmentSchema.safeParse({ NODE_ENV: "production" });
  assert.equal(missingRequirements.success, false);

  const configured = environmentSchema.safeParse({
    NODE_ENV: "production",
    AUTH_ACCESS_TOKEN_SECRET: "production-signing-secret-with-32-bytes-minimum",
    MONGODB_URI: "mongodb://127.0.0.1:27017/portfolio",
    CORS_ORIGINS: "https://admin.example.com,https://portfolio.example.com",
    TRUST_PROXY_HOPS: "1",
  });
  assert.equal(configured.success, true);

  const missingProxyHops = environmentSchema.safeParse({
    NODE_ENV: "production",
    AUTH_ACCESS_TOKEN_SECRET: "production-signing-secret-with-32-bytes-minimum",
    MONGODB_URI: "mongodb://127.0.0.1:27017/portfolio",
    CORS_ORIGINS: "https://admin.example.com",
  });
  assert.equal(missingProxyHops.success, false);

  const insecureOrigins = environmentSchema.safeParse({
    NODE_ENV: "production",
    AUTH_ACCESS_TOKEN_SECRET: "production-signing-secret-with-32-bytes-minimum",
    MONGODB_URI: "mongodb://127.0.0.1:27017/portfolio",
    CORS_ORIGINS: "http://admin.example.com",
    TRUST_PROXY_HOPS: "1",
  });
  assert.equal(insecureOrigins.success, false);
});

test("auth cookies use HttpOnly SameSite=Lax and Secure in production", () => {
  assert.deepEqual(authCookieOptions("development", "/admin"), {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/admin",
  });
  assert.deepEqual(authCookieOptions("production", "/admin/api/v1/auth"), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/admin/api/v1/auth",
  });
});

test("bootstrap provisions only one account and login failures stay generic", async () => {
  const repository = new FakeAuthRepository();
  const service = new AuthService(repository, config, () => new Date(), fastHasher);
  const admin = await service.createBootstrapAdmin({
    email: " ADMIN@example.com ",
    displayName: "Portfolio Admin",
    password: "correct horse battery staple",
  });

  assert.equal(admin.email, "admin@example.com");
  assert.equal(repository.users.get(admin.id)?.passwordHash, "test-hash:correct horse battery staple");
  await assert.rejects(
    service.createBootstrapAdmin({
      email: "another@example.com",
      displayName: "Other",
      password: "another secure password",
    }),
    { statusCode: 409 },
  );
  assert.equal(await service.login("missing@example.com", "wrong password"), null);
  assert.equal(await service.login(admin.email, "wrong password"), null);
  assert.ok(await service.login(admin.email, "correct horse battery staple"));
});

test("refresh rotates opaque tokens, detects reuse, and revokes the active session", async () => {
  const repository = new FakeAuthRepository();
  const service = await provision(repository);
  const login = await service.login("admin@example.com", "correct horse battery staple");
  assert.ok(login);

  const previousHash = repository.sessions.get(login.refreshToken.split(".")[0]!)?.refreshTokenHash;
  assert.equal(previousHash, hashRefreshToken(login.refreshToken));
  assert.notEqual(previousHash, login.refreshToken);
  const rotated = await service.refresh(login.refreshToken);
  assert.ok(rotated);
  assert.notEqual(rotated.refreshToken, login.refreshToken);
  assert.notEqual(
    repository.sessions.get(rotated.refreshToken.split(".")[0]!)?.refreshTokenHash,
    previousHash,
  );
  assert.equal(await service.refresh(login.refreshToken), null);
  assert.equal(await service.authenticateAccessToken(rotated.accessToken), null);
});

test("logout, expiration, and disabled accounts revoke access and refresh sessions", async () => {
  const repository = new FakeAuthRepository();
  let now = new Date();
  const service = await provision(repository, () => now);
  const login = await service.login("admin@example.com", "correct horse battery staple");
  assert.ok(login);
  await service.logout(login.refreshToken);
  assert.equal(await service.authenticateAccessToken(login.accessToken), null);

  const freshLogin = await service.login("admin@example.com", "correct horse battery staple");
  assert.ok(freshLogin);
  await service.disableAdmin(freshLogin.user.id);
  assert.equal(repository.sessions.get(freshLogin.refreshToken.split(".")[0]!)?.revokedAt instanceof Date, true);
  assert.equal(await service.authenticateAccessToken(freshLogin.accessToken), null);
  assert.equal(await service.refresh(freshLogin.refreshToken), null);
  assert.equal(await service.login("admin@example.com", "correct horse battery staple"), null);

  const activeRepository = new FakeAuthRepository();
  const activeService = await provision(activeRepository, () => now);
  const expiring = await activeService.login("admin@example.com", "correct horse battery staple");
  assert.ok(expiring);
  now = new Date(now.getTime() + 8 * 86_400_000);
  assert.equal(await activeService.refresh(expiring.refreshToken), null);
  assert.equal(await activeService.authenticateAccessToken(expiring.accessToken), null);
});

test("admin middleware requires a valid active session before protected work", async () => {
  const repository = new FakeAuthRepository();
  const service = await provision(repository);
  const login = await service.login("admin@example.com", "correct horse battery staple");
  assert.ok(login);

  const app = express();
  app.use(createAdminAuthentication(() => service));
  app.get("/protected", (_request, response) => {
    response.json({ email: response.locals.adminUser?.email });
  });
  app.use(errorMiddleware);
  const server = await listen(app);
  try {
    const missing = await fetch(`${server.baseUrl}/protected`);
    assert.equal(missing.status, 401);
    const authenticated = await fetch(`${server.baseUrl}/protected`, {
      headers: { Cookie: `portfolio_access=${login.accessToken}` },
    });
    assert.equal(authenticated.status, 200);
    assert.deepEqual(await authenticated.json(), { email: "admin@example.com" });

    await service.disableAdmin(login.user.id);
    const disabled = await fetch(`${server.baseUrl}/protected`, {
      headers: { Cookie: `portfolio_access=${login.accessToken}` },
    });
    assert.equal(disabled.status, 401);
  } finally {
    await server.close();
  }
});

test("auth routes validate origin and body, keep failures generic, and set secure HttpOnly cookies", async () => {
  const user: PublicAdmin = {
    id: "0123456789abcdef01234567",
    email: "admin@example.com",
    displayName: "Portfolio Admin",
  };
  const issuedSession = {
    user,
    accessToken: "access-token-secret-value",
    refreshToken: "0123456789abcdef01234567.refresh-token-secret-value-123456789012345",
    refreshExpiresAt: new Date(Date.now() + 7 * 86_400_000),
  };
  const service: AuthRouteService = {
    login: async (email, password) =>
      email === user.email && password === "correct-password" ? issuedSession : null,
    refresh: async () => issuedSession,
    logout: async () => undefined,
    authenticateAccessToken: async () => user,
  };
  const app = express();
  app.use(express.json(), createAuthRouter(() => service, new InMemoryRateLimitStore()), errorMiddleware);
  const server = await listen(app);

  try {
    const noOrigin = await fetch(`${server.baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, password: "correct-password" }),
    });
    assert.equal(noOrigin.status, 403);

    const wrongOrigin = await fetch(`${server.baseUrl}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://untrusted.example",
      },
      body: JSON.stringify({ email: user.email, password: "correct-password" }),
    });
    assert.equal(wrongOrigin.status, 403);

    const invalidBody = await fetch(`${server.baseUrl}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3001",
      },
      body: JSON.stringify({ email: "not-an-email", password: "x" }),
    });
    assert.equal(invalidBody.status, 400);

    const invalidLogin = await fetch(`${server.baseUrl}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3001",
      },
      body: JSON.stringify({ email: user.email, password: "wrong-password" }),
    });
    const invalidBodyResult = await invalidLogin.json() as Record<string, unknown>;
    assert.equal(invalidLogin.status, 401);
    assert.equal(invalidBodyResult.message, "Invalid email or password");

    const login = await fetch(`${server.baseUrl}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3001",
      },
      body: JSON.stringify({ email: user.email, password: "correct-password" }),
    });
    assert.equal(login.status, 200);
    const loginBody = await login.json() as Record<string, unknown>;
    assert.equal(JSON.stringify(loginBody).includes("access-token-secret-value"), false);
    const cookies = login.headers.getSetCookie();
    assert.ok(cookies.some((cookie) =>
      cookie.includes("portfolio_access=") &&
      cookie.includes("HttpOnly") &&
      cookie.includes("SameSite=Lax") &&
      cookie.includes("Path=/admin"),
    ));
    assert.ok(cookies.some((cookie) =>
      cookie.includes("portfolio_refresh=") &&
      cookie.includes("HttpOnly") &&
      cookie.includes("Path=/admin/api/v1/auth"),
    ));
  } finally {
    await server.close();
  }
});

test("login endpoint rate-limits repeated attempts", async () => {
  let loginCalls = 0;
  const service: AuthRouteService = {
    login: async () => {
      loginCalls += 1;
      return null;
    },
    refresh: async () => null,
    logout: async () => undefined,
    authenticateAccessToken: async () => null,
  };
  const app = express();
  app.use(express.json(), createAuthRouter(() => service, new InMemoryRateLimitStore()), errorMiddleware);
  const server = await listen(app);

  try {
    const statuses: number[] = [];
    let retryAfter: string | null = null;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await fetch(`${server.baseUrl}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3001",
        },
        body: JSON.stringify({ email: "limited@example.com", password: "wrong-password" }),
      });
      statuses.push(response.status);
      if (attempt === 5) retryAfter = response.headers.get("Retry-After");
    }
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
    assert.ok(Number(retryAfter) >= 1);
    assert.equal(loginCalls, 5);
  } finally {
    await server.close();
  }
});

test("authenticated admin API is limited to 120 requests per user per minute", async () => {
  const user: PublicAdmin = {
    id: "0123456789abcdef01234567",
    email: "admin@example.com",
    displayName: "Portfolio Admin",
  };
  const service: AuthRouteService = {
    login: async () => null,
    refresh: async () => null,
    logout: async () => undefined,
    authenticateAccessToken: async () => user,
  };
  const app = express();
  app.use(
    express.json(),
    createAuthRouter(() => service, new InMemoryRateLimitStore()),
    errorMiddleware,
  );
  const server = await listen(app);

  try {
    const statuses: number[] = [];
    let retryAfter: string | null = null;
    for (let attempt = 0; attempt < 121; attempt += 1) {
      const response = await fetch(`${server.baseUrl}/me`, {
        headers: { Cookie: "portfolio_access=test-access-token" },
      });
      statuses.push(response.status);
      if (attempt === 120) {
        retryAfter = response.headers.get("Retry-After");
      }
    }

    assert.equal(statuses.filter((status) => status === 200).length, 120);
    assert.equal(statuses[120], 429);
    assert.ok(Number(retryAfter) >= 1);
  } finally {
    await server.close();
  }
});
