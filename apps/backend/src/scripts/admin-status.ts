import mongoose from "mongoose";
import { stdout } from "node:process";

import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { readAdminAccountStatus } from "../services/admin-status.js";

async function main(): Promise<void> {
  if (!env.MONGODB_URI) {
    throw new Error("Configure MONGODB_URI before checking Admin status");
  }

  mongoose.set("autoCreate", false);
  mongoose.set("autoIndex", false);
  try {
    const connection = await connectDatabase();
    const database = connection.db;
    if (!database) {
      throw new Error("MongoDB connected without a selected database");
    }

    const status = await readAdminAccountStatus(database);
    stdout.write(`MongoDB database: ${connection.name || "(URI default)"}\n`);
    stdout.write(
      `Admin collection: ${status.collectionAvailable ? "available" : "not initialized"}\n`,
    );
    stdout.write(`Active Admin accounts: ${status.activeAdminCount}\n`);
  } finally {
    await disconnectDatabase();
  }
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

main().catch((error: unknown) => {
  const message = error instanceof Error &&
      error.message === "Configure MONGODB_URI before checking Admin status"
    ? error.message
    : isMongoConnectionFailure(error)
      ? "Could not connect to MongoDB. Start the local MongoDB service and verify " +
        "MONGODB_URI and MONGODB_DB_NAME."
      : "Admin status is unavailable. Database details were not printed.";
  stdout.write(`${message}\n`);
  process.exitCode = 1;
});
