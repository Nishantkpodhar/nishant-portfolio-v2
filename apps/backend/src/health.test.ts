import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import test from "node:test";
import express from "express";

import { createHealthRouter } from "./routes/health.routes.js";

test("liveness stays available while readiness reflects database availability", async () => {
  const app = express();
  app.use("/health", createHealthRouter(() => false));
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}/health`;

  try {
    const live = await fetch(baseUrl);
    assert.equal(live.status, 200);
    assert.deepEqual(await live.json(), {
      success: true,
      message: "Backend is healthy",
      data: { status: "UP" },
    });

    const notReady = await fetch(`${baseUrl}/ready`);
    assert.equal(notReady.status, 503);
    const body = await notReady.json() as { code: string };
    assert.equal(body.code, "DATABASE_UNAVAILABLE");
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("readiness returns ready when the database health check succeeds", async () => {
  const app = express();
  app.use("/health", createHealthRouter(() => true));
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address() as AddressInfo;

  try {
    const ready = await fetch(`http://127.0.0.1:${address.port}/health/ready`);
    assert.equal(ready.status, 200);
    assert.deepEqual(await ready.json(), {
      success: true,
      message: "Backend is ready",
      data: { status: "READY" },
    });
  } finally {
    server.close();
    await once(server, "close");
  }
});
