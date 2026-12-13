import assert from "node:assert/strict";
import { test } from "node:test";

import {
  forwardAdminRequest,
  type AdminProxyConfig,
} from "./adminProxyCore";

const config: AdminProxyConfig = {
  backendApiBaseUrl: "http://localhost:4000",
};
const sameOrigin = {
  origin: "http://localhost:3001",
  expectedOrigin: "http://localhost:3001",
};
const validAccessToken = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiJ9.signature";
const validRefreshToken = "0123456789abcdef01234567.abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG";

test("login proxy forwards credentials server-to-server and only returns safe user data", async () => {
  let upstreamUrl = "";
  let upstreamOrigin: string | null = null;
  let upstreamBody = "";
  const result = await forwardAdminRequest(
    config,
    {
      section: "auth",
      method: "POST",
      pathSegments: ["login"],
      body: JSON.stringify({ email: "admin@example.com", password: "secret-password" }),
      ...sameOrigin,
    },
    async (input, init) => {
      upstreamUrl = String(input);
      upstreamOrigin = new Headers(init?.headers).get("Origin");
      upstreamBody = String(init?.body);
      return Response.json({
        success: true,
        message: "Authenticated",
        data: {
          user: { id: "0123456789abcdef01234567", email: "admin@example.com", displayName: "Admin" },
          accessToken: "must-not-reach-browser",
          refreshToken: "must-not-reach-browser",
        },
      }, {
        status: 200,
        headers: { "Set-Cookie": "portfolio_access=opaque; Path=/admin; HttpOnly; SameSite=Lax" },
      });
    },
  );

  assert.equal(upstreamUrl, "http://localhost:4000/api/v1/auth/login");
  assert.equal(upstreamOrigin, sameOrigin.origin);
  assert.equal(upstreamBody, JSON.stringify({ email: "admin@example.com", password: "secret-password" }));
  assert.equal(JSON.stringify(result.body).includes("must-not-reach-browser"), false);
  assert.deepEqual(result.body.data, {
    user: { id: "0123456789abcdef01234567", email: "admin@example.com", displayName: "Admin" },
  });
  assert.deepEqual(result.setCookies, [
    "portfolio_access=opaque; Path=/admin; HttpOnly; SameSite=Lax",
  ]);
});

test("admin proxy forwards only the access cookie to protected backend routes", async () => {
  let upstreamUrl = "";
  let upstreamCookie: string | null = null;
  let authorization: string | null = null;
  const result = await forwardAdminRequest(
    config,
    {
      section: "admin",
      method: "POST",
      pathSegments: ["projects"],
      body: JSON.stringify({ slug: "demo-project" }),
      accessToken: validAccessToken,
      refreshToken: validRefreshToken,
      ...sameOrigin,
    },
    async (input, init) => {
      upstreamUrl = String(input);
      const headers = new Headers(init?.headers);
      upstreamCookie = headers.get("Cookie");
      authorization = headers.get("Authorization");
      return Response.json({
        success: true,
        message: "Created",
        data: { _id: "0123456789abcdef01234567", status: "draft" },
      }, { status: 201 });
    },
  );

  assert.equal(upstreamUrl, "http://localhost:4000/api/v1/admin/projects");
  assert.equal(upstreamCookie, `portfolio_access=${validAccessToken}`);
  assert.equal(authorization, null);
  assert.equal(result.status, 201);
});

test("missing cookies and invalid same-origin mutations are rejected before proxying", async () => {
  let fetchCount = 0;
  const missingCookie = await forwardAdminRequest(
    config,
    { section: "admin", method: "GET", pathSegments: ["projects"] },
    async () => {
      fetchCount += 1;
      return Response.json({});
    },
  );
  const crossSite = await forwardAdminRequest(
    config,
    {
      section: "auth",
      method: "POST",
      pathSegments: ["logout"],
      origin: "https://untrusted.example",
      expectedOrigin: sameOrigin.expectedOrigin,
      refreshToken: validRefreshToken,
    },
    async () => {
      fetchCount += 1;
      return Response.json({});
    },
  );

  assert.equal(missingCookie.status, 401);
  assert.equal(crossSite.status, 403);
  assert.equal(crossSite.body.code, "ORIGIN_NOT_ALLOWED");
  assert.equal(fetchCount, 0);
});

test("production BFF refuses an insecure backend URL", async () => {
  let fetched = false;
  const result = await forwardAdminRequest(
    { backendApiBaseUrl: "http://backend.example.com", production: true },
    {
      section: "auth",
      method: "POST",
      pathSegments: ["login"],
      body: JSON.stringify({ email: "admin@example.com", password: "pass" }),
      origin: sameOrigin.origin,
      expectedOrigin: sameOrigin.expectedOrigin,
    },
    async () => {
      fetched = true;
      return Response.json({ success: true });
    },
  );

  assert.equal(result.status, 503);
  assert.equal(fetched, false);
});

