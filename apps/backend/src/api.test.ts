import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import { z } from "zod";
import type { Request, Response } from "express";
import { env } from "./config/env.js";
import app from "./app.js";
import type { ResourceDefinition, ResourceName } from "./services/resource-definitions.js";
import type {
  ResourceDocument,
  ResourceListQuery,
  ResourceModel,
} from "./services/model-adapter.js";
import { resourceDefinitions } from "./services/resource-definitions.js";
import { resourceSchemas, idParamsSchema, listQuerySchema } from "./validators/admin.schemas.js";
import {
  createRecord,
  deleteRecord,
  getRecord,
  listRecords,
  transitionRecord,
  updateRecord,
} from "./services/resource.service.js";
import { sanitizePublicRecord } from "./controllers/public.controller.js";
import { createPublicController } from "./controllers/public.controller.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { ApiError } from "./utils/api-error.js";

const id = "0123456789abcdef01234567";
const languageIds = ["en", "hi", "de", "fr", "es"] as const;

function translations<T>(select: (language_id: (typeof languageIds)[number]) => T) {
  return languageIds.map((language_id) => ({ language_id, ...select(language_id) }));
}

function createDocument(initial: Record<string, unknown>): ResourceDocument & {
  state: Record<string, unknown>;
} {
  const document = {
    state: { ...initial },
    get(path: string) {
      return this.state[path];
    },
    set(pathOrValues: string | Record<string, unknown>, value?: unknown) {
      if (typeof pathOrValues === "string") {
        this.state[pathOrValues] = value;
      } else {
        Object.assign(this.state, pathOrValues);
      }
    },
    async save() {
      return this;
    },
    toObject() {
      return { ...this.state };
    },
  };
  return document;
}

function createFakeModel(
  initial: ResourceDocument | null = null,
  onCreate?: (value: Record<string, unknown>) => ResourceDocument,
): ResourceModel & {
  listFilter: Record<string, unknown>;
  listSort: Record<string, unknown>;
  listSkip: number;
  listLimit: number;
} {
  let listFilter: Record<string, unknown> = {};
  let listSort: Record<string, unknown> = {};
  let listSkip = 0;
  let listLimit = 0;
  const query: ResourceListQuery = {
    sort: (value) => {
      listSort = value;
      return query;
    },
    skip: (value) => {
      listSkip = value;
      return query;
    },
    limit: (value) => {
      listLimit = value;
      return query;
    },
    exec: async () => [{ record: true }],
  };
  return {
    find(filter) {
      listFilter = filter;
      return query;
    },
    findPublished(filter = {}) {
      listFilter = { ...filter, status: "published" };
      return query;
    },
    findById: () => ({ exec: async () => initial }),
    findByIdAndDelete: () => ({ exec: async () => initial }),
    countDocuments: () => ({ exec: async () => 3 }),
    create: async (value) => onCreate?.(value) ?? createDocument(value),
    get listFilter() {
      return listFilter;
    },
    get listSort() {
      return listSort;
    },
    get listSkip() {
      return listSkip;
    },
    get listLimit() {
      return listLimit;
    },
  };
}

function withModel(
  name: ResourceName,
  model: ResourceModel,
): ResourceDefinition {
  return { ...resourceDefinitions[name], model };
}

test("admin payload schemas require all locales and reject lifecycle field injection", () => {
  const incomplete = resourceSchemas.skills.create.safeParse({
    slug: "typescript",
    order: 0,
    translations: [{ language_id: "en", title: "TypeScript" }],
  });
  assert.equal(incomplete.success, false);

  const lifecycleInjection = resourceSchemas.skills.create.safeParse({
    slug: "typescript",
    order: 0,
    status: "published",
    translations: translations(() => ({ title: "TypeScript" })),
  });
  assert.equal(lifecycleInjection.success, false);
  assert.equal(idParamsSchema.safeParse({ id: "not-an-object-id" }).success, false);
  assert.equal(listQuerySchema.safeParse({ limit: "101" }).success, false);
  assert.equal(listQuerySchema.parse({ page: "2", limit: "10" }).page, 2);
});

