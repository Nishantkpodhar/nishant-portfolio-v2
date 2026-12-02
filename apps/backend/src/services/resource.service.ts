import mongoose from "mongoose";
import type { SortOrder } from "mongoose";
import type { ResourceDefinition } from "./resource-definitions.js";

import { contentStatuses } from "../models/model.types.js";
import { MediaModel } from "../models/media.model.js";
import { messageStatuses } from "../models/message.model.js";
import { ApiError } from "../utils/api-error.js";

export interface ListOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  status?: string;
  language_id?: string;
  search?: string;
  from?: string;
  to?: string;
  slug?: string;
  key?: string;
  resourceType?: string;
}

type DatabaseReady = () => boolean;
type MediaReferenceValidator = (urls: string[]) => Promise<void>;

const isDatabaseReady: DatabaseReady = () => mongoose.connection.readyState === 1;

function assertDatabaseAvailable(databaseReady: DatabaseReady): void {
  if (!databaseReady()) {
    throw new ApiError(503, "Database is unavailable", "DATABASE_UNAVAILABLE");
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseRecord(schema: ResourceDefinition["createSchema"], value: unknown) {
  const parsed: unknown = schema.parse(value);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new ApiError(400, "Request body must be an object", "INVALID_BODY");
  }
  return parsed as Record<string, unknown>;
}

function getUpdateRecord(definition: ResourceDefinition, value: unknown) {
  return parseRecord(definition.updateSchema, value);
}

function collectImageUrls(value: unknown, urls: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collectImageUrls(item, urls);
    return urls;
  }
  if (typeof value !== "object" || value === null) return urls;

  for (const [key, nested] of Object.entries(value)) {
    if (key === "image" && typeof nested === "string" && nested.trim()) {
      urls.add(nested.trim());
    }
    collectImageUrls(nested, urls);
  }
  return urls;
}

async function validateMediaReferences(urls: string[]): Promise<void> {
  const found = await MediaModel.find({ url: { $in: urls } }).select("url").lean().exec();
  const knownUrls = new Set(found.map((record) => record.url));
  if (urls.some((url) => !knownUrls.has(url))) {
    throw new ApiError(
      400,
      "Choose image assets from the Media Library",
      "MEDIA_REFERENCE_NOT_FOUND",
    );
  }
}

async function assertMediaReferences(
  definition: ResourceDefinition,
  value: Record<string, unknown>,
  validator: MediaReferenceValidator,
): Promise<void> {
  if (!definition.mediaReferenceFields) return;
  const urls = [...collectImageUrls(value)];
  if (urls.length > 0) await validator(urls);
}

export async function listRecords(
  definition: ResourceDefinition,
  options: ListOptions,
  databaseReady: DatabaseReady = isDatabaseReady,
) {
  assertDatabaseAvailable(databaseReady);

  if (!definition.sortFields.includes(options.sortBy)) {
    throw new ApiError(400, "Unsupported sort field", "INVALID_SORT");
  }

  const filter: Record<string, unknown> = {};
  if (options.status) {
    const allowedStatuses = definition.publishable ? contentStatuses : messageStatuses;
    if (
      !definition.filterFields.includes("status") ||
      !allowedStatuses.some((status) => status === options.status)
    ) {
      throw new ApiError(400, "Unsupported status filter", "INVALID_FILTER");
    }
    filter.status =
      !definition.publishable && options.status === "new"
        ? { $in: ["new", "unread"] }
        : options.status;
  }
  if (options.language_id) {
    if (!definition.filterFields.includes("language_id")) {
      throw new ApiError(400, "Language filtering is not available for this resource", "INVALID_FILTER");
    }
    filter.language_id = options.language_id;
  }
  for (const field of ["slug", "key"] as const) {
    const value = options[field];
    if (value) {
      if (!definition.filterFields.includes(field)) {
        throw new ApiError(400, `Filtering by ${field} is not available`, "INVALID_FILTER");
      }
      filter[field] = value;
    }
  }
  if (options.resourceType) {
    if (!definition.filterFields.includes("resourceType")) {
      throw new ApiError(400, "Filtering by resource type is not available", "INVALID_FILTER");
    }
    filter.resourceType = options.resourceType;
  }
  if (options.from || options.to) {
    if (definition.publishable || !options.from || !options.to) {
      throw new ApiError(400, "Date filtering is only available for contact messages", "INVALID_FILTER");
    }
    const from = new Date(`${options.from}T00:00:00.000Z`);
    const toDay = new Date(`${options.to}T00:00:00.000Z`);
    if (
      !Number.isFinite(from.getTime()) ||
      !Number.isFinite(toDay.getTime()) ||
      from.toISOString().slice(0, 10) !== options.from ||
      toDay.toISOString().slice(0, 10) !== options.to ||
      toDay < from ||
      toDay.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000
    ) {
      throw new ApiError(400, "Invalid message date range", "INVALID_DATE_RANGE");
    }
    filter.createdAt = {
      $gte: from,
      $lt: new Date(toDay.getTime() + 24 * 60 * 60 * 1000),
    };
  }

  if (options.search && definition.searchableFields.length > 0) {
    const search = new RegExp(escapeRegex(options.search), "i");
    filter.$or = definition.searchableFields.map((field) => ({ [field]: search }));
  }

  const sort: Record<string, SortOrder> = {
    [options.sortBy]: options.sortOrder === "asc" ? 1 : -1,
  };
  const skip = (options.page - 1) * options.limit;
  const [items, total] = await Promise.all([
    definition.model.find(filter).sort(sort).skip(skip).limit(options.limit).exec(),
    definition.model.countDocuments(filter).exec(),
  ]);
  return {
    items,
    pagination: {
      page: options.page,
      limit: options.limit,
      total,
      pages: Math.ceil(total / options.limit),
    },
  };
}

