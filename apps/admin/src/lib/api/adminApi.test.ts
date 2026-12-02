import assert from "node:assert/strict";
import { test } from "node:test";

import { AdminApiError, createAdminApi } from "./adminApi";

const listResponse = {
  success: true,
  message: "Retrieved",
  data: {
    items: [{ _id: "0123456789abcdef01234567", slug: "demo", status: "draft" }],
    pagination: { page: 2, limit: 10, total: 11, pages: 2 },
  },
};

test("admin API encodes list filters and validates paginated response data", async () => {
  let requestedUrl = "";
  const api = createAdminApi(async (input) => {
    requestedUrl = String(input);
    return Response.json(listResponse);
  });

  test("admin API requests typed visitor analytics through the same-origin BFF", async () => {
    let requestedUrl = "";
    const api = createAdminApi(async (input) => {
      requestedUrl = String(input);
      return Response.json({
        success: true,
        message: "Retrieved",
        data: {
          range: { from: "2025-01-01T00:00:00.000Z", to: "2025-01-08T00:00:00.000Z" },
          metrics: {
            totalVisitors: 4,
            uniqueVisitors: 3,
            totalPageViews: 9,
            todayVisitors: 1,
            returningVisitors: 1,
            averageSessionDurationSeconds: 30,
          },
          visitorsOverTime: [],
          pageViewsOverTime: [],
          topPages: [],
          countries: [],
          cities: [],
          devices: [],
          browsers: [],
          operatingSystems: [],
          referrers: [],
          recentVisitors: {
            items: [],
            pagination: { page: 1, limit: 20, total: 4, pages: 1 },
          },
        },
      });
    });

    const overview = await api.visitorAnalytics({
      range: "custom",
      from: "2025-01-01",
      to: "2025-01-07",
      page: 1,
      limit: 20,
    });
    assert.equal(
      requestedUrl,
      "/admin/api/v1/admin/analytics/overview?range=custom&from=2025-01-01&to=2025-01-07&page=1&limit=20",
    );
    assert.equal(overview.metrics.totalPageViews, 9);
  });

  const response = await api.list("projects", { page: 2, limit: 10, status: "draft", search: "a b" });

  assert.equal(requestedUrl, "/admin/api/v1/admin/projects?page=2&limit=10&status=draft&search=a+b");
  assert.equal(response.pagination.total, 11);
  assert.equal(response.items[0]?.slug, "demo");
});

test("admin API sends CRUD and publishing requests only to same-origin admin paths", async () => {
  const calls: Array<{ url: string; method: string }> = [];
  const api = createAdminApi(async (input, init) => {
    calls.push({ url: String(input), method: init?.method ?? "GET" });
    return Response.json({ success: true, message: "Saved", data: { _id: "0123456789abcdef01234567" } });
  });

  await api.create("skills", { slug: "typescript" });
  await api.update("skills", "0123456789abcdef01234567", { slug: "ts" });
  await api.transition("skills", "0123456789abcdef01234567", "publish");
  await api.remove("skills", "0123456789abcdef01234567");

  assert.deepEqual(calls, [
    { url: "/admin/api/v1/admin/skills", method: "POST" },
    { url: "/admin/api/v1/admin/skills/0123456789abcdef01234567", method: "PATCH" },
    { url: "/admin/api/v1/admin/skills/0123456789abcdef01234567/publish", method: "POST" },
    { url: "/admin/api/v1/admin/skills/0123456789abcdef01234567", method: "DELETE" },
  ]);
});

test("admin API surfaces safe server errors and rejects malformed response envelopes", async () => {
  const api = createAdminApi(async () =>
    Response.json(
      { success: false, message: "Record validation failed", code: "DUPLICATE_RECORD" },
      { status: 409 },
    ),
  );
  await assert.rejects(
    api.get("projects", "0123456789abcdef01234567"),
    (error: unknown) =>
      error instanceof AdminApiError &&
      error.statusCode === 409 &&
      error.code === "DUPLICATE_RECORD",
  );

  const malformed = createAdminApi(async () => Response.json({ success: true, data: {} }));
  await assert.rejects(malformed.list("projects"), /invalid list/i);
});

