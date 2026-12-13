import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { AuthSessionModel } from "../models/auth-session.model.js";
import { UserModel } from "../models/user.model.js";

async function main(): Promise<void> {
  const emailIndex = process.argv.indexOf("--email");
  const emailValue = emailIndex >= 0 ? process.argv[emailIndex + 1] : undefined;
  if (!emailValue || !env.MONGODB_URI) {
    throw new Error("Usage: npm run backend:admin:disable -- --email admin@example.com");
  }

  const email = emailValue.trim().toLowerCase();
  const prompt = createInterface({ input: stdin, output: stdout });
  let confirmation: string;
  try {
    confirmation = await prompt.question(`Type ${email} to confirm account disablement: `);
  } finally {
    prompt.close();
  }
  if (confirmation.trim().toLowerCase() !== email) {
    throw new Error("Admin disable cancelled");
  }

  await connectDatabase();
  try {
    const user = await UserModel.findOneAndUpdate(
      { email },
      { $set: { status: "disabled" } },
      { returnDocument: "after" },
    )
      .select("_id email")
      .exec();
    if (!user) throw new Error("Admin account not found");

    await AuthSessionModel.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ).exec();
    process.stdout.write(`Admin disabled and sessions revoked: ${user.email}\n`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  const safeMessages = new Set([
    "Usage: npm run backend:admin:disable -- --email admin@example.com",
    "Admin account not found",
    "Admin disable cancelled",
  ]);
  const message = error instanceof Error && safeMessages.has(error.message)
    ? error.message
    : "Admin disable operation failed. Check database connectivity; sensitive details are not shown.";
  process.stdout.write(`${message}\n`);
  process.exitCode = 1;
});
