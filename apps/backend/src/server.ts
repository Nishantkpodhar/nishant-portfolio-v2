import { createServer } from "node:http";

import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./db/connection.js";
import { logger } from "./utils/logger.js";

const server = createServer(app);
let isShuttingDown = false;

async function startServer(): Promise<void> {
  if (env.MONGODB_URI) {
    await connectDatabase();
  } else {
    logger.warn("MONGODB_URI is not configured; database features are unavailable");
  }

  if (isShuttingDown) {
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const handleError = (error: Error) => {
      server.off("listening", handleListening);
      reject(error);
    };
    const handleListening = () => {
      server.off("error", handleError);
      logger.info({ port: env.PORT, environment: env.NODE_ENV }, "Backend server started");
      resolve();
    };

    server.once("error", handleError);
    server.once("listening", handleListening);
    server.listen(env.PORT, "0.0.0.0");
  });
}

const startup = startServer().catch(async (error: unknown) => {
  logger.error(
    { errorType: error instanceof Error ? error.name : "UnknownError" },
    "Backend server failed to start",
  );
  try {
    await disconnectDatabase();
  } catch (disconnectError: unknown) {
    logger.error(
      {
        errorType: disconnectError instanceof Error ? disconnectError.name : "UnknownError",
      },
      "Database cleanup after startup failure failed",
    );
  }
  process.exitCode = 1;
});

function closeHttpServer(): Promise<void> {
  if (!server.listening) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  logger.info({ signal }, "Graceful shutdown started");

  const timeout = setTimeout(() => {
    logger.error("Graceful shutdown timed out");
    process.exit(1);
  }, 10_000);
  timeout.unref();

  try {
    await startup;
    await closeHttpServer();
    await disconnectDatabase();
    logger.info("Backend server stopped");
  } catch (error: unknown) {
    logger.error(
      { errorType: error instanceof Error ? error.name : "UnknownError" },
      "Graceful shutdown failed",
    );
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
