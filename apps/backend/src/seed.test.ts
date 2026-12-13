import assert from "node:assert/strict";
import test from "node:test";

import { buildSeedDocuments } from "./scripts/seed-content.js";
import { insertOnlyUpsert, parseSeedArguments } from "./scripts/seed-safety.js";
import { portfolioLocales } from "./models/model.types.js";

test("seed uses only the existing portfolio content in every locale", () => {
  const documents = buildSeedDocuments();
  assert.equal(documents.skills.length, 7);
  assert.equal(documents.experiences.length, 5);
  assert.equal(documents.projects.length, 5);

  const seededContent = [
    documents.about,
    ...documents.skills,
    ...documents.experiences,
    ...documents.projects,
    documents.setting,
  ];

  for (const document of seededContent) {
    assert.equal(document.status, "draft");
    assert.deepEqual(
      document.translations.map(({ language_id }) => language_id).sort(),
      [...portfolioLocales].sort(),
    );
  }

  assert.equal(seededContent.length, 19);
  assert.equal(seededContent.reduce((count, record) => count + record.translations.length, 0), 95);
  assert.equal(documents.about.slug, "portfolio-about");
  assert.equal(documents.setting.key, "portfolio-ui");
});

test("seed upserts are insert-only and cannot overwrite existing content", () => {
  const operation = insertOnlyUpsert("slug", "project-01", {
    slug: "project-01",
    status: "draft",
    translations: [{ language_id: "en", title: "Existing source content" }],
  });

  assert.equal(operation.updateOne.filter.slug, "project-01");
  assert.equal(operation.updateOne.upsert, true);
  assert.deepEqual(operation.updateOne.update, {
    $setOnInsert: {
      slug: "project-01",
      status: "draft",
      translations: [{ language_id: "en", title: "Existing source content" }],
    },
  });
  assert.equal("$set" in operation.updateOne.update, false);
});

test("seed apply requires an explicit confirmed database and rejects ambiguous modes", () => {
  assert.deepEqual(parseSeedArguments([]), { apply: false, allowTtlIndexes: false });
  assert.deepEqual(parseSeedArguments(["--dry-run"]), { apply: false, allowTtlIndexes: false });
  assert.deepEqual(
    parseSeedArguments([
      "--apply",
      "--confirm-database",
      "nishant_portfolio",
      "--allow-ttl-indexes",
    ]),
    { apply: true, confirmDatabase: "nishant_portfolio", allowTtlIndexes: true },
  );
  assert.throws(() => parseSeedArguments(["--apply"]), /requires --confirm-database/);
  assert.throws(
    () => parseSeedArguments(["--apply", "--dry-run", "--confirm-database", "db"]),
    /cannot be used together/,
  );
  assert.throws(() => parseSeedArguments(["--allow-ttl-indexes"]), /only valid with --apply/);
});