test("admin CRUD service creates drafts, filters lists, and returns 404 for missing records", async () => {
  let created: Record<string, unknown> | undefined;
  const model = createFakeModel(null, (value) => {
    created = value;
    return createDocument(value);
  });
  const definition = withModel("skills", model);
  const localizedTranslations = translations((language_id) => ({ title: language_id }));

  await createRecord(definition, {
    slug: "typescript",
    order: 0,
    translations: localizedTranslations,
  }, () => true);
  assert.equal(created?.status, "draft");

  const result = await listRecords(
    definition,
    {
      page: 2,
      limit: 10,
      sortBy: "order",
      sortOrder: "asc",
      status: "published",
      search: "type.*script",
    },
    () => true,
  );
  assert.equal(result.pagination.total, 3);
  assert.equal(result.pagination.pages, 1);
  assert.equal(model.listFilter.status, "published");
  assert.ok(Array.isArray(model.listFilter.$or));
  assert.deepEqual(model.listSort, { order: 1 });
  assert.equal(model.listSkip, 10);
  assert.equal(model.listLimit, 10);

  await assert.rejects(getRecord(withModel("skills", createFakeModel(null)), id, () => true), {
    statusCode: 404,
  });

  await deleteRecord(withModel("skills", createFakeModel(createDocument({ _id: id }))), id, () => true);
  await assert.rejects(
    deleteRecord(withModel("skills", createFakeModel(null)), id, () => true),
    { statusCode: 404 },
  );
});

test("message listing supports inclusive date filters and the legacy unread alias", async () => {
  const model = createFakeModel();
  const definition = withModel("messages", model);
  const result = await listRecords(
    definition,
    {
      page: 1,
      limit: 10,
      sortBy: "createdAt",
      sortOrder: "desc",
      status: "new",
      from: "2025-01-01",
      to: "2025-01-02",
    },
    () => true,
  );

  assert.equal(result.pagination.total, 3);
  assert.deepEqual(model.listFilter, {
    status: { $in: ["new", "unread"] },
    createdAt: {
      $gte: new Date("2025-01-01T00:00:00.000Z"),
      $lt: new Date("2025-01-03T00:00:00.000Z"),
    },
  });
  assert.equal(
    listQuerySchema.safeParse({ from: "2025-01-01" }).success,
    false,
  );
  await assert.rejects(
    listRecords(
      definition,
      {
        page: 1,
        limit: 10,
        sortBy: "createdAt",
        sortOrder: "desc",
        from: "2025-02-31",
        to: "2025-03-01",
      },
      () => true,
    ),
    { code: "INVALID_DATE_RANGE" },
  );
});

test("message status updates stamp read, replied, and archive timestamps", async () => {
  const document = createDocument({ _id: id, status: "new" });
  const definition = withModel("messages", createFakeModel(document));

  await updateRecord(definition, id, { status: "replied" }, () => true);
  assert.equal(document.state.status, "replied");
  assert.ok(document.state.readAt instanceof Date);
  assert.ok(document.state.repliedAt instanceof Date);

  await updateRecord(definition, id, { status: "archived" }, () => true);
  assert.ok(document.state.archivedAt instanceof Date);

  await updateRecord(definition, id, { status: "unread" }, () => true);
  assert.equal(document.state.status, "unread");
  assert.equal(document.state.readAt, undefined);
  assert.equal(document.state.archivedAt, undefined);
});

test("media content references are validated and resource-type filters reach the query", async () => {
  let created = 0;
  const model = createFakeModel(null, (value) => {
    created += 1;
    return createDocument(value);
  });
  const imageField = z.object({ image: z.string().optional() }).passthrough();
  const schema = z.object({
    translations: z.array(z.object({
      language_id: z.string(),
      image: z.string().optional(),
      items: z.array(imageField).optional(),
    }).passthrough()),
  }).passthrough();
  const definition: ResourceDefinition = {
    ...resourceDefinitions.projects,
    model,
    createSchema: schema,
    updateSchema: schema,
  };
  const approvedUrl = "https://res.cloudinary.com/demo/image/upload/verified.jpg";
  let verifiedUrls: string[] = [];

  await createRecord(
    definition,
    { translations: [{ language_id: "en", image: approvedUrl, items: [{ image: approvedUrl }] }] },
    () => true,
    async (urls) => { verifiedUrls = urls; },
  );
  assert.deepEqual(verifiedUrls, [approvedUrl]);
  assert.equal(created, 1);
  await assert.rejects(
    createRecord(
      definition,
      { translations: [{ language_id: "en", image: "https://unverified.example/image.jpg" }] },
      () => true,
      async () => { throw new ApiError(400, "Choose an uploaded image", "MEDIA_REFERENCE_NOT_FOUND"); },
    ),
    { code: "MEDIA_REFERENCE_NOT_FOUND" },
  );
  assert.equal(created, 1);

  const mediaModel = createFakeModel();
  const mediaDefinition = withModel("media", mediaModel);
  await listRecords(mediaDefinition, {
    page: 1,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",
    resourceType: "image",
  }, () => true);
  assert.equal(mediaModel.listFilter.resourceType, "image");
});

