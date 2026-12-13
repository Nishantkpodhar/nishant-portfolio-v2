import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import test from "node:test";
import express from "express";

import { corsMiddleware } from "./config/cors.js";
import { env } from "./config/env.js";

async function withCorsServer(run: (baseUrl: string) => Promise<void>): Promise<void> {
  const app = express();
  app.use(corsMiddleware);
  app.get("/resource", (_request, response) => response.status(204).end());

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address() as AddressInfo;

  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
    await once(server, "close");
  }
}

test("CORS preflight allows only configured methods and application headers", async () => {
  const origin = env.CORS_ORIGINS[0];
  assert.ok(origin);

  await withCorsServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/resource`, {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,idempotency-key,x-analytics-user-agent",
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
    assert.equal(
      response.headers.get("Access-Control-Allow-Methods"),
      "GET,HEAD,PUT,PATCH,POST,DELETE",
    );
    assert.equal(
      response.headers.get("Access-Control-Allow-Headers"),
      "Content-Type,Idempotency-Key,X-Analytics-User-Agent",
    );
    assert.equal(response.headers.get("Access-Control-Allow-Credentials"), null);
  });
});

test("CORS does not grant access to an unconfigured origin", async () => {
  const origin = "https://not-allowed.example";
  assert.equal(env.CORS_ORIGINS.includes(origin), false);

  await withCorsServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/resource`, {
      headers: { Origin: origin },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
  });
});
