import { Types } from "mongoose";

import { AuthSessionModel } from "../models/auth-session.model.js";
import { UserModel } from "../models/user.model.js";
import type {
  AuthRepository,
  AuthSessionRecord,
  AuthUserRecord,
  BootstrapAdminInput,
} from "./auth.service.js";

function mapUser(
  user: {
    _id: Types.ObjectId;
    email: string;
    displayName: string;
    status: "active" | "disabled";
    passwordHash?: string;
  } | null,
): AuthUserRecord | null {
  if (!user) return null;
  return {
    id: user._id.toString(),
    email: user.email,
    displayName: user.displayName,
    status: user.status,
    ...(user.passwordHash ? { passwordHash: user.passwordHash } : {}),
  };
}

function mapSession(session: {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  lastUsedAt: Date;
} | null): AuthSessionRecord | null {
  if (!session) return null;
  return {
    id: session._id.toString(),
    userId: session.userId.toString(),
    refreshTokenHash: session.refreshTokenHash,
    expiresAt: session.expiresAt,
    revokedAt: session.revokedAt,
    lastUsedAt: session.lastUsedAt,
  };
}

export class MongoAuthRepository implements AuthRepository {
  async countUsers(): Promise<number> {
    return UserModel.countDocuments({}).exec();
  }

  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    const user = await UserModel.findOne({ email }).select("+passwordHash").exec();
    return mapUser(user);
  }

  async findUserById(id: string): Promise<AuthUserRecord | null> {
    const user = await UserModel.findById(id).exec();
    return mapUser(user);
  }

  async createBootstrapAdmin(input: BootstrapAdminInput): Promise<AuthUserRecord> {
    const user = await UserModel.create({
      ...input,
      bootstrapAdmin: true,
      status: "active",
    });
    const record = mapUser(user);
    if (!record) throw new Error("Created admin account could not be loaded");
    return record;
  }

  async updateLastLogin(userId: string, lastLoginAt: Date): Promise<void> {
    await UserModel.updateOne({ _id: userId }, { $set: { lastLoginAt } }).exec();
  }

  async createSession(
    session: Omit<AuthSessionRecord, "lastUsedAt" | "revokedAt">,
    now: Date,
  ): Promise<void> {
    await AuthSessionModel.create({
      _id: new Types.ObjectId(session.id),
      userId: new Types.ObjectId(session.userId),
      refreshTokenHash: session.refreshTokenHash,
      expiresAt: session.expiresAt,
      lastUsedAt: now,
      revokedAt: null,
    });
  }

  async findSessionById(id: string): Promise<AuthSessionRecord | null> {
    const session = await AuthSessionModel.findById(id)
      .select("+refreshTokenHash")
      .exec();
    return mapSession(session);
  }

  async rotateSession(
    id: string,
    currentHash: string,
    nextHash: string,
    now: Date,
  ): Promise<AuthSessionRecord | null> {
    const session = await AuthSessionModel.findOneAndUpdate(
      { _id: id, refreshTokenHash: currentHash, revokedAt: null, expiresAt: { $gt: now } },
      { $set: { refreshTokenHash: nextHash, lastUsedAt: now } },
      { returnDocument: "after" },
    )
      .select("+refreshTokenHash")
      .exec();
    return mapSession(session);
  }

  async revokeSession(id: string, revokedAt: Date): Promise<void> {
    await AuthSessionModel.updateOne(
      { _id: id, revokedAt: null },
      { $set: { revokedAt } },
    ).exec();
  }

  async disableUser(id: string): Promise<AuthUserRecord | null> {
    const user = await UserModel.findByIdAndUpdate(
      id,
      { $set: { status: "disabled" } },
      { returnDocument: "after" },
    ).exec();
    return mapUser(user);
  }

  async revokeUserSessions(userId: string, revokedAt: Date): Promise<void> {
    await AuthSessionModel.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt } },
    ).exec();
  }
}
