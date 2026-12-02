import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";

import { ApiError } from "../utils/api-error.js";

const bcryptCost = 12;
const jwtIssuer = "nishant-portfolio-backend";
const jwtAudience = "nishant-portfolio-admin";
const sessionIdPattern = /^[a-f\d]{24}$/i;

export interface AuthUserRecord {
  id: string;
  email: string;
  displayName: string;
  status: "active" | "disabled";
  passwordHash?: string;
}

export interface AuthSessionRecord {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  lastUsedAt: Date;
}

export interface BootstrapAdminInput {
  email: string;
  displayName: string;
  passwordHash: string;
  passwordChangedAt: Date;
}

export interface AuthRepository {
  countUsers(): Promise<number>;
  findUserByEmail(email: string): Promise<AuthUserRecord | null>;
  findUserById(id: string): Promise<AuthUserRecord | null>;
  createBootstrapAdmin(input: BootstrapAdminInput): Promise<AuthUserRecord>;
  updateLastLogin(userId: string, lastLoginAt: Date): Promise<void>;
  createSession(
    session: Omit<AuthSessionRecord, "lastUsedAt" | "revokedAt">,
    now: Date,
  ): Promise<void>;
  findSessionById(id: string): Promise<AuthSessionRecord | null>;
  rotateSession(
    id: string,
    currentHash: string,
    nextHash: string,
    now: Date,
  ): Promise<AuthSessionRecord | null>;
  revokeSession(id: string, revokedAt: Date): Promise<void>;
  disableUser(id: string): Promise<AuthUserRecord | null>;
  revokeUserSessions(userId: string, revokedAt: Date): Promise<void>;
}

export interface PublicAdmin {
  id: string;
  email: string;
  displayName: string;
}

export interface IssuedSession {
  user: PublicAdmin;
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface AuthConfiguration {
  accessTokenSecret: string;
  accessTokenTtlSeconds: number;
  refreshTokenTtlDays: number;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, passwordHash: string): Promise<boolean>;
}

export const bcryptPasswordHasher: PasswordHasher = {
  hash: (password) => hash(password, bcryptCost),
  verify: (password, passwordHash) => compare(password, passwordHash),
};

export class AuthService {
  private readonly signingKey: Uint8Array;

  constructor(
    private readonly repository: AuthRepository,
    private readonly configuration: AuthConfiguration,
    private readonly now: () => Date = () => new Date(),
    private readonly passwordHasher: PasswordHasher = bcryptPasswordHasher,
  ) {
    this.signingKey = new TextEncoder().encode(configuration.accessTokenSecret);
    if (this.signingKey.byteLength < 32) {
      throw new Error("Authentication signing secret must be at least 32 bytes");
    }
  }

