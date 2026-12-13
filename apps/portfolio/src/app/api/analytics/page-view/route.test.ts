import assert from "node:assert/strict";
import test from "node:test";

import { createPageViewPostHandler } from "./route";

const payload = {
  eventId: "123e4567-e89b-42d3-a456-426614174000",
  visitorId: "123e4567-e89b-42d3-a456-426614174001",
  sessionId: "123e4567-e89b-42d3-a456-426614174002",
  path: "/en/projects/example",
  pageTitle: "Example project",
  referrer: "https://referrer.example/path",
  language_id: "en",
};

function request(body: string): Request {
  return new Request("http://localhost/api/analytics/page-view", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Analytics-User-Agent": "Mozilla/5.0",
    },
    body,
  });
}

test("page-view route forwards a validated, privacy-minimized event to the backend", async () => {
  let upstreamUrl = "";
  let upstreamBody = "";
  let userAgent: string | null = null;
  const handler = createPageViewPostHandler({
    backendUrl: () => "https://backend.example",
    fetchBackend: async (input, init) => {
      upstreamUrl = String(input);
      upstreamBody = String(init?.body);
      userAgent = new Headers(init?.headers).get("X-Analytics-User-Agent");
      return Response.json({ success: true }, { status: 201 });
    },
  });
  const response = await handler(request(JSON.stringify(payload)));
  const body = await response.json() as { success: boolean };

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(upstreamUrl, "https://backend.example/api/v1/public/analytics/page-view");
  assert.equal(upstreamBody, JSON.stringify(payload));
  assert.equal(userAgent, "Mozilla/5.0");
  assert.doesNotMatch(upstreamBody, /203\.0\.113/);
});

test("page-view route rejects invalid events and fails closed on upstream errors", async () => {
  let fetchCount = 0;
  const handler = createPageViewPostHandler({
    backendUrl: () => "http://localhost:4000",
    fetchBackend: async () => {
      fetchCount += 1;
      return Response.json({ success: false }, { status: 503 });
    },
  });
  const invalid = await handler(request(JSON.stringify({ ...payload, path: "/en/private?q=secret" })));
  const unavailable = await handler(request(JSON.stringify(payload)));

  assert.equal(invalid.status, 400);
  assert.equal(unavailable.status, 503);
  assert.equal(fetchCount, 1);
});

test("page-view route preserves Retry-After from an upstream rate limit", async () => {
  const handler = createPageViewPostHandler({
    backendUrl: () => "https://backend.example",
    fetchBackend: async () => Response.json(
      { success: false },
      { status: 429, headers: { "Retry-After": "60" } },
    ),
  });
  const response = await handler(request(JSON.stringify(payload)));

  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "60");
});
