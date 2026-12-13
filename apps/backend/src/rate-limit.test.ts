import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import test from "node:test";
import express from "express";
import type { Request, Response } from "express";

import { errorMiddleware } from "./middlewares/error.middleware.js";
import { createRateLimitMiddleware } from "./middlewares/rate-limit.middleware.js";
import { MongoRateLimitStore } from "./services/rate-limit.store.js";
import type { RateLimitResult, RateLimitStore } from "./services/rate-limit.store.js";
import { InMemoryRateLimitStore } from "./test-utils/in-memory-rate-limit.store.js";

async function withServer(
  app: express.Express,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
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

test("Mongo rate-limit store uses opaque keys, increments concurrently, and resets expired windows", async () => {
  let now = 1_000;
  const counters = new Map<string, RateLimitResult>();
  const keys: string[] = [];
  const updater = {
    async increment(key: string, windowMs: number): Promise<RateLimitResult> {
      keys.push(key);
      const current = counters.get(key);
      const next = !current || current.resetAt.getTime() <= now
        ? { totalHits: 1, resetAt: new Date(now + windowMs) }
        : { totalHits: current.totalHits + 1, resetAt: current.resetAt };
      counters.set(key, next);
      return next;
    },
  };
  const store = new MongoRateLimitStore(updater, "test-secret");
  const results = await Promise.all(
    Array.from({ length: 100 }, () => store.consume("login", "203.0.113.8", 15_000)),
  );

  assert.equal(Math.max(...results.map(({ totalHits }) => totalHits)), 100);
  assert.equal(new Set(keys).size, 1);
  assert.equal(keys[0]?.includes("203.0.113.8"), false);
  assert.equal((await store.consume("login", "203.0.113.9", 15_000)).totalHits, 1);

  now += 15_000;
  assert.equal((await store.consume("login", "203.0.113.8", 15_000)).totalHits, 1);
});

test("in-memory test store resets expired windows and scopes identities independently", async () => {
  let now = 100;
  const store = new InMemoryRateLimitStore(() => now);
  assert.equal((await store.consume("api", "alice", 1_000)).totalHits, 1);
  assert.equal((await store.consume("api", "alice", 1_000)).totalHits, 2);
  assert.equal((await store.consume("api", "bob", 1_000)).totalHits, 1);
  now = 1_100;
  assert.equal((await store.consume("api", "alice", 1_000)).totalHits, 1);
});

test("rate-limit middleware returns Retry-After for exhausted windows", async () => {
  const store = new InMemoryRateLimitStore();
  const app = express();
  app.use(
    createRateLimitMiddleware({
      namespace: "test",
      limit: 1,
      windowMs: 60_000,
      identity: (request) => request.ip,
    }, store),
    (_request: Request, response: Response) => response.sendStatus(204),
    errorMiddleware,
  );

  await withServer(app, async (baseUrl) => {
    assert.equal((await fetch(baseUrl)).status, 204);
    const limited = await fetch(baseUrl);
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get("Retry-After"), "60");
    const body = await limited.json() as { code: string };
    assert.equal(body.code, "RATE_LIMITED");
  });
});

test("rate-limit store failure fails closed before the protected handler", async () => {
  let handlerCalls = 0;
  const unavailableStore: RateLimitStore = {
    consume: async () => {
      throw new Error("backend store unavailable");
    },
  };
  const app = express();
  app.use(
    createRateLimitMiddleware({
      namespace: "contact",
      limit: 5,
      windowMs: 60_000,
      identity: (request) => request.ip,
    }, unavailableStore),
    (_request: Request, response: Response) => {
      handlerCalls += 1;
      response.sendStatus(204);
    },
    errorMiddleware,
  );

  await withServer(app, async (baseUrl) => {
    const response = await fetch(baseUrl);
    assert.equal(response.status, 503);
    const body = await response.json() as { code: string };
    assert.equal(body.code, "RATE_LIMIT_STORE_UNAVAILABLE");
  });
  assert.equal(handlerCalls, 0);
});

test("trusted proxy hop count selects the closest forwarded address instead of spoofed XFF values", async () => {
  const identities: string[] = [];
  const store: RateLimitStore = {
    consume: async (_scope, identity) => {
      identities.push(identity);
      return { totalHits: 1, resetAt: new Date(Date.now() + 60_000) };
    },
  };
  const app = express();
  app.set("trust proxy", 1);
  app.use(
    createRateLimitMiddleware({
      namespace: "proxy-test",
      limit: 10,
      windowMs: 60_000,
      identity: (request) => request.ip,
    }, store),
    (_request: Request, response: Response) => response.sendStatus(204),
  );

  await withServer(app, async (baseUrl) => {
    const response = await fetch(baseUrl, {
      headers: { "X-Forwarded-For": "198.51.100.44, 203.0.113.19" },
    });
    assert.equal(response.status, 204);
  });
  assert.deepEqual(identities, ["203.0.113.19"]);
});

test("untrusted X-Forwarded-For is ignored when proxy trust is disabled", async () => {
  const identities: string[] = [];
  const store: RateLimitStore = {
    consume: async (_scope, identity) => {
      identities.push(identity);
      return { totalHits: 1, resetAt: new Date(Date.now() + 60_000) };
    },
  };
  const app = express();
  app.set("trust proxy", false);
  app.use(
    createRateLimitMiddleware({
      namespace: "untrusted-proxy-test",
      limit: 10,
      windowMs: 60_000,
      identity: (request) => request.ip,
    }, store),
    (_request: Request, response: Response) => response.sendStatus(204),
  );

  await withServer(app, async (baseUrl) => {
    const response = await fetch(baseUrl, {
      headers: { "X-Forwarded-For": "198.51.100.44" },
    });
    assert.equal(response.status, 204);
  });
  assert.ok(["127.0.0.1", "::ffff:127.0.0.1"].includes(identities[0] ?? ""));
});
