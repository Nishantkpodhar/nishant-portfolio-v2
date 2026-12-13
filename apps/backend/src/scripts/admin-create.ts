import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { ZodError } from "zod";

import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { AuthSessionModel } from "../models/auth-session.model.js";
import { UserModel } from "../models/user.model.js";
import { MongoAuthRepository } from "../services/auth.repository.js";
import { AuthService } from "../services/auth.service.js";
import { ApiError } from "../utils/api-error.js";
import {
  canReadHiddenPassword,
  createVerifiedBootstrapAdmin,
  formatAdminInputError,
  promptForBootstrapAdmin,
  readHiddenPassword,
} from "./admin-create-flow.js";

async function askLine(question: string): Promise<string> {
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    return await prompt.question(question);
  } finally {
    prompt.close();
  }
}

async function askHidden(question: string): Promise<string> {
  return readHiddenPassword(stdin, stdout, question);
}

async function main(): Promise<void> {
  if (!env.AUTH_ACCESS_TOKEN_SECRET) {
    throw new Error("Configure AUTH_ACCESS_TOKEN_SECRET before creating an admin");
  }
  if (!env.MONGODB_URI) {
    throw new Error("Configure MONGODB_URI before creating an admin");
  }
  if (!canReadHiddenPassword(stdin)) {
    throw new Error("Run this command in an interactive terminal to enter the password securely");
  }

  const input = await promptForBootstrapAdmin({
    askLine,
    askHidden,
    write: (message) => stdout.write(message),
  });
  if (!input) return;

  const service = new AuthService(new MongoAuthRepository(), {
    accessTokenSecret: env.AUTH_ACCESS_TOKEN_SECRET,
    accessTokenTtlSeconds: env.AUTH_ACCESS_TOKEN_TTL_SECONDS,
    refreshTokenTtlDays: env.AUTH_REFRESH_TOKEN_TTL_DAYS,
  });
  const admin = await createVerifiedBootstrapAdmin(input, {
    connect: async () => {
      await connectDatabase();
      await UserModel.init();
      await AuthSessionModel.init();
    },
    create: (bootstrapInput) => service.createBootstrapAdmin(bootstrapInput),
    isPersisted: async (email) => Boolean(
      await UserModel.findOne({ email, status: "active", bootstrapAdmin: true })
        .select({ _id: 1 })
        .lean()
        .exec(),
    ),
    disconnect: disconnectDatabase,
  });
  stdout.write(`Initial admin created: ${admin.email}\n`);
}

function isMongoConnectionFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = "code" in error ? error.code : undefined;
  return (
    code === "ECONNREFUSED" ||
    /Mongo(ServerSelection|Network)Error|MongooseServerSelectionError/.test(error.name) ||
    /ECONNREFUSED|server selection timed out/i.test(error.message)
  );
}

function safeFailureMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof ZodError) return formatAdminInputError(error);
  if (
    error instanceof Error &&
    [
      "Configure AUTH_ACCESS_TOKEN_SECRET before creating an admin",
      "Configure MONGODB_URI before creating an admin",
      "Run this command in an interactive terminal to enter the password securely",
      "Password input cancelled",
      "Passwords do not match",
      "Password input ended before completion",
      "Created Admin account could not be verified in MongoDB.",
    ].includes(error.message)
  ) {
    return error.message;
  }
  if (isMongoConnectionFailure(error)) {
    return "Could not connect to MongoDB. Start the local MongoDB service and verify " +
      "MONGODB_URI and MONGODB_DB_NAME. No Admin account was created.";
  }
  return "Admin provisioning failed. Database details and credentials were not printed.";
}

main().catch((error: unknown) => {
  stdout.write(`${safeFailureMessage(error)}\n`);
  process.exitCode = 1;
});
