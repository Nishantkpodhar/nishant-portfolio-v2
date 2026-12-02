import assert from "node:assert/strict";
import { test } from "node:test";

import { serializeRequestError } from "./utils/logger.js";

test("request error logs omit messages and stack traces", () => {
  const serialized = serializeRequestError(new Error("sensitive internal detail"));

  assert.deepEqual(serialized, { type: "Error" });
  assert.equal(JSON.stringify(serialized).includes("sensitive internal detail"), false);
  assert.equal("stack" in serialized, false);
});
