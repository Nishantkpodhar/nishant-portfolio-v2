import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import mongoose from "mongoose";
import { ZodError } from "zod";

import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { AuthSessionModel } from "../models/auth-session.model.js";
import { UserModel } from "../models/user.model.js";
import { bcryptPasswordHasher } from "../services/auth.service.js";
import { bootstrapAdminSchema } from "../validators/auth.schemas.js";
import {
  canReadHiddenPassword,
  formatAdminInputError,
  readHiddenPassword,
} from "./admin-create-flow.js";
import { promptForAdminPasswordReset } from "./admin-password-reset-flow.js";

async function askLine(question: string): Promise<string> {
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    return await prompt.question(question);
  } finally {
    prompt.close();
  }
}

async function main(): Promise<void> {
  if (env.NODE_ENV !== "development") {
    throw new Error("Admin password recovery is available only in development mode");
  }
  if (!env.MONGODB_URI) {
    throw new Error("Configure MONGODB_URI before resetting an admin password");
  }
  if (!env.MONGODB_DB_NAME) {
    throw new Error("Set MONGODB_DB_NAME to the exact local database before resetting an admin password");
  }
  if (!canReadHiddenPassword(stdin)) {
    throw new Error("Run this command in an interactive terminal to enter the password securely");
  }

  try {
    await connectDatabase();
    if (mongoose.connection.name !== env.MONGODB_DB_NAME) {
      throw new Error("Connected database does not match MONGODB_DB_NAME");
    }

    const email = bootstrapAdminSchema.pick({ email: true }).parse({
      email: await askLine("Admin email: "),
    }).email;
    const admin = await UserModel.findOne({ email, bootstrapAdmin: true })
      .select("_id email")
      .lean()
      .exec();
    if (!admin) throw new Error("Bootstrap Admin account not found");

    const password = await promptForAdminPasswordReset(admin.email, env.MONGODB_DB_NAME, {
      askLine,
      askHidden: (question) => readHiddenPassword(stdin, stdout, question),
      write: (message) => stdout.write(message),
    });
    if (password === null) return;

    const passwordHash = await bcryptPasswordHasher.hash(password);
    const now = new Date();
    const update = await UserModel.updateOne(
      { _id: admin._id, bootstrapAdmin: true },
      { $set: { passwordHash, passwordChangedAt: now } },
    ).exec();
    if (update.matchedCount !== 1) throw new Error("Bootstrap Admin account changed during recovery");

    const persistedAdmin = await UserModel.findOne({
      _id: admin._id,
      bootstrapAdmin: true,
    })
      .select("+passwordHash")
      .lean()
      .exec();
    if (
      !persistedAdmin ||
      !await bcryptPasswordHasher.verify(password, persistedAdmin.passwordHash)
    ) {
      throw new Error("Updated Admin password could not be verified");
    }

    try {
      const revoked = await AuthSessionModel.updateMany(
        { userId: admin._id, revokedAt: null },
        { $set: { revokedAt: now } },
      ).exec();
      stdout.write(
        `Admin password reset for ${admin.email}; active sessions revoked: ${revoked.modifiedCount}\n`,
      );
    } catch {
      throw new Error(
        "Password was reset, but active sessions may not all have been revoked. " +
          "Do not rely on existing sessions being signed out.",
      );
    }
  } finally {
    await disconnectDatabase();
  }
}

function safeFailureMessage(error: unknown): string {
  if (error instanceof ZodError) return formatAdminInputError(error);
  if (
    error instanceof Error &&
    [
      "Admin password recovery is available only in development mode",
      "Configure MONGODB_URI before resetting an admin password",
      "Set MONGODB_DB_NAME to the exact local database before resetting an admin password",
      "Run this command in an interactive terminal to enter the password securely",
      "Password input cancelled",
      "Password input ended before completion",
      "Passwords do not match",
      "Bootstrap Admin account not found",
      "Connected database does not match MONGODB_DB_NAME",
      "Updated Admin password could not be verified",
      "Bootstrap Admin account changed during recovery",
      "Password was reset, but active sessions may not all have been revoked. " +
        "Do not rely on existing sessions being signed out.",
    ].includes(error.message)
  ) {
    return error.message;
  }
  return "Admin password recovery failed. Database details and credentials were not printed.";
}

main().catch((error: unknown) => {
  stdout.write(`${safeFailureMessage(error)}\n`);
  process.exitCode = 1;
});
