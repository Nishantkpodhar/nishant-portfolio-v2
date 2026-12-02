import assert from "node:assert/strict";
import test from "node:test";

import { adminLoginSchema } from "./authValidation";

test("admin login validation requires a valid email and non-empty password", () => {
  assert.equal(
    adminLoginSchema.safeParse({ email: "admin@example.com", password: "passphrase" }).success,
    true,
  );
  assert.equal(
    adminLoginSchema.safeParse({ email: "not-an-email", password: "passphrase" }).success,
    false,
  );
  assert.equal(
    adminLoginSchema.safeParse({ email: "admin@example.com", password: "" }).success,
    false,
  );
});
