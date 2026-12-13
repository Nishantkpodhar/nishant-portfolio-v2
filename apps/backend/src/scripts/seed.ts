import mongoose from "mongoose";
import type { Model } from "mongoose";

import { AboutModel } from "../models/about.model.js";
import { AuthSessionModel } from "../models/auth-session.model.js";
import { ExperienceModel } from "../models/experience.model.js";
import { MediaModel } from "../models/media.model.js";
import { MessageModel } from "../models/message.model.js";
import { PageViewModel } from "../models/page-view.model.js";
import { ProjectModel } from "../models/project.model.js";
import { RateLimitCounterModel } from "../models/rate-limit-counter.model.js";
import { SettingModel } from "../models/setting.model.js";
import { SkillModel } from "../models/skill.model.js";
import { UserModel } from "../models/user.model.js";
import { VisitorSessionModel } from "../models/visitor-session.model.js";
import type { SeedDocuments } from "./seed-content.js";
import { buildSeedDocuments } from "./seed-content.js";
import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import {
  findUniqueIndexDuplicates,
  hasInvalidDateValues,
  indexMatchesSchema,
} from "../db/index-guard.js";
import { logger } from "../utils/logger.js";
import { insertOnlyUpsert, parseSeedArguments } from "./seed-safety.js";

const argumentsList = process.argv.slice(2);

class SafeSeedError extends Error {}

interface SeedEntry {
  collection: string;
  key: string;
  document: unknown;
  readExisting: () => Promise<Record<string, unknown> | null>;
  insertIfMissing: () => Promise<void>;
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !["_id", "__v", "createdAt", "updatedAt"].includes(key))
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => [key, stableValue(nested)]),
  );
}

function fingerprint(value: unknown): string {
  return JSON.stringify(stableValue(value));
}

function seedEntries(documents: SeedDocuments): SeedEntry[] {
  const entries: SeedEntry[] = [
    {
      collection: "about",
      key: documents.about.slug,
      document: documents.about,
      readExisting: async () => {
        const record = await AboutModel.findOne({ slug: documents.about.slug }).lean().exec();
        return record as Record<string, unknown> | null;
      },
      insertIfMissing: async () => {
        await AboutModel.bulkWrite([
          insertOnlyUpsert("slug", documents.about.slug, documents.about),
        ]);
      },
    },
    ...documents.skills.map((document) => ({
      collection: "skills",
      key: document.slug,
      document,
      readExisting: async () => {
        const record = await SkillModel.findOne({ slug: document.slug }).lean().exec();
        return record as Record<string, unknown> | null;
      },
      insertIfMissing: async () => {
        await SkillModel.bulkWrite([insertOnlyUpsert("slug", document.slug, document)]);
      },
    })),
    ...documents.experiences.map((document) => ({
      collection: "experiences",
      key: document.slug,
      document,
      readExisting: async () => {
        const record = await ExperienceModel.findOne({ slug: document.slug }).lean().exec();
        return record as Record<string, unknown> | null;
      },
      insertIfMissing: async () => {
        await ExperienceModel.bulkWrite([insertOnlyUpsert("slug", document.slug, document)]);
      },
    })),
    ...documents.projects.map((document) => ({
      collection: "projects",
      key: document.slug,
      document,
      readExisting: async () => {
        const record = await ProjectModel.findOne({ slug: document.slug }).lean().exec();
        return record as Record<string, unknown> | null;
      },
      insertIfMissing: async () => {
        await ProjectModel.bulkWrite([insertOnlyUpsert("slug", document.slug, document)]);
      },
    })),
    {
      collection: "settings",
      key: documents.setting.key,
      document: documents.setting,
      readExisting: async () => {
        const record = await SettingModel.findOne({ key: documents.setting.key }).lean().exec();
        return record as Record<string, unknown> | null;
      },
      insertIfMissing: async () => {
        await SettingModel.bulkWrite([
          insertOnlyUpsert("key", documents.setting.key, documents.setting),
        ]);
      },
    },
  ];

  return entries;
}

async function validateSeedDocuments(documents: SeedDocuments): Promise<void> {
  const validations = [
    { label: documents.about.slug, validate: new AboutModel(documents.about).validate() },
    ...documents.skills.map((document) => ({
      label: document.slug,
      validate: new SkillModel(document).validate(),
    })),
    ...documents.experiences.map((document) => ({
      label: document.slug,
      validate: new ExperienceModel(document).validate(),
    })),
    ...documents.projects.map((document) => ({
      label: document.slug,
      validate: new ProjectModel(document).validate(),
    })),
    { label: documents.setting.key, validate: new SettingModel(documents.setting).validate() },
  ];

  for (const { label, validate } of validations) {
    try {
      await validate;
    } catch (error: unknown) {
      if (error instanceof mongoose.Error.ValidationError) {
        throw new SafeSeedError(
          `Seed record "${label}" failed validation at: ${Object.keys(error.errors).join(", ")}`,
        );
      }
      throw error;
    }
  }
}

async function buildPlan(entries: SeedEntry[]) {
  const plan = [];
  for (const entry of entries) {
    const existing = await entry.readExisting();
    const status = !existing
      ? "insert"
      : fingerprint(existing) === fingerprint(entry.document)
        ? "unchanged"
        : "conflict";
    plan.push({ collection: entry.collection, key: entry.key, status, entry });
  }
  return plan;
}

