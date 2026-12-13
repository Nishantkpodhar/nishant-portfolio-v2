import mongoose from "mongoose";
import type { Connection, Model } from "mongoose";

import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import {
  parseIndexCommandArguments,
  type IndexCommandOptions,
} from "../db/index-command-options.js";
import {
  findUniqueIndexDuplicates,
  hasInvalidDateValues,
  indexMatchesSchema,
} from "../db/index-guard.js";

interface IndexTarget {
  modelName: string;
  collectionName: string;
  inspect: () => Promise<{
    exists: boolean;
    actualIndexes: Array<{
      name?: string;
      key: Record<string, unknown>;
      unique?: boolean;
      sparse?: boolean;
      expireAfterSeconds?: number;
    }>;
    missingCount: number;
    missingTtlFields: string[];
    unexpectedTtlCount: number;
  }>;
  findDuplicates: () => ReturnType<typeof findUniqueIndexDuplicates>;
  checkTtlFields: (fields: string[]) => Promise<string[]>;
  createIndexes: () => Promise<unknown>;
}

function makeIndexTarget<T>(
  model: Model<T>,
  database: NonNullable<Connection["db"]>,
): IndexTarget {
  return {
    modelName: model.modelName,
    collectionName: model.collection.name,
    async inspect() {
      const exists = await database
        .listCollections({ name: model.collection.name }, { nameOnly: true })
        .hasNext();
      const actualIndexes = exists ? await model.collection.indexes() : [];
      const missingIndexes = model.schema.indexes().filter(
        ([keys, options]) =>
          !actualIndexes.some((index) => indexMatchesSchema(index, keys, options)),
      );
      const missingTtlFields = missingIndexes.flatMap(([keys, options]) =>
        options.expireAfterSeconds === undefined ? [] : Object.keys(keys),
      );
      const schemaIndexes = model.schema.indexes();
      const unexpectedTtlCount = actualIndexes.filter(
        (actual) =>
          actual.expireAfterSeconds !== undefined &&
          !schemaIndexes.some(([keys, options]) =>
            indexMatchesSchema(actual, keys, options),
          ),
      ).length;
      return {
        exists,
        actualIndexes,
        missingCount: missingIndexes.length,
        missingTtlFields,
        unexpectedTtlCount,
      };
    },
    findDuplicates: () => findUniqueIndexDuplicates(model, database),
    async checkTtlFields(fields) {
      if (fields.length === 0) return [];
      const invalidFields: string[] = [];
      for (const field of fields) {
        if (model.schema.path(field)?.instance !== "Date") {
          invalidFields.push(field);
        } else if (
          (await database
            .listCollections({ name: model.collection.name }, { nameOnly: true })
            .hasNext()) &&
          (await hasInvalidDateValues(model, field))
        ) {
          invalidFields.push(field);
        }
      }
      return invalidFields;
    },
    createIndexes: () => model.createIndexes(),
  };
}

