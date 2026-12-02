import mongoose from "mongoose";
import type { Connection, Model } from "mongoose";

import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { readAdminAccountStatus } from "../services/admin-status.js";

function failureCategory(error: unknown): string {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (/authentication failed|sasl|bad auth/.test(message)) {
    return "Atlas authentication failed; verify the database user credentials and auth source";
  }
  if (/not authorized|unauthorized|permission denied/.test(message)) {
    return "MongoDB connected but the database user lacks required read permissions";
  }
  if (/enotfound|querysrv|srv record|dns/.test(message)) {
    return "DNS/SRV resolution failed; verify the Atlas connection string and DNS access";
  }
  if (/certificate|tls|ssl/.test(message)) {
    return "TLS negotiation failed; verify network TLS support and runtime certificates";
  }
  if (/econnrefused|etimedout|network|server selection/.test(message)) {
    return "MongoDB server selection failed; verify Atlas IP access and outbound network access";
  }
  return "MongoDB diagnostic operation failed";
}

async function verifyModel<T>(
  model: Model<T>,
  database: NonNullable<Connection["db"]>,
): Promise<boolean> {
  const registered = mongoose.modelNames().includes(model.modelName);
  if (!registered) {
    console.error(`FAIL: model ${model.modelName} is not registered.`);
    return false;
  }

  try {
    const collectionName = model.collection.name;
    const collectionExists = await database
      .listCollections({ name: collectionName }, { nameOnly: true })
      .hasNext();
    const actualIndexes = collectionExists ? await model.collection.indexes() : [];
    const missingIndexes = collectionExists
      ? model.schema.indexes().filter(([keys, options]) =>
          !actualIndexes.some(
            (index) =>
              JSON.stringify(index.key) === JSON.stringify(keys) &&
              (options.unique === undefined || index.unique === options.unique) &&
              (options.sparse === undefined || index.sparse === options.sparse) &&
              (options.expireAfterSeconds === undefined ||
                index.expireAfterSeconds === options.expireAfterSeconds) &&
              (options.partialFilterExpression === undefined ||
                JSON.stringify(index.partialFilterExpression) ===
                  JSON.stringify(options.partialFilterExpression)),
          ),
        )
      : model.schema.indexes();

    await model.findOne().select({ _id: 1 }).lean().exec();
    if (!collectionExists) {
      console.log(`PARTIAL: ${model.modelName} read succeeded; collection/indexes are not initialized.`);
      return false;
    }
    if (missingIndexes.length > 0) {
      console.error(`FAIL: ${model.modelName} is missing ${missingIndexes.length} schema index(es).`);
      return false;
    }

    console.log(`PASS: ${model.modelName} registered, read succeeded, schema indexes verified.`);
    return true;
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(`FAIL: ${model.modelName}: ${failureCategory(error)} (${errorType}).`);
    return false;
  }
}

async function runDiagnostic(): Promise<boolean> {
  if (!env.MONGODB_URI) {
    console.error("BLOCKED: MONGODB_URI is unset; no database connection was attempted.");
    return false;
  }

  let connected = false;
  let passed = true;
  try {
    // Keep model initialization from creating collections or indexes.
    mongoose.set("autoCreate", false);
    mongoose.set("autoIndex", false);
    const models = await import("../models/index.js");
    const connection = await connectDatabase();
    connected = true;
    const database = connection.db;
    if (!database) {
      console.error("FAIL: MongoDB connected without a selected database.");
      passed = false;
    } else {
      console.log(`CONNECTED: database=${connection.name || "(URI default)"}`);
      if (env.MONGODB_DB_NAME && connection.name !== env.MONGODB_DB_NAME) {
        console.error("FAIL: Connected database does not match MONGODB_DB_NAME.");
        passed = false;
      } else {
        console.log("DATABASE NAME: matches configured selection.");
      }

      const adminStatus = await readAdminAccountStatus(database);
      console.log(
        `ADMIN COLLECTION: ${adminStatus.collectionAvailable ? "available" : "not initialized"}.`,
      );
      console.log(`ACTIVE ADMIN ACCOUNTS: ${adminStatus.activeAdminCount}`);

      const modelChecks = [
        () => verifyModel(models.UserModel, database),
        () => verifyModel(models.AuthSessionModel, database),
        () => verifyModel(models.AboutModel, database),
        () => verifyModel(models.SkillModel, database),
        () => verifyModel(models.ExperienceModel, database),
        () => verifyModel(models.ProjectModel, database),
        () => verifyModel(models.MessageModel, database),
        () => verifyModel(models.SettingModel, database),
        () => verifyModel(models.MediaModel, database),
        () => verifyModel(models.VisitorSessionModel, database),
        () => verifyModel(models.PageViewModel, database),
      ];
      for (const check of modelChecks) {
        passed = (await check()) && passed;
      }
    }
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(`FAIL: ${failureCategory(error)} (${errorType}).`);
    passed = false;
  } finally {
    if (connected || mongoose.connection.readyState !== 0) {
      try {
        await disconnectDatabase();
        console.log("DISCONNECTED: MongoDB connection closed cleanly.");
      } catch (error) {
        const errorType = error instanceof Error ? error.name : "UnknownError";
        console.error(`FAIL: MongoDB disconnect failed (${errorType}).`);
        passed = false;
      }
    }
  }
  return passed;
}

runDiagnostic().then((passed) => {
  process.exitCode = passed ? 0 : 1;
});