test("published content image edits remain staged after media reference validation", async () => {
  const image = "https://res.cloudinary.com/demo/image/upload/verified.jpg";
  const record = createDocument({
    status: "published",
    slug: "demo",
    translations: translations((language_id) => ({
      image: language_id === "en" ? "https://res.cloudinary.com/demo/old.jpg" : "",
    })),
  });
  const schema = z.object({
    translations: z.array(z.object({
      language_id: z.string(),
      image: z.string().optional(),
    }).passthrough()),
  }).passthrough();
  const definition: ResourceDefinition = {
    ...resourceDefinitions.projects,
    model: createFakeModel(record),
    createSchema: schema,
    updateSchema: schema,
  };
  let validated: string[] = [];

  await updateRecord(
    definition,
    id,
    { translations: [{ language_id: "en", image }] },
    () => true,
    async (urls) => { validated = urls; },
  );

  assert.deepEqual(validated, [image]);
  const savedTranslations = record.state.translations as Array<{ language_id: string; image: string }>;
  assert.equal(
    savedTranslations.find((translation) => translation.language_id === "en")?.image,
    "https://res.cloudinary.com/demo/old.jpg",
  );
  assert.deepEqual(record.state.pendingChanges, { translations: [{ language_id: "en", image }] });
});

test("editing published content stages changes until explicit republish", async () => {
  const record = createDocument({
    status: "published",
    slug: "old-slug",
    publishedAt: new Date("2026-01-01T00:00:00.000Z"),
  });
  const definition = withModel("skills", createFakeModel(record));

  await updateRecord(definition, id, { slug: "new-slug" }, () => true);
  assert.equal(record.state.slug, "old-slug");
  assert.deepEqual(record.state.pendingChanges, { slug: "new-slug" });

  await transitionRecord(definition, id, "republish", () => true);
  assert.equal(record.state.status, "published");
  assert.equal(record.state.slug, "new-slug");
  assert.equal(record.state.pendingChanges, undefined);
  assert.ok(record.state.publishedAt instanceof Date);
});

test("draft publish, unpublish, archive, and restore transitions stay explicit", async () => {
  const record = createDocument({ status: "draft", slug: "example" });
  const definition = withModel("projects", createFakeModel(record));

  await transitionRecord(definition, id, "publish", () => true);
  assert.equal(record.state.status, "published");
  await transitionRecord(definition, id, "unpublish", () => true);
  assert.equal(record.state.status, "draft");
  assert.equal(record.state.publishedAt, undefined);
  await transitionRecord(definition, id, "archive", () => true);
  assert.equal(record.state.status, "archived");
  await transitionRecord(definition, id, "draft", () => true);
  assert.equal(record.state.status, "draft");
  assert.equal(record.state.archivedAt, undefined);
});

test("archived content cannot be edited and invalid filter states return 400", async () => {
  const archived = createDocument({ status: "archived", slug: "archived" });
  const definition = withModel("skills", createFakeModel(archived));
  await assert.rejects(updateRecord(definition, id, { slug: "changed" }, () => true), {
    statusCode: 409,
  });

  await assert.rejects(
    listRecords(
      definition,
      { page: 1, limit: 10, sortBy: "order", sortOrder: "asc", status: "read" },
      () => true,
    ),
    { statusCode: 400 },
  );
});

