import { z } from "zod";

import { portfolioLocales, type AdminResource } from "../adminTypes";

const requiredText = z.string().trim().min(1, "Required");
const optionalText = z.string();
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase slug");
const metadataSchema = z.array(
  z.object({ label: requiredText, value: z.string() }).strict(),
);
const actionSchema = z.array(
  z.object({
    label: requiredText,
    href: requiredText,
    external: z.boolean().optional(),
  }).strict(),
);
const skillTranslation = z.object({
  title: requiredText,
  description: optionalText.optional(),
  tags: z.array(z.string()).optional(),
  icon: optionalText.optional(),
}).passthrough();
const experienceTranslation = z.object({
  title: requiredText,
  subtitle: optionalText.optional(),
  description: optionalText.optional(),
  metadata: metadataSchema.optional(),
  tags: z.array(z.string()).optional(),
  contributions: z.array(z.string()).optional(),
}).passthrough();
const projectTranslation = z.object({
  title: requiredText,
  subtitle: optionalText.optional(),
  description: optionalText.optional(),
  image: optionalText.optional(),
  imageAlt: optionalText.optional(),
  icon: optionalText.optional(),
  badge: optionalText.optional(),
  tags: z.array(z.string()).optional(),
  metadata: metadataSchema.optional(),
  actions: actionSchema.optional(),
  links: actionSchema.optional(),
  contributions: z.array(z.string()).optional(),
}).passthrough();

const profileSchema = z.object({
  name: requiredText,
  role: requiredText,
  experience: requiredText,
  frontend: requiredText,
  backend: requiredText,
  learning: requiredText,
}).passthrough();
const heroSchema = z.object({
  title: requiredText,
  greeting: requiredText,
  name: requiredText,
  description: requiredText,
  availability: requiredText,
  focusDescription: requiredText,
  technologies: z.array(requiredText),
  actions: actionSchema,
}).passthrough();
const aboutTranslation = z.object({
  profile: profileSchema,
  hero: heroSchema,
  section: z.object({
    id: requiredText,
    type: requiredText,
    enabled: z.boolean(),
    order: z.number().int().nonnegative(),
    title: requiredText,
    layout: z.enum(["grid", "list", "feature"]),
    columns: z.number().int().min(1).max(4),
    items: z.array(z.record(z.string(), z.unknown())),
    emptyMessage: requiredText,
  }).passthrough(),
}).passthrough();

const settingsTranslation = z.object({
  navigation: z.array(z.object({
    id: requiredText,
    label: requiredText,
    href: requiredText,
  }).passthrough()),
  sections: z.array(z.record(z.string(), z.unknown())),
  contact: z.object({
    id: requiredText,
    type: requiredText,
    enabled: z.boolean(),
    order: z.number().int().nonnegative(),
    title: requiredText,
    layout: z.enum(["grid", "list", "feature"]),
    columns: z.number().int().min(1).max(4),
    items: z.array(z.record(z.string(), z.unknown())),
    emptyMessage: requiredText,
  }).passthrough(),
  footer: z.object({ copyright: requiredText }).passthrough(),
}).passthrough();

function localizedSchema<T extends z.ZodObject>(schema: T) {
  return z.array(schema.extend({ language_id: z.enum(portfolioLocales) }).strict())
    .length(portfolioLocales.length)
    .refine(
      (translations) =>
        new Set(translations.map((translation) => translation.language_id)).size ===
        portfolioLocales.length,
      "Translations must include exactly one entry for each supported language",
    );
}

const localizedAbout = localizedSchema(aboutTranslation);
const localizedSettings = localizedSchema(settingsTranslation);
const localizedSkill = localizedSchema(skillTranslation);
const localizedExperience = localizedSchema(experienceTranslation);
const localizedProject = localizedSchema(projectTranslation);

const aboutPayload = z.object({ slug, translations: localizedAbout }).strict();
const skillPayload = z.object({
  slug,
  order: z.number().int().nonnegative(),
  translations: localizedSkill,
}).strict();
const experiencePayload = z.object({
  slug,
  order: z.number().int().nonnegative(),
  translations: localizedExperience,
}).strict();
const projectPayload = z.object({
  slug,
  order: z.number().int().nonnegative(),
  translations: localizedProject,
}).strict();
const settingsPayload = z.object({
  key: slug,
  translations: localizedSettings,
}).strict();
const mediaPayload = z.object({
  filename: requiredText,
  url: z.url({ protocol: /^https?$/ }),
  mimeType: requiredText,
  sizeBytes: z.number().int().positive(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  altText: localizedSchema(z.object({ altText: requiredText }).strict()),
}).strict();
const messagePayload = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  subject: z.string().trim().min(1).max(150).regex(/^[^\r\n]+$/),
  message: z.string().trim().min(10).max(5000),
  language_id: z.enum(portfolioLocales),
  status: z.enum(["unread", "read", "archived"]),
}).strict();

const payloadSchemas: Record<AdminResource, z.ZodType> = {
  about: aboutPayload,
  skills: skillPayload,
  experiences: experiencePayload,
  projects: projectPayload,
  settings: settingsPayload,
  media: mediaPayload,
  messages: messagePayload,
};

export function validateContentPayload(
  resource: AdminResource,
  payload: unknown,
): Record<string, unknown> {
  return payloadSchemas[resource].parse(payload) as Record<string, unknown>;
}
