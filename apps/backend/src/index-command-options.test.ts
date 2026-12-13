import assert from "node:assert/strict";
import test from "node:test";

import { parseIndexCommandArguments } from "./db/index-command-options.js";

test("index apply requires an exact database confirmation and explicit TTL approval", () => {
  assert.deepEqual(parseIndexCommandArguments([]), {
    apply: false,
    allowTtlIndexes: false,
  });
  assert.deepEqual(
    parseIndexCommandArguments([
      "--apply",
      "--confirm-database",
      "nishant_portfolio",
      "--allow-ttl-indexes",
    ]),
    {
      apply: true,
      confirmDatabase: "nishant_portfolio",
      allowTtlIndexes: true,
    },
  );
  assert.throws(
    () => parseIndexCommandArguments(["--apply"]),
    /requires --confirm-database/,
  );
  assert.throws(
    () => parseIndexCommandArguments(["--allow-ttl-indexes"]),
    /only valid with --apply/,
  );
});
