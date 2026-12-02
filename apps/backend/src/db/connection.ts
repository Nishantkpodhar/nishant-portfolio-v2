import mongoose from "mongoose";
import type { Connection } from "mongoose";

import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

let connectionPromise: Promise<typeof mongoose> | undefined;

mongoose.connection.on("connected", () => {
  logger.info("MongoDB connection established");
});

mongoose.connection.on("disconnected", () => {
  connectionPromise = undefined;
  logger.warn("MongoDB connection closed");
});

mongoose.connection.on("error", (error: unknown) => {
  logger.error(
    { errorType: error instanceof Error ? error.name : "UnknownError" },
    "MongoDB connection error",
  );
});

export async function connectDatabase(): Promise<Connection> {
  if (!env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required to connect to MongoDB");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    const options = env.MONGODB_DB_NAME ? { dbName: env.MONGODB_DB_NAME } : {};
    connectionPromise = mongoose.connect(env.MONGODB_URI, options).catch((error: unknown) => {
      connectionPromise = undefined;
      throw error;
    });
  }

  await connectionPromise;
  return mongoose.connection;
}

export async function disconnectDatabase(): Promise<void> {
  const pendingConnection = connectionPromise;
  try {
    if (pendingConnection) {
      await pendingConnection;
    }
  } finally {
    await mongoose.disconnect();
    connectionPromise = undefined;
  }
}
