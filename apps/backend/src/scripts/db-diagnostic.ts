import mongoose from "mongoose";
import type { Connection, Model } from "mongoose";

import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import {
  findUniqueIndexDuplicates,
  hasInvalidDateValues,
  indexMatchesSchema,
} from "../db/index-guard.js";
import { readAdminAccountStatus } from "../services/admin-status.js";

interface DiagnosticOptions {
  checkDuplicates: boolean;
  checkTtlFields: boolean;
}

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
  options: DiagnosticOptions,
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
    const schemaIndexes = model.schema.indexes();
    const missingIndexes = collectionExists
      ? schemaIndexes.filter(
          ([keys, indexOptions]) =>
            !actualIndexes.some((index) => indexMatchesSchema(index, keys, indexOptions)),
        )
      : schemaIndexes;
    let passed = true;

    await model.findOne().select({ _id: 1 }).lean().exec();
    if (!collectionExists) {
      console.log(`PARTIAL: ${model.modelName} read succeeded; collection/indexes are not initialized.`);
      return false;
    }

    for (const index of actualIndexes) {
      const details = [
        `key=${JSON.stringify(index.key)}`,
        index.unique ? "unique=true" : undefined,
        index.sparse ? "sparse=true" : undefined,
        index.expireAfterSeconds !== undefined
          ? `expireAfterSeconds=${index.expireAfterSeconds}`
          : undefined,
      ].filter(Boolean);
      console.log(`INDEX: ${collectionName}.${index.name} ${details.join(" ")}.`);
    }

    const undeclaredIndexes = actualIndexes.filter(
      (actual) =>
        actual.name !== "_id_" &&
        !schemaIndexes.some(([keys, indexOptions]) =>
          indexMatchesSchema(actual, keys, indexOptions),
        ),
    );
    for (const index of undeclaredIndexes) {
      const message = `REVIEW: ${collectionName}.${index.name} is not declared by the current schema.`;
      if (index.expireAfterSeconds !== undefined) {
        console.error(`FAIL: ${message} Unexpected TTL indexes may delete data.`);
        passed = false;
      } else {
        console.log(message);
      }
    }

    if (missingIndexes.length > 0) {
      console.error(`FAIL: ${model.modelName} is missing ${missingIndexes.length} schema index(es).`);
      passed = false;
    }

    for (const [keys, indexOptions] of schemaIndexes) {
      if (indexOptions.expireAfterSeconds === undefined) continue;
      const fields = Object.keys(keys);
      const field = fields[0];
      if (fields.length !== 1 || !field || model.schema.path(field)?.instance !== "Date") {
        console.error(`FAIL: ${model.modelName} TTL index must target one Date field.`);
        passed = false;
        continue;
      }
      if (options.checkTtlFields) {
        const hasInvalidValues = await hasInvalidDateValues(model, field);
        if (hasInvalidValues) {
          console.error(`FAIL: ${model.modelName}.${field} contains a non-Date TTL value.`);
          passed = false;
        } else {
          console.log(`PASS: ${model.modelName}.${field} contains only Date TTL values.`);
        }
      } else {
        console.log(`NOT CHECKED: ${model.modelName}.${field} document types; use --check-ttl-fields.`);
      }
    }

    if (options.checkDuplicates) {
      const duplicateIndexes = await findUniqueIndexDuplicates(model, database);
      if (duplicateIndexes.length > 0) {
        for (const duplicate of duplicateIndexes) {
          const count = duplicate.sampleIsCapped
            ? `at least ${duplicate.duplicateGroups}`
            : String(duplicate.duplicateGroups);
          console.error(
            `FAIL: ${model.modelName} has ${count} duplicate group(s) for unique index fields ${duplicate.fields.join(", ")}; values are suppressed.`,
          );
        }
        passed = false;
      } else {
        console.log(`PASS: ${model.modelName} unique-index duplicate preflight found no duplicate groups.`);
      }
    } else if (missingIndexes.some(([, indexOptions]) => indexOptions.unique)) {
      console.log(`NOT CHECKED: ${model.modelName} unique-index duplicates; use --check-duplicates.`);
    }

    if (passed) {
      console.log(`PASS: ${model.modelName} registered, read succeeded, schema indexes verified.`);
    }
    return passed;
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(`FAIL: ${model.modelName}: ${failureCategory(error)} (${errorType}).`);
    return false;
  }
}

async function runDiagnostic(options: DiagnosticOptions): Promise<boolean> {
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
    const connection = await connectDatabase({ autoCreate: false, autoIndex: false });
    connected = true;
    const database = connection.db;
    if (!database) {
      console.error("FAIL: MongoDB connected without a selected database.");
      passed = false;
    } else {
      console.log(`CONNECTED: database=${connection.name || "(URI default)"}`);
      const collections = await database.listCollections({}, { nameOnly: true }).toArray();
      console.log(`COLLECTIONS: ${collections.map(({ name }) => name).sort().join(", ") || "(none)"}`);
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
        () => verifyModel(models.UserModel, database, options),
        () => verifyModel(models.AuthSessionModel, database, options),
        () => verifyModel(models.AboutModel, database, options),
        () => verifyModel(models.SkillModel, database, options),
        () => verifyModel(models.ExperienceModel, database, options),
        () => verifyModel(models.ProjectModel, database, options),
        () => verifyModel(models.MessageModel, database, options),
        () => verifyModel(models.SettingModel, database, options),
        () => verifyModel(models.MediaModel, database, options),
        () => verifyModel(models.VisitorSessionModel, database, options),
        () => verifyModel(models.PageViewModel, database, options),
        () => verifyModel(models.RateLimitCounterModel, database, options),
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

const args = process.argv.slice(2);
const validArgs = args.every((argument) =>
  argument === "--check-duplicates" || argument === "--check-ttl-fields",
);

if (!validArgs) {
  console.error("Usage: db:check [--check-duplicates] [--check-ttl-fields]");
  process.exitCode = 1;
} else {
  runDiagnostic({
    checkDuplicates: args.includes("--check-duplicates"),
    checkTtlFields: args.includes("--check-ttl-fields"),
  }).then((passed) => {
    process.exitCode = passed ? 0 : 1;
  });
}