  async createBootstrapAdmin(input: {
    email: string;
    displayName: string;
    password: string;
  }): Promise<PublicAdmin> {
    if (await this.repository.countUsers() > 0) {
      throw new ApiError(409, "An admin account already exists", "ADMIN_ALREADY_PROVISIONED");
    }

    const email = input.email.trim().toLowerCase();
    try {
      const user = await this.repository.createBootstrapAdmin({
        email,
        displayName: input.displayName.trim(),
        passwordHash: await this.passwordHasher.hash(input.password),
        passwordChangedAt: this.now(),
      });
      return this.toPublicAdmin(user);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ApiError(409, "An admin account already exists", "ADMIN_ALREADY_PROVISIONED");
      }
      throw error;
    }
  }

  async login(email: string, password: string): Promise<IssuedSession | null> {
    const user = await this.repository.findUserByEmail(email.trim().toLowerCase());
    if (!user?.passwordHash) {
      await this.passwordHasher.hash(password);
      return null;
    }

    const passwordMatches = await this.passwordHasher.verify(password, user.passwordHash);
    if (!passwordMatches || user.status !== "active") return null;

    const now = this.now();
    await this.repository.updateLastLogin(user.id, now);
    const sessionId = randomBytes(12).toString("hex");
    const refreshToken = this.newRefreshToken(sessionId);
    const refreshExpiresAt = this.refreshExpiry(now);

    await this.repository.createSession(
      {
        id: sessionId,
        userId: user.id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt: refreshExpiresAt,
      },
      now,
    );

    return {
      user: this.toPublicAdmin(user),
      accessToken: await this.createAccessToken(user.id, sessionId),
      refreshToken,
      refreshExpiresAt,
    };
  }

  async refresh(refreshToken: string | undefined): Promise<IssuedSession | null> {
    const sessionId = getSessionId(refreshToken);
    if (!refreshToken || !sessionId) return null;

    const now = this.now();
    const session = await this.repository.findSessionById(sessionId);
    if (!session || session.revokedAt || session.expiresAt <= now) return null;

    const user = await this.repository.findUserById(session.userId);
    if (!user || user.status !== "active") {
      await this.repository.revokeSession(session.id, now);
      return null;
    }

    const presentedHash = hashRefreshToken(refreshToken);
    if (!safeHashEquals(presentedHash, session.refreshTokenHash)) {
      await this.repository.revokeSession(session.id, now);
      return null;
    }

    const rotatedToken = this.newRefreshToken(session.id);
    const rotated = await this.repository.rotateSession(
      session.id,
      session.refreshTokenHash,
      hashRefreshToken(rotatedToken),
      now,
    );
    if (!rotated) {
      const current = await this.repository.findSessionById(session.id);
      if (
        current &&
        !current.revokedAt &&
        current.expiresAt > now &&
        !safeHashEquals(current.refreshTokenHash, session.refreshTokenHash)
      ) {
        await this.repository.revokeSession(session.id, now);
      }
      return null;
    }

    return {
      user: this.toPublicAdmin(user),
      accessToken: await this.createAccessToken(user.id, session.id),
      refreshToken: rotatedToken,
      refreshExpiresAt: rotated.expiresAt,
    };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    const sessionId = getSessionId(refreshToken);
    if (sessionId) await this.repository.revokeSession(sessionId, this.now());
  }

  async authenticateAccessToken(accessToken: string | undefined): Promise<PublicAdmin | null> {
    if (!accessToken) return null;

    let subject: string;
    let sessionId: string;
    try {
      const verified = await jwtVerify(accessToken, this.signingKey, {
        issuer: jwtIssuer,
        audience: jwtAudience,
        algorithms: ["HS256"],
      });
      if (typeof verified.payload.sub !== "string" || typeof verified.payload.sid !== "string") {
        return null;
      }
      subject = verified.payload.sub;
      sessionId = verified.payload.sid;
    } catch {
      return null;
    }

    if (!sessionIdPattern.test(sessionId)) return null;
    const now = this.now();
    const session = await this.repository.findSessionById(sessionId);
    if (
      !session ||
      session.userId !== subject ||
      session.revokedAt ||
      session.expiresAt <= now
    ) {
      return null;
    }

    const user = await this.repository.findUserById(subject);
    return user?.status === "active" ? this.toPublicAdmin(user) : null;
  }

  async disableAdmin(id: string): Promise<void> {
    const user = await this.repository.disableUser(id);
    if (!user) throw new ApiError(404, "Admin account not found", "ADMIN_NOT_FOUND");
    await this.repository.revokeUserSessions(user.id, this.now());
  }

  private async createAccessToken(userId: string, sessionId: string): Promise<string> {
    return new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(userId)
      .setIssuer(jwtIssuer)
      .setAudience(jwtAudience)
      .setIssuedAt()
      .setExpirationTime(`${this.configuration.accessTokenTtlSeconds}s`)
      .sign(this.signingKey);
  }

  private newRefreshToken(sessionId: string): string {
    return `${sessionId}.${randomBytes(32).toString("base64url")}`;
  }

  private refreshExpiry(from: Date): Date {
    return new Date(from.getTime() + this.configuration.refreshTokenTtlDays * 86_400_000);
  }

  private toPublicAdmin(user: AuthUserRecord): PublicAdmin {
    return { id: user.id, email: user.email, displayName: user.displayName };
  }
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function getSessionId(token: string | undefined): string | null {
  if (!token) return null;
  const [sessionId, secret, ...extra] = token.split(".");
  return sessionId &&
    secret &&
    extra.length === 0 &&
    sessionIdPattern.test(sessionId) &&
    /^[A-Za-z0-9_-]{40,}$/.test(secret)
    ? sessionId
    : null;
}

function safeHashEquals(first: string, second: string): boolean {
  const firstBytes = Buffer.from(first, "hex");
  const secondBytes = Buffer.from(second, "hex");
  return firstBytes.length === secondBytes.length && timingSafeEqual(firstBytes, secondBytes);
}

function isDuplicateKeyError(error: unknown): error is { code: number } {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}
