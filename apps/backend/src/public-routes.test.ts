import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import test from "node:test";
import express from "express";

import { createPublicRouter } from "./routes/public.routes.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { InMemoryRateLimitStore } from "./test-utils/in-memory-rate-limit.store.js";
import type { PersistContactInput } from "./services/contact.service.js";

const payload = {
  name: "Ada Lovelace",
  email: "ADA@example.com",
  subject: "A question",
  message: "I would like to discuss a project.",
};

async function withPublicServer(
  saveContact: (input: PersistContactInput) => Promise<{ duplicate: boolean; createdAt: Date }>,
  run: (baseUrl: string) => Promise<void>,
) {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/public", createPublicRouter({
    saveContact,
    lookupLocation: async () => ({
      country: null,
      countryCode: null,
      region: null,
      city: null,
      timezone: null,
      locationSource: null,
    }),
    databaseReady: () => true,
    rateLimitStore: new InMemoryRateLimitStore(),
  }));
  app.use(errorMiddleware);
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
    await once(server, "close");
  }
}

test("public contact route persists validated, normalized input before returning success", async () => {
  const stored: Record<string, unknown>[] = [];
  const key = "123e4567-e89b-42d3-a456-426614174000";
  await withPublicServer(async (input) => {
    stored.push({ ...input });
    return { duplicate: false, createdAt: new Date("2025-01-01T00:00:00.000Z") };
  }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/public/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
        "Accept-Language": "fr-FR,fr;q=0.9",
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json() as { success: boolean; data: { duplicate: boolean } };

    assert.equal(response.status, 201);
    assert.equal(result.success, true);
    assert.equal(result.data.duplicate, false);
  });

  assert.equal(stored.length, 1);
  assert.equal(stored[0]?.email, "ada@example.com");
  assert.equal(stored[0]?.idempotencyKey, key);
  assert.equal(stored[0]?.language_id, "fr");
});

test("public contact route rejects missing idempotency keys without persisting", async () => {
  let saveCount = 0;
  await withPublicServer(async () => {
    saveCount += 1;
    return { duplicate: false, createdAt: new Date() };
  }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/public/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(response.status, 400);
    const result = await response.json() as { code: string };
    assert.equal(result.code, "INVALID_IDEMPOTENCY_KEY");
  });
  assert.equal(saveCount, 0);
});

test("public contact route allows five submissions per IP per hour", async () => {
  let saveCount = 0;
  await withPublicServer(async () => {
    saveCount += 1;
    return { duplicate: false, createdAt: new Date() };
  }, async (baseUrl) => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await fetch(`${baseUrl}/api/v1/public/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": randomUUID(),
        },
        body: JSON.stringify(payload),
      });
      statuses.push(response.status);
      if (attempt === 5) {
        assert.ok(Number(response.headers.get("Retry-After")) >= 1);
      }
    }

    assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
  });
  assert.equal(saveCount, 5);
});

test("public API allows 100 requests per backend-observed IP per minute", async () => {
  await withPublicServer(async () => ({
    duplicate: false,
    createdAt: new Date(),
  }), async (baseUrl) => {
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 101; attempt += 1) {
      const response = await fetch(`${baseUrl}/api/v1/public/not-a-resource`);
      statuses.push(response.status);
    }

    assert.equal(statuses.slice(0, 100).every((status) => status === 404), true);
    assert.equal(statuses[100], 429);
  });
});
