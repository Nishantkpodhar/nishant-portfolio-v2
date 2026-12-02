import assert from "node:assert/strict";
import { test } from "node:test";

import { portfolioLocales } from "../adminTypes";
import { validateContentPayload } from "./contentValidation";

function skillPayload() {
  return {
    slug: "typescript",
    order: 1,
    translations: portfolioLocales.map((language_id) => ({
      language_id,
      title: `Title ${language_id}`,
      description: "",
      tags: ["types"],
      icon: "",
    })),
  };
}

test("content forms require supported translations in all five locales", () => {
  const payload = skillPayload();
  const result = validateContentPayload("skills", payload);

  assert.deepEqual(
    (result.translations as Array<{ language_id: string }>).map(({ language_id }) => language_id).sort(),
    ["de", "en", "es", "fr", "hi"],
  );
  assert.equal(
    (result.translations as Array<{ language_id: string; title: string }>)
      .find(({ language_id }) => language_id === "hi")?.title,
    "Title hi",
  );

  const missingLocale = skillPayload() as Record<string, unknown>;
  missingLocale.translations = (missingLocale.translations as Array<{ language_id: string }>)
    .filter(({ language_id }) => language_id !== "fr");
  assert.throws(() => validateContentPayload("skills", missingLocale));
  assert.throws(() => validateContentPayload("skills", {
    ...skillPayload(),
    translations: [
      ...(skillPayload().translations as Array<Record<string, unknown>>).slice(1),
      { ...(skillPayload().translations as Array<Record<string, unknown>>)[0], language_id: "hi" },
    ],
  }));
});

test("content forms reject blank localized titles and invalid slugs", () => {
  const missingTitle = skillPayload();
  const german = missingTitle.translations.find(({ language_id }) => language_id === "de");
  if (german) german.title = "";
  assert.throws(() => validateContentPayload("skills", missingTitle));

  const invalidSlug = { ...skillPayload(), slug: "Not a slug" };
  assert.throws(() => validateContentPayload("skills", invalidSlug));
});

test("media metadata requires localized alternative text and a valid URL", () => {
  const payload = {
    filename: "image.png",
    url: "https://example.test/image.png",
    mimeType: "image/png",
    sizeBytes: 1200,
    altText: portfolioLocales.map((language_id) => ({ language_id, altText: `Alt ${language_id}` })),
  };
  assert.equal(validateContentPayload("media", payload).filename, "image.png");
  assert.throws(() => validateContentPayload("media", { ...payload, url: "file:///private/image.png" }));
});

test("message forms validate inbox status and contact fields", () => {
  const payload = {
    name: "Portfolio visitor",
    email: "visitor@example.test",
    subject: "A question",
    message: "I would like to ask a question.",
    language_id: "en",
    status: "unread",
  };
  assert.equal(validateContentPayload("messages", payload).status, "unread");
  assert.throws(() => validateContentPayload("messages", { ...payload, status: "published" }));
});

test("About and Settings localized forms require each locale's structured content", () => {
  const profile = { name: "Name", role: "Role", experience: "Experience", frontend: "Frontend", backend: "Backend", learning: "Learning" };
  const hero = {
    title: "Title",
    greeting: "Greeting",
    name: "Name",
    description: "Description",
    availability: "Availability",
    focusDescription: "Focus",
    technologies: [],
    actions: [],
  };
  const section = {
    id: "about",
    type: "feature",
    enabled: true,
    order: 0,
    title: "About",
    layout: "feature",
    columns: 1,
    items: [],
    emptyMessage: "No items",
  };
  const about = {
    slug: "about",
    translations: portfolioLocales.map((language_id) => ({
      language_id,
      profile,
      hero,
      section,
    })),
  };
  assert.equal(validateContentPayload("about", about).slug, "about");
  assert.throws(() => validateContentPayload("about", {
    ...about,
    translations: (about.translations as Array<Record<string, unknown>>).map((translation) =>
      translation.language_id === "es"
        ? { ...translation, profile: { ...profile, name: "" } }
        : translation,
    ),
  }));

  const contact = {
    id: "contact",
    type: "contact",
    enabled: true,
    order: 0,
    title: "Contact",
    layout: "feature",
    columns: 1,
    items: [],
    emptyMessage: "No items",
  };
  const settings = {
    key: "portfolio-ui",
    translations: portfolioLocales.map((language_id) => ({
        language_id,
        navigation: [],
        sections: [],
        contact,
        footer: { copyright: `Copyright ${language_id}` },
      })),
  };
  assert.equal(validateContentPayload("settings", settings).key, "portfolio-ui");
});
