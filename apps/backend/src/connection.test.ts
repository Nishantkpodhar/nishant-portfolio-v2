import assert from "node:assert/strict";
import test from "node:test";

import { getMongoConnectionOptions } from "./db/connection.js";

test("production MongoDB connections require TLS and disable automatic collection/index creation", () => {
  assert.deepEqual(
    getMongoConnectionOptions("production", "portfolio"),
    {
      dbName: "portfolio",
      autoCreate: false,
      autoIndex: false,
      connectTimeoutMS: 30_000,
      serverSelectionTimeoutMS: 30_000,
      tls: true,
    },
  );
});

test("non-production MongoDB connections preserve automatic local setup without overriding TLS", () => {
  const options = getMongoConnectionOptions("development", undefined);

  assert.equal(options.autoCreate, true);
  assert.equal(options.autoIndex, true);
  assert.equal(options.tls, undefined);
  assert.equal(options.serverSelectionTimeoutMS, 30_000);
});
