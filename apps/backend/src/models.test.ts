import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

import { AboutModel, aboutSchema } from "./models/about.model.js";
import { authSessionSchema } from "./models/auth-session.model.js";
import { experienceSchema } from "./models/experience.model.js";
import { MediaModel, mediaSchema } from "./models/media.model.js";
import { MessageModel, messageSchema } from "./models/message.model.js";
import { PageViewModel, pageViewSchema } from "./models/page-view.model.js";
import { rateLimitCounterSchema } from "./models/rate-limit-counter.model.js";
import { ProjectModel, projectSchema } from "./models/project.model.js";
import { SettingModel, settingSchema } from "./models/setting.model.js";
import { SkillModel, skillSchema } from "./models/skill.model.js";
import { UserModel, userSchema } from "./models/user.model.js";
import { VisitorSessionModel, visitorSessionSchema } from "./models/visitor-session.model.js";
import { findPublished } from "./models/publication.js";
import { portfolioLocales } from "./models/model.types.js";
import type { PortfolioLocale, Translations } from "./models/model.types.js";

function translated<T>(select: (language_id: PortfolioLocale) => T): Translations<T> {
  return portfolioLocales.map((language_id) => ({ language_id, ...select(language_id) }));
}

test("user and message schemas validate required fields and contact constraints", async () => {
  await assert.rejects(new UserModel({}).validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.email);
    assert.ok(error.errors.displayName);
    assert.ok(error.errors.passwordHash);
    return true;
  });

  const invalidMessage = new MessageModel({
    name: "Sender",
    email: "not-an-email",
    subject: "Line one\nLine two",
    message: "Too short",
    language_id: "it",
  });
  await assert.rejects(invalidMessage.validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.email);
    assert.ok(error.errors.subject);
    assert.ok(error.errors.language_id);
    return true;
  });
});

test("translated content requires exactly one translation per language and a valid slug", async () => {
  const incomplete = new SkillModel({
    slug: "skill 1",
    order: 0,
    translations: [{ language_id: "en", title: "Example" }],
  });

  await assert.rejects(incomplete.validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.slug);
    assert.ok(error.errors.translations);
    return true;
  });

  const translatedSkill = new SkillModel({
    slug: "example-skill",
    order: 0,
    translations: translated((language_id) => ({ title: `Title ${language_id}` })),
  });
  await assert.doesNotReject(translatedSkill.validate());

  const duplicateLanguage = new SkillModel({
    slug: "duplicate-language",
    order: 0,
    translations: [
      { language_id: "en", title: "English" },
      { language_id: "en", title: "Duplicate" },
      { language_id: "de", title: "German" },
      { language_id: "fr", title: "French" },
      { language_id: "es", title: "Spanish" },
    ],
  });
  await assert.rejects(duplicateLanguage.validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.translations);
    return true;
  });
});

test("publishable models default to draft and set publication metadata", async () => {
  const translations = translated((language_id) => ({ title: `Project ${language_id}` }));
  const project = new ProjectModel({
    slug: "example-project",
    order: 0,
    translations,
  });
  assert.equal(project.status, "draft");
  assert.equal(project.publishedAt, undefined);

  project.status = "published";
  await project.validate();
  assert.ok(project.publishedAt);

  project.status = "archived";
  project.archivedAt = undefined;
  await project.validate();
  assert.ok(project.archivedAt);

  const query = findPublished(ProjectModel, { status: "draft", slug: "example-project" });
  assert.equal(query.getFilter().status, "published");
  assert.equal(query.getFilter().slug, "example-project");
});

test("media, settings, and about schemas have timestamps and required localized fields", async () => {
  await assert.rejects(new AboutModel({ slug: "portfolio-about" }).validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.translations);
    return true;
  });

  await assert.rejects(new SettingModel({ key: "Bad Key" }).validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.key);
    return true;
  });
  assert.ok(settingSchema.options.timestamps);

  const media = new MediaModel({
    filename: "image.png",
    url: "javascript:alert(1)",
    mimeType: "image/png",
    sizeBytes: 120,
    altText: translated(() => ({ altText: "Image" })),
  });
  await assert.rejects(media.validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.url);
    return true;
  });

  assert.ok(mediaSchema.options.timestamps);
  assert.ok(aboutSchema.options.timestamps);
});