test("production BFF fails closed when the backend URL is missing", async () => {
  let fetched = false;
  const result = await forwardAdminRequest(
    { production: true },
    {
      section: "auth",
      method: "POST",
      pathSegments: ["login"],
      body: JSON.stringify({ email: "admin@example.com", password: "pass" }),
      origin: sameOrigin.origin,
      expectedOrigin: sameOrigin.expectedOrigin,
    },
    async () => {
      fetched = true;
      return Response.json({ success: true });
    },
  );

  assert.equal(result.status, 503);
  assert.equal(result.body.code, "BACKEND_UNAVAILABLE");
  assert.equal(fetched, false);
});

test("proxy rejects unsupported routes, IDs, queries, JSON, and extra login fields", async () => {
  const unsupported = await forwardAdminRequest(config, {
    section: "admin",
    method: "POST",
    pathSegments: ["users"],
    accessToken: validAccessToken,
  });
  const invalidId = await forwardAdminRequest(config, {
    section: "admin",
    method: "GET",
    pathSegments: ["projects", "not-an-object-id"],
    accessToken: validAccessToken,
  });
  const invalidQuery = await forwardAdminRequest(config, {
    section: "admin",
    method: "GET",
    pathSegments: ["projects"],
    searchParams: new URLSearchParams("debug=true"),
    accessToken: validAccessToken,
  });
  const invalidJson = await forwardAdminRequest(config, {
    section: "admin",
    method: "POST",
    pathSegments: ["projects"],
    body: "{invalid",
    accessToken: validAccessToken,
    ...sameOrigin,
  });
  const invalidLogin = await forwardAdminRequest(config, {
    section: "auth",
    method: "POST",
    pathSegments: ["login"],
    body: JSON.stringify({
      email: "admin@example.com",
      password: "password",
      adminApiKey: "not-allowed",
    }),
    ...sameOrigin,
  });

  assert.equal(unsupported.status, 404);
  assert.equal(invalidId.status, 404);
  assert.equal(invalidQuery.status, 400);
  assert.equal(invalidJson.status, 400);
  assert.equal(invalidLogin.status, 400);
});

test("proxy redacts unsafe backend errors and preserves safe error codes", async () => {
  const result = await forwardAdminRequest(
    config,
    {
      section: "admin",
      method: "GET",
      pathSegments: ["projects"],
      accessToken: validAccessToken,
    },
    async () => Response.json({
      success: false,
      message: "Mongo failed at mongodb+srv://user:password@cluster/db",
      code: "DATABASE_UNAVAILABLE",
    }, { status: 503 }),
  );

  assert.equal(result.status, 503);
  assert.equal(result.body.message, "Backend request failed.");
  assert.equal(result.body.code, "DATABASE_UNAVAILABLE");
  assert.equal(JSON.stringify(result.body).includes("mongodb+srv"), false);
});

test("settings proxy only allows portfolio-ui and checks record scope with a safe GET", async () => {
  const missingScope = await forwardAdminRequest(config, {
    section: "admin",
    method: "GET",
    pathSegments: ["settings"],
    accessToken: validAccessToken,
  });
  const calls: Array<{ url: string; method: string | undefined }> = [];
  const unrelatedSetting = await forwardAdminRequest(
    config,
    {
      section: "admin",
      method: "DELETE",
      pathSegments: ["settings", "0123456789abcdef01234567"],
      accessToken: validAccessToken,
      ...sameOrigin,
    },
    async (input, init) => {
      calls.push({ url: String(input), method: init?.method });
      if (init?.method === "GET") {
        return Response.json({
          success: true,
          data: { _id: "0123456789abcdef01234567", key: "private-setting" },
        });
      }
      return Response.json({ success: true, data: {} });
    },
  );

  assert.equal(missingScope.status, 400);
  assert.equal(unrelatedSetting.status, 404);
  assert.deepEqual(calls.map((call) => call.method), ["GET"]);
});

test("refresh proxy forwards the refresh cookie but never returns token fields in JSON", async () => {
  let upstreamCookie: string | null = null;
  const result = await forwardAdminRequest(
    config,
    {
      section: "auth",
      method: "POST",
      pathSegments: ["refresh"],
      refreshToken: validRefreshToken,
      ...sameOrigin,
    },
    async (_input, init) => {
      upstreamCookie = new Headers(init?.headers).get("Cookie");
      return Response.json({
        success: true,
        message: "Session refreshed",
        data: {
          user: { id: "0123456789abcdef01234567", email: "admin@example.com", displayName: "Admin" },
          accessToken: "new-access-token",
          refreshToken: "new-refresh-token",
        },
      }, {
        headers: { "Set-Cookie": "portfolio_refresh=rotated; Path=/admin/api/v1/auth; HttpOnly" },
      });
    },
  );

  assert.equal(upstreamCookie, `portfolio_refresh=${validRefreshToken}`);
  assert.equal(JSON.stringify(result.body).includes("new-access-token"), false);
  assert.equal(JSON.stringify(result.body).includes("new-refresh-token"), false);
  assert.ok(result.setCookies?.[0]?.includes("Path=/admin/api/v1/auth"));
});