test("mounted API requires configured authentication and keeps public reads available", async () => {
  const server = app.listen(0);
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;

  try {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("X-Robots-Tag"), "noindex, nofollow");

    const version = await fetch(`${baseUrl}/version`);
    assert.equal(version.status, 200);
    assert.deepEqual(await version.json(), {
      success: true,
      message: "Version information",
      data: {
        applicationName: env.APP_NAME,
        apiVersion: "v1",
        environment: env.NODE_ENV,
      },
    });

    const admin = await fetch(`${baseUrl}/admin/skills`);
    assert.equal(admin.headers.get("X-Robots-Tag"), "noindex, nofollow");
    if (env.AUTH_ACCESS_TOKEN_SECRET) {
      assert.equal(admin.status, 401);
      assert.deepEqual(await admin.json(), {
        success: false,
        message: "Authentication required",
        code: "UNAUTHENTICATED",
      });
    } else {
      assert.equal(admin.status, 503);
      assert.deepEqual(await admin.json(), {
        success: false,
        message: "Authentication is not configured",
        code: "AUTHENTICATION_UNAVAILABLE",
      });
    }

    const publicResponse = await fetch(`${baseUrl}/public/skills?language_id=en`);
    assert.equal(publicResponse.status, 503);
    assert.equal(publicResponse.headers.get("X-Robots-Tag"), "noindex, nofollow");
    assert.deepEqual(await publicResponse.json(), {
      success: false,
      message: "Database is unavailable",
      code: "DATABASE_UNAVAILABLE",
    });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("public route queries published records only and selects the requested locale", async () => {
  const allRecords = [
    {
      status: "published",
      slug: "live-project",
      order: 1,
      __v: 1,
      pendingChanges: { slug: "not-public" },
      translations: translations((language_id) => ({ title: `Live ${language_id}` })),
    },
    {
      status: "draft",
      slug: "draft-project",
      order: 2,
      translations: translations((language_id) => ({ title: `Draft ${language_id}` })),
    },
    {
      status: "archived",
      slug: "archived-project",
      order: 3,
      translations: translations((language_id) => ({ title: `Archived ${language_id}` })),
    },
  ];
  let publishedQueryUsed = false;
  const model: ResourceModel = {
    find: () => {
      throw new Error("Public endpoint must not use an unrestricted find");
    },
    findPublished: () => {
      publishedQueryUsed = true;
      let skip = 0;
      let limit = allRecords.length;
      const published = allRecords.filter((record) => record.status === "published");
      const query: ResourceListQuery = {
        sort: () => query,
        skip: (value) => {
          skip = value;
          return query;
        },
        limit: (value) => {
          limit = value;
          return query;
        },
        exec: async () => published.slice(skip, skip + limit),
      };
      return query;
    },
    findById: () => ({ exec: async () => null }),
    findByIdAndDelete: () => ({ exec: async () => null }),
    countDocuments: (filter) => ({
      exec: async () =>
        filter.status === "published"
          ? allRecords.filter((record) => record.status === "published").length
          : 0,
    }),
    create: async () => createDocument({}),
  };
  const definitions = {
    ...resourceDefinitions,
    about: withModel("about", model),
    projects: withModel("projects", model),
  };
  const server = express().use(createPublicController(definitions, () => true)).listen(0);
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/projects?language_id=es`);
    assert.equal(response.status, 200);
    assert.equal(publishedQueryUsed, true);
    assert.deepEqual(await response.json(), {
      success: true,
      message: "Published content retrieved",
      data: {
        items: [{ language_id: "es", slug: "live-project", order: 1, title: "Live es" }],
        pagination: { page: 1, limit: 50, total: 1, pages: 1 },
      },
    });

    allRecords.splice(0, 1);
    const emptyList = await fetch(`http://127.0.0.1:${address.port}/projects?language_id=fr`);
    assert.deepEqual(await emptyList.json(), {
      success: true,
      message: "No published content",
      data: {
        items: [],
        pagination: { page: 1, limit: 50, total: 0, pages: 0 },
      },
    });

    const emptyAbout = await fetch(`http://127.0.0.1:${address.port}/about?language_id=de`);
    assert.deepEqual(await emptyAbout.json(), {
      success: true,
      message: "No published content",
      data: null,
    });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("public projections return one locale and omit MongoDB and publication metadata", () => {
  for (const language_id of languageIds) {
    const result = sanitizePublicRecord("projects", {
      _id: id,
      __v: 2,
      status: "published",
      pendingChanges: { slug: "private-draft" },
      slug: "project",
      order: 1,
      translations: translations((language) => ({ title: language })),
    }, language_id);
    assert.deepEqual(result, {
      language_id,
      slug: "project",
      order: 1,
      title: language_id,
    });
  }
});

test("public projections reject missing and duplicate translations instead of falling back", () => {
  const record = {
    slug: "project",
    order: 1,
    translations: [{ language_id: "en", title: "English" }],
  };
  assert.throws(
    () => sanitizePublicRecord("projects", record, "fr"),
    { statusCode: 422, code: "TRANSLATION_NOT_FOUND" },
  );
  assert.throws(
    () => sanitizePublicRecord(
      "projects",
      {
        ...record,
        translations: [
          { language_id: "fr", title: "French A" },
          { language_id: "fr", title: "French B" },
        ],
      },
      "fr",
    ),
    { statusCode: 422, code: "TRANSLATION_AMBIGUOUS" },
  );
});

test("error middleware maps known failures to consistent safe responses", () => {
  const capture = (error: unknown) => {
    let statusCode = 0;
    let body: unknown;
    const response = {
      headersSent: false,
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(value: unknown) {
        body = value;
        return this;
      },
    } as unknown as Response;
    errorMiddleware(error, {} as Request, response, () => undefined);
    return { statusCode, body };
  };

  assert.equal(capture(new ApiError(404, "Record not found")).statusCode, 404);
  const validationResult = resourceSchemas.skills.create.safeParse({});
  assert.equal(validationResult.success, false);
  if (validationResult.success) {
    throw new Error("Expected invalid request body");
  }
  const validation = capture(validationResult.error);
  assert.equal(validation.statusCode, 400);
  const duplicate = Object.assign(new Error("duplicate"), { code: 11000 });
  assert.equal(capture(duplicate).statusCode, 409);

  const databaseError = Object.assign(new Error("private database detail"), {
    name: "MongoNetworkError",
  });
  assert.equal(capture(databaseError).statusCode, 503);

  const internal = capture(new Error("private database detail"));
  assert.equal(internal.statusCode, 500);
  assert.deepEqual(internal.body, { success: false, message: "Internal server error" });
});