test("indexes cover unique identities and documented list queries only", () => {
  for (const schema of [aboutSchema, skillSchema, experienceSchema, projectSchema]) {
    assert.ok(schema.indexes().some(([keys, options]) => keys.slug === 1 && options.unique === true));
  }

  assert.ok(settingSchema.indexes().some(([keys, options]) => keys.key === 1 && options.unique === true));

  for (const schema of [skillSchema, experienceSchema, projectSchema]) {
    assert.ok(schema.indexes().some(([keys]) => keys.status === 1 && keys.order === 1));
  }

  assert.ok(messageSchema.indexes().some(([keys]) => keys.status === 1 && keys.createdAt === -1));
  assert.ok(userSchema.indexes().some(([keys, options]) => keys.email === 1 && options.unique === true));
  assert.ok(userSchema.indexes().some(([keys, options]) =>
    keys.bootstrapAdmin === 1 &&
    options.unique === true &&
    options.partialFilterExpression?.bootstrapAdmin === true,
  ));
  assert.ok(authSessionSchema.indexes().some(([keys, options]) =>
    keys.expiresAt === 1 && options.expireAfterSeconds === 0,
  ));
  assert.ok(mediaSchema.indexes().some(([keys, options]) =>
    keys.assetId === 1 && options.unique === true && options.sparse === true,
  ));
  assert.ok(mediaSchema.indexes().some(([keys, options]) =>
    keys.publicId === 1 && options.unique === true && options.sparse === true,
  ));
  assert.ok(mediaSchema.indexes().some(([keys]) => keys.url === 1));
  assert.ok(pageViewSchema.indexes().some(([keys, options]) =>
    keys.eventId === 1 && options.unique === true,
  ));
  assert.ok(pageViewSchema.indexes().some(([keys]) =>
    keys.sessionId === 1 && keys.createdAt === -1,
  ));
  assert.ok(visitorSessionSchema.indexes().some(([keys, options]) =>
    keys.sessionId === 1 && options.unique === true,
  ));
  assert.ok(visitorSessionSchema.indexes().some(([keys]) =>
    keys.visitorId === 1 && keys.firstSeenAt === -1,
  ));
  assert.ok(visitorSessionSchema.indexes().some(([keys]) =>
    keys.firstSeenAt === -1 && Object.keys(keys).length === 1,
  ));
  assert.ok(visitorSessionSchema.indexes().some(([keys]) =>
    keys.countryCode === 1 && keys.firstSeenAt === -1,
  ));
  assert.ok(visitorSessionSchema.indexes().some(([keys]) =>
    keys.deviceType === 1 && keys.firstSeenAt === -1,
  ));
  assert.equal(pageViewSchema.indexes().some(([keys]) => keys.path === 1), false);
  assert.equal(pageViewSchema.path("ip"), undefined);
  assert.equal(visitorSessionSchema.path("ip"), undefined);
});

test("analytics retention and rate-limit TTL indexes stay scoped to their intended data", () => {
  const retentionSeconds = 90 * 24 * 60 * 60;
  assert.ok(pageViewSchema.indexes().some(([keys, options]) =>
    keys.createdAt === -1 && options.expireAfterSeconds === retentionSeconds,
  ));
  assert.ok(visitorSessionSchema.indexes().some(([keys, options]) =>
    keys.lastSeenAt === -1 && options.expireAfterSeconds === retentionSeconds,
  ));

  for (const schema of [
    aboutSchema,
    experienceSchema,
    mediaSchema,
    messageSchema,
    projectSchema,
    settingSchema,
    skillSchema,
  ]) {
    assert.equal(
      schema.indexes().some(([, options]) => options.expireAfterSeconds !== undefined),
      false,
    );
  }
  assert.ok(rateLimitCounterSchema.indexes().some(([keys, options]) =>
    keys.resetAt === 1 && options.expireAfterSeconds === 0,
  ));
});

test("analytics models validate UUID identities and expose no raw IP fields", async () => {
  const invalidPageView = new PageViewModel({
    eventId: "not-an-event",
    visitorId: "not-a-visitor",
    sessionId: "not-a-session",
    path: "/en",
    pageTitle: "Home",
    language_id: "en",
    browser: "Other",
    operatingSystem: "Other",
    deviceType: "unknown",
  });
  await assert.rejects(invalidPageView.validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.eventId);
    assert.ok(error.errors.visitorId);
    assert.ok(error.errors.sessionId);
    return true;
  });

  const invalidSession = new VisitorSessionModel({
    visitorId: "not-a-visitor",
    sessionId: "not-a-session",
    firstSeenAt: new Date(),
    lastSeenAt: new Date(),
    lastPath: "/en",
    browser: "Other",
    operatingSystem: "Other",
    deviceType: "unknown",
  });
  await assert.rejects(invalidSession.validate(), (error: unknown) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors.visitorId);
    assert.ok(error.errors.sessionId);
    return true;
  });
});