test("media upload BFF allowlists signing and confirmation actions", async () => {
  const calls: Array<{ url: string; cookie: string | null }> = [];
  const signature = await forwardAdminRequest(
    config,
    {
      section: "admin",
      method: "POST",
      pathSegments: ["media", "upload-signature"],
      body: JSON.stringify({ filename: "portrait.jpg", mimeType: "image/jpeg", sizeBytes: 1200 }),
      accessToken: validAccessToken,
      ...sameOrigin,
    },
    async (input, init) => {
      calls.push({
        url: String(input),
        cookie: new Headers(init?.headers).get("Cookie"),
      });
      return Response.json({
        success: true,
        message: "Created",
        data: { signature: "short-lived-signature" },
      });
    },
  );
  const invalidConfirmation = await forwardAdminRequest(config, {
    section: "admin",
    method: "POST",
    pathSegments: ["media", "confirm-upload"],
    body: JSON.stringify({
      uploadIntent: "short",
      altText: [{ language_id: "en", altText: "Portrait" }],
    }),
    accessToken: validAccessToken,
    ...sameOrigin,
  });
  const missingBody = await forwardAdminRequest(config, {
    section: "admin",
    method: "POST",
    pathSegments: ["media", "upload-signature"],
    accessToken: validAccessToken,
    ...sameOrigin,
  });
  const genericCreate = await forwardAdminRequest(config, {
    section: "admin",
    method: "POST",
    pathSegments: ["media"],
    body: JSON.stringify({ filename: "forged.jpg", url: "https://example.test/forged.jpg" }),
    accessToken: validAccessToken,
    ...sameOrigin,
  });

  assert.equal(signature.status, 200);
  assert.deepEqual(calls, [{
    url: "http://localhost:4000/api/v1/admin/media/upload-signature",
    cookie: `portfolio_access=${validAccessToken}`,
  }]);
  assert.equal(invalidConfirmation.status, 400);
  assert.equal(missingBody.status, 400);
  assert.equal(genericCreate.status, 404);
});

test("media listing only forwards supported type filters", async () => {
  let upstreamUrl = "";
  const filtered = await forwardAdminRequest(
    config,
    {
      section: "admin",
      method: "GET",
      pathSegments: ["media"],
      searchParams: new URLSearchParams("resourceType=image&page=1"),
      accessToken: validAccessToken,
    },
    async (input) => {
      upstreamUrl = String(input);
      return Response.json({ success: true, data: { items: [], pagination: {} } });
    },
  );
  const invalid = await forwardAdminRequest(config, {
    section: "admin",
    method: "GET",
    pathSegments: ["media"],
    searchParams: new URLSearchParams("resourceType=video"),
    accessToken: validAccessToken,
  });
  const impossibleDate = await forwardAdminRequest(config, {
    section: "admin",
    method: "GET",
    pathSegments: ["analytics", "overview"],
    searchParams: new URLSearchParams("range=custom&from=2025-99-99&to=2025-12-31"),
    accessToken: validAccessToken,
  });

  test("analytics proxy validates date filters and forwards only the protected overview query", async () => {
    let upstreamUrl = "";
    const valid = await forwardAdminRequest(
      config,
      {
        section: "admin",
        method: "GET",
        pathSegments: ["analytics", "overview"],
        searchParams: new URLSearchParams("range=custom&from=2025-01-01&to=2025-01-07&limit=20"),
        accessToken: validAccessToken,
      },
      async (input) => {
        upstreamUrl = String(input);
        return Response.json({ success: true, data: {} });
      },
    );
    const invalid = await forwardAdminRequest(config, {
      section: "admin",
      method: "GET",
      pathSegments: ["analytics", "overview"],
      searchParams: new URLSearchParams("range=custom&from=2025-02-31&to=2025-03-01"),
      accessToken: validAccessToken,
    });
    const unsupported = await forwardAdminRequest(config, {
      section: "admin",
      method: "GET",
      pathSegments: ["analytics", "delete"],
      accessToken: validAccessToken,
    });

    assert.equal(valid.status, 200);
    assert.equal(
      upstreamUrl,
      "http://localhost:4000/api/v1/admin/analytics/overview?range=custom&from=2025-01-01&to=2025-01-07&limit=20",
    );
    assert.equal(invalid.status, 400);
    assert.equal(impossibleDate.status, 400);
    assert.equal(unsupported.status, 404);
  });

  assert.equal(filtered.status, 200);
  assert.equal(upstreamUrl, "http://localhost:4000/api/v1/admin/media?resourceType=image&page=1");
  assert.equal(invalid.status, 400);
});