test("admin API reports transport failures without leaking request details", async () => {
  const api = createAdminApi(async () => {
    throw new Error("transport detail");
  });
  await assert.rejects(api.get("projects", "0123456789abcdef01234567"), (error: unknown) =>
    error instanceof AdminApiError &&
    error.message === "Admin service is unavailable." &&
    !error.message.includes("transport detail"),
  );
});

test("admin API creates signed media uploads and confirms only through the same-origin BFF", async () => {
  const calls: Array<{ url: string; method: string; body?: string }> = [];
  const api = createAdminApi(async (input, init) => {
    calls.push({
      url: String(input),
      method: init?.method ?? "GET",
      ...(typeof init?.body === "string" ? { body: init.body } : {}),
    });
    if (String(input).endsWith("/upload-signature")) {
      return Response.json({
        success: true,
        message: "Signed",
        data: {
          uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
          cloudName: "demo",
          apiKey: "public-api-key",
          signature: "signature",
          timestamp: 1,
          folder: "portfolio-media",
          publicId: "media-upload-id",
          resourceType: "image",
          allowedFormats: ["jpg"],
          overwrite: false,
          maxSizeBytes: 10_000_000,
          uploadIntent: "signed-intent",
        },
      });
    }
    return Response.json({
      success: true,
      message: "Confirmed",
      data: { _id: "0123456789abcdef01234567", filename: "portrait.jpg" },
    });
  });

  const signature = await api.createMediaUploadSignature({
    filename: "portrait.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 1000,
  });
  const record = await api.confirmMediaUpload({
    uploadIntent: signature.uploadIntent,
    altText: [
      { language_id: "en", altText: "Portrait" },
      { language_id: "hi", altText: "चित्र" },
      { language_id: "de", altText: "Porträt" },
      { language_id: "fr", altText: "Portrait" },
      { language_id: "es", altText: "Retrato" },
    ],
  });

  assert.equal(signature.cloudName, "demo");
  assert.equal(record.filename, "portrait.jpg");
  assert.equal(calls[0]?.url, "/admin/api/v1/admin/media/upload-signature");
  assert.equal(calls[1]?.url, "/admin/api/v1/admin/media/confirm-upload");
  assert.equal(calls[0]?.method, "POST");
});

test("admin API rejects untrusted Cloudinary upload endpoints", async () => {
  const api = createAdminApi(async () => Response.json({
    success: true,
    message: "Signed",
    data: {
      uploadUrl: "https://attacker.example/upload",
      cloudName: "demo",
      apiKey: "public-api-key",
      signature: "signature",
      timestamp: 1,
      folder: "portfolio-media",
      publicId: "media-upload-id",
      resourceType: "image",
      allowedFormats: ["jpg"],
      overwrite: false,
      maxSizeBytes: 10_000_000,
      uploadIntent: "signed-intent",
    },
  }));
  await assert.rejects(api.createMediaUploadSignature({
    filename: "portrait.jpg",
    mimeType: "image/jpeg",
    sizeBytes: 1000,
  }), /invalid upload URL/i);
});

test("admin API fails closed on malformed list records", async () => {
  const invalidItems = createAdminApi(async () =>
    Response.json({
      success: true,
      message: "Retrieved",
      data: { items: [{ slug: "no-id" }], pagination: { page: 1, limit: 1, total: 1, pages: 1 } },
    }),
  );
  await assert.rejects(invalidItems.list("projects"), /invalid list/i);
});

test("admin API refreshes an expired session once and retries the protected request", async () => {
  const calls: string[] = [];
  const api = createAdminApi(async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/auth/refresh")) {
      return Response.json({
        success: true,
        message: "Session refreshed",
        data: { user: { id: "0123456789abcdef01234567" } },
      });
    }
    if (calls.filter((call) => call === url).length === 1) {
      return Response.json(
        { success: false, message: "Authentication required", code: "UNAUTHENTICATED" },
        { status: 401 },
      );
    }
    return Response.json(listResponse);
  });

  const result = await api.list("projects");
  assert.equal(result.items.length, 1);
  assert.deepEqual(calls, [
    "/admin/api/v1/admin/projects",
    "/admin/api/v1/auth/refresh",
    "/admin/api/v1/admin/projects",
  ]);
});
