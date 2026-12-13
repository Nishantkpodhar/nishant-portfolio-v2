import assert from "node:assert/strict";
import test from "node:test";

import { buildDuplicateKeyPipeline, indexMatchesSchema } from "./db/index-guard.js";

test("duplicate preflight respects sparse and partial unique-index membership", () => {
  const sparsePipeline = buildDuplicateKeyPipeline(
    { firstKey: 1, secondKey: 1 },
    { sparse: true },
  );
  const partialPipeline = buildDuplicateKeyPipeline(
    { bootstrapAdmin: 1 },
    { partialFilterExpression: { bootstrapAdmin: true } },
  );

  assert.deepEqual(sparsePipeline[0], {
    $match: {
      $or: [
        { firstKey: { $exists: true } },
        { secondKey: { $exists: true } },
      ],
    },
  });
  assert.deepEqual(partialPipeline[0], { $match: { bootstrapAdmin: true } });
  assert.deepEqual(sparsePipeline.at(-1), { $limit: 6 });
});

test("schema index matching includes uniqueness, TTL, and partial-filter options", () => {
  const expected = {
    key: { bootstrapAdmin: 1 },
    unique: true,
    partialFilterExpression: { bootstrapAdmin: true },
  };
  assert.equal(
    indexMatchesSchema(expected, expected.key, {
      unique: true,
      partialFilterExpression: { bootstrapAdmin: true },
    }),
    true,
  );
  assert.equal(
    indexMatchesSchema(expected, expected.key, {
      unique: true,
      partialFilterExpression: { bootstrapAdmin: false },
    }),
    false,
  );
  assert.equal(
    indexMatchesSchema(
      { key: { expiresAt: 1 }, expireAfterSeconds: 3600 },
      { expiresAt: 1 },
      { expireAfterSeconds: 0 },
    ),
    false,
  );
});