async function run(options: IndexCommandOptions): Promise<boolean> {
  if (!env.MONGODB_URI) {
    console.error("BLOCKED: MONGODB_URI is unset; no database connection was attempted.");
    return false;
  }
  if (options.apply && (!env.MONGODB_DB_NAME || options.confirmDatabase !== env.MONGODB_DB_NAME)) {
    console.error("BLOCKED: --apply requires --confirm-database to exactly match MONGODB_DB_NAME.");
    return false;
  }

  let connected = false;
  let passed = true;
  try {
    mongoose.set("autoCreate", false);
    mongoose.set("autoIndex", false);
    const models = await import("../models/index.js");
    const connection = await connectDatabase({ autoCreate: false, autoIndex: false });
    connected = true;

    if (!connection.db) {
      console.error("FAIL: MongoDB connected without a selected database.");
      return false;
    }
    if (options.apply && connection.name !== options.confirmDatabase) {
      console.error("BLOCKED: selected database does not match --confirm-database.");
      return false;
    }

    console.log(`CONNECTED: database=${connection.name || "(URI default)"}`);
    const targets = [
      makeIndexTarget(models.UserModel, connection.db),
      makeIndexTarget(models.AuthSessionModel, connection.db),
      makeIndexTarget(models.AboutModel, connection.db),
      makeIndexTarget(models.SkillModel, connection.db),
      makeIndexTarget(models.ExperienceModel, connection.db),
      makeIndexTarget(models.ProjectModel, connection.db),
      makeIndexTarget(models.MessageModel, connection.db),
      makeIndexTarget(models.SettingModel, connection.db),
      makeIndexTarget(models.MediaModel, connection.db),
      makeIndexTarget(models.VisitorSessionModel, connection.db),
      makeIndexTarget(models.PageViewModel, connection.db),
      makeIndexTarget(models.RateLimitCounterModel, connection.db),
    ];

    const initialPlans = [];
    for (const target of targets) {
      const plan = await target.inspect();
      initialPlans.push({ target, plan });
      console.log(
        `${plan.missingCount === 0 ? "PASS" : "PLAN"}: ${target.modelName} collection=${target.collectionName} exists=${plan.exists} missingIndexes=${plan.missingCount} missingTtlIndexes=${plan.missingTtlFields.length} unexpectedTtlIndexes=${plan.unexpectedTtlCount}.`,
      );
      for (const index of plan.actualIndexes) {
        console.log(
          `INDEX: ${target.collectionName}.${index.name ?? "(unnamed)"} key=${JSON.stringify(index.key)}${index.unique ? " unique=true" : ""}${index.sparse ? " sparse=true" : ""}${index.expireAfterSeconds !== undefined ? ` expireAfterSeconds=${index.expireAfterSeconds}` : ""}.`,
        );
      }
    }

    if (!options.apply) {
      console.log("READ ONLY: no collection or index changes were made.");
      return initialPlans.every(
        ({ plan }) => plan.missingCount === 0 && plan.unexpectedTtlCount === 0,
      );
    }

    if (initialPlans.some(({ plan }) => plan.unexpectedTtlCount > 0)) {
      console.error("BLOCKED: unexpected TTL indexes require review before index creation.");
      return false;
    }
    if (
      initialPlans.some(({ plan }) => plan.missingTtlFields.length > 0) &&
      !options.allowTtlIndexes
    ) {
      console.error(
        "BLOCKED: missing TTL indexes require the explicit --allow-ttl-indexes flag; index creation may expire existing documents.",
      );
      return false;
    }

    for (const { target, plan } of initialPlans) {
      const invalidFields = await target.checkTtlFields(plan.missingTtlFields);
      if (invalidFields.length > 0) {
        console.error(
          `BLOCKED: ${target.modelName} has non-Date values for TTL fields ${invalidFields.join(", ")}.`,
        );
        passed = false;
      }
    }
    if (!passed) {
      console.error("BLOCKED: TTL field data must be reviewed before index creation.");
      return false;
    }

    for (const { target, plan } of initialPlans) {
      if (plan.missingCount === 0) continue;
      const duplicates = await target.findDuplicates();
      if (duplicates.length > 0) {
        for (const duplicate of duplicates) {
          const count = duplicate.sampleIsCapped
            ? `at least ${duplicate.duplicateGroups}`
            : String(duplicate.duplicateGroups);
          console.error(
            `FAIL: ${target.modelName} has ${count} duplicate group(s) for unique index fields ${duplicate.fields.join(", ")}; values are suppressed.`,
          );
        }
        passed = false;
      }
    }
    if (!passed) {
      console.error("BLOCKED: duplicate unique keys must be resolved before index creation.");
      return false;
    }

    for (const { target, plan } of initialPlans) {
      if (plan.missingCount > 0) {
        await target.createIndexes();
        console.log(`APPLIED: schema indexes for ${target.modelName}.`);
      }
    }

    for (const target of targets) {
      const plan = await target.inspect();
      if (plan.missingCount > 0 || plan.unexpectedTtlCount > 0) {
        console.error(
          `FAIL: ${target.modelName} still has ${plan.missingCount} missing schema index(es) and ${plan.unexpectedTtlCount} unexpected TTL index(es).`,
        );
        passed = false;
      }
    }
    if (passed) console.log("PASS: all declared schema indexes are present.");
  } catch (error) {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(`FAIL: database index operation failed (${errorType}).`);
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

let options: IndexCommandOptions | undefined;
try {
  options = parseIndexCommandArguments(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : "Invalid command arguments");
  process.exitCode = 1;
}

if (options) {
  run(options).then((passed) => {
    process.exitCode = passed ? 0 : 1;
  });
}