export async function getRecord(
  definition: ResourceDefinition,
  id: string,
  databaseReady: DatabaseReady = isDatabaseReady,
) {
  assertDatabaseAvailable(databaseReady);
  const record = await definition.model.findById(id).exec();
  if (!record) {
    throw new ApiError(404, "Record not found", "NOT_FOUND");
  }
  return record;
}

export async function createRecord(
  definition: ResourceDefinition,
  value: unknown,
  databaseReady: DatabaseReady = isDatabaseReady,
  mediaReferenceValidator: MediaReferenceValidator = validateMediaReferences,
) {
  assertDatabaseAvailable(databaseReady);
  const data = parseRecord(definition.createSchema, value);
  await assertMediaReferences(definition, data, mediaReferenceValidator);
  if (definition.publishable) {
    data.status = "draft";
  }
  return definition.model.create(data);
}

export async function updateRecord(
  definition: ResourceDefinition,
  id: string,
  value: unknown,
  databaseReady: DatabaseReady = isDatabaseReady,
  mediaReferenceValidator: MediaReferenceValidator = validateMediaReferences,
) {
  assertDatabaseAvailable(databaseReady);
  const data = getUpdateRecord(definition, value);
  if (Object.keys(data).length === 0) {
    throw new ApiError(400, "At least one field is required", "EMPTY_UPDATE");
  }
  await assertMediaReferences(definition, data, mediaReferenceValidator);

  const record = await getRecord(definition, id, databaseReady);
  if (definition.publishable) {
    const status = record.get("status");
    if (status === "archived") {
      throw new ApiError(409, "Restore the archived record to draft before editing", "ARCHIVED_CONTENT");
    }
    if (status === "published") {
      const current = record.get("pendingChanges");
      const pendingChanges =
        typeof current === "object" && current !== null && !Array.isArray(current)
          ? current as Record<string, unknown>
          : {};
      record.set("pendingChanges", { ...pendingChanges, ...data });
    } else {
      record.set(data);
    }
  } else {
    record.set(data);
  }
  if (!definition.publishable && definition.searchableFields.includes("email") && typeof data.status === "string") {
    const timestamp = new Date();
    if (data.status === "read") record.set("readAt", timestamp);
    if (data.status === "new" || data.status === "unread") {
      record.set("readAt", undefined);
      record.set("archivedAt", undefined);
    }
    if (data.status === "replied") {
      record.set("readAt", timestamp);
      record.set("repliedAt", timestamp);
      record.set("archivedAt", undefined);
    }
    if (data.status === "archived") record.set("archivedAt", timestamp);
  }

  await record.save();
  return record;
}

export async function deleteRecord(
  definition: ResourceDefinition,
  id: string,
  databaseReady: DatabaseReady = isDatabaseReady,
) {
  assertDatabaseAvailable(databaseReady);
  const record = await definition.model.findByIdAndDelete(id).exec();
  if (!record) {
    throw new ApiError(404, "Record not found", "NOT_FOUND");
  }
  return record;
}

type LifecycleAction = "publish" | "republish" | "unpublish" | "archive" | "draft";

export async function transitionRecord(
  definition: ResourceDefinition,
  id: string,
  action: LifecycleAction,
  databaseReady: DatabaseReady = isDatabaseReady,
) {
  assertDatabaseAvailable(databaseReady);
  if (!definition.publishable) {
    throw new ApiError(404, "Publishing action is not available for this resource");
  }

  const record = await getRecord(definition, id, databaseReady);
  const status = record.get("status");
  const pending = record.get("pendingChanges");
  const pendingChanges =
    typeof pending === "object" && pending !== null && !Array.isArray(pending)
      ? pending as Record<string, unknown>
      : undefined;

  if (action === "publish") {
    if (status !== "draft") {
      throw new ApiError(409, "Only draft content can be published", "INVALID_TRANSITION");
    }
    record.set("status", "published");
    record.set("publishedAt", new Date());
    record.set("archivedAt", undefined);
  } else if (action === "republish") {
    if (status !== "published" || !pendingChanges) {
      throw new ApiError(409, "Published content with staged edits is required", "INVALID_TRANSITION");
    }
    record.set(pendingChanges);
    record.set("publishedAt", new Date());
    record.set("pendingChanges", undefined);
  } else if (action === "unpublish" || action === "draft") {
    if (action === "unpublish" && status !== "published") {
      throw new ApiError(409, "Only published content can be unpublished", "INVALID_TRANSITION");
    }
    if (pendingChanges) {
      record.set(pendingChanges);
    }
    record.set("status", "draft");
    record.set("publishedAt", undefined);
    record.set("archivedAt", undefined);
    record.set("pendingChanges", undefined);
  } else {
    if (status === "archived") {
      throw new ApiError(409, "Record is already archived", "INVALID_TRANSITION");
    }
    record.set("status", "archived");
    record.set("archivedAt", new Date());
  }

  await record.save();
  return record;
}