async function verifyIndexCandidates<T>(
  model: Model<T>,
  database: NonNullable<Awaited<ReturnType<typeof connectDatabase>>["db"]>,
  allowTtlIndexes: boolean,
): Promise<void> {
  const collectionExists = await database
    .listCollections({ name: model.collection.name }, { nameOnly: true })
    .hasNext();
  const actualIndexes = collectionExists ? await model.collection.indexes() : [];
  const schemaIndexes = model.schema.indexes();

  if (
    actualIndexes.some(
      (actual) =>
        actual.expireAfterSeconds !== undefined &&
        !schemaIndexes.some(([keys, options]) =>
          indexMatchesSchema(actual, keys, options),
        ),
    )
  ) {
    throw new SafeSeedError(
      `Index creation stopped: ${model.modelName} has an unexpected TTL index`,
    );
  }

  const missingTtlIndexes = schemaIndexes.filter(
    ([keys, options]) =>
      options.expireAfterSeconds !== undefined &&
      !actualIndexes.some((actual) => indexMatchesSchema(actual, keys, options)),
  );
  if (missingTtlIndexes.length > 0 && !allowTtlIndexes) {
    throw new SafeSeedError(
      "Index creation stopped: missing TTL indexes require --allow-ttl-indexes because existing documents may expire",
    );
  }
  for (const [keys] of missingTtlIndexes) {
    const field = Object.keys(keys)[0];
    if (!field || model.schema.path(field)?.instance !== "Date") {
      throw new SafeSeedError(`Index creation stopped: ${model.modelName} TTL field is not a Date`);
    }
    if (collectionExists && (await hasInvalidDateValues(model, field))) {
      throw new SafeSeedError(
        `Index creation stopped: ${model.modelName}.${field} contains a non-Date TTL value`,
      );
    }
  }

  const duplicates = await findUniqueIndexDuplicates(model, database);
  if (duplicates.length > 0) {
    throw new SafeSeedError(
      `Index creation stopped: ${model.modelName} has duplicate values for a required unique index`,
    );
  }
}

async function initializeIndexes(): Promise<void> {
  const createIndexes = [
    () => AboutModel.createIndexes(),
    () => AuthSessionModel.createIndexes(),
    () => SkillModel.createIndexes(),
    () => ExperienceModel.createIndexes(),
    () => ProjectModel.createIndexes(),
    () => SettingModel.createIndexes(),
    () => MessageModel.createIndexes(),
    () => UserModel.createIndexes(),
    () => MediaModel.createIndexes(),
    () => VisitorSessionModel.createIndexes(),
    () => PageViewModel.createIndexes(),
    () => RateLimitCounterModel.createIndexes(),
  ];

  for (const createIndexesForModel of createIndexes) {
    await createIndexesForModel();
  }
}

async function runSeed(): Promise<void> {
  const options = parseSeedArguments(argumentsList);
  const applyChanges = options.apply;
  if (!env.MONGODB_URI) {
    throw new SafeSeedError("MONGODB_URI is not configured; no seed writes were made");
  }
  if (
    applyChanges &&
    (!env.MONGODB_DB_NAME || options.confirmDatabase !== env.MONGODB_DB_NAME)
  ) {
    throw new SafeSeedError(
      "--apply requires --confirm-database to exactly match the configured MONGODB_DB_NAME",
    );
  }

  const documents = buildSeedDocuments();
  await validateSeedDocuments(documents);
  const entries = seedEntries(documents);

  mongoose.set("autoIndex", false);
  mongoose.set("autoCreate", false);
  const connection = await connectDatabase({ autoCreate: false, autoIndex: false });

  try {
    if (applyChanges && connection.name !== options.confirmDatabase) {
      throw new SafeSeedError(
        "Seed stopped without writing: selected database does not match --confirm-database",
      );
    }
    const plan = await buildPlan(entries);
    const counts = {
      records: plan.length,
      insert: plan.filter(({ status }) => status === "insert").length,
      unchanged: plan.filter(({ status }) => status === "unchanged").length,
      conflicts: plan.filter(({ status }) => status === "conflict").length,
    };

    if (!applyChanges) {
      console.info(JSON.stringify({
        mode: "dry-run",
        database: env.MONGODB_DB_NAME ?? "connection-default",
        counts,
        records: plan.map(({ collection, key, status }) => ({ collection, key, status })),
      }));
      return;
    }

    if (counts.conflicts > 0) {
      throw new SafeSeedError(
        `Seed stopped without writing: ${counts.conflicts} existing record(s) conflict with the source`,
      );
    }

    if (!connection.db) {
      throw new SafeSeedError("No MongoDB database is selected; no seed writes were made");
    }
    const database = connection.db;
    const indexChecks = [
      () => verifyIndexCandidates(AboutModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(AuthSessionModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(SkillModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(ExperienceModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(ProjectModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(SettingModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(MessageModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(UserModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(MediaModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(VisitorSessionModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(PageViewModel, database, options.allowTtlIndexes),
      () => verifyIndexCandidates(RateLimitCounterModel, database, options.allowTtlIndexes),
    ];
    for (const check of indexChecks) await check();
    await initializeIndexes();
    for (const item of plan) {
      if (item.status === "insert") await item.entry.insertIfMissing();
    }

    console.info(JSON.stringify({
      mode: "apply",
      database: env.MONGODB_DB_NAME ?? "connection-default",
      counts,
    }));
  } finally {
    await disconnectDatabase();
  }
}

void runSeed().catch((error: unknown) => {
  logger.error(
    {
      errorType: error instanceof Error ? error.name : "UnknownError",
      ...(error instanceof SafeSeedError ? { detail: error.message } : {}),
    },
    "Seed operation failed",
  );
  process.exitCode = 1;
});
