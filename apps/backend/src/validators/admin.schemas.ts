import { z } from "zod";

import { portfolioLocales } from "../models/model.types.js";
import { cloudinaryResourceTypes } from "../models/media.model.js";
import { messageStatuses } from "../models/message.model.js";

const text = z.string().trim().min(1);
const optionalText = z.string().trim().optional();
const actionSchema = z.object({
  label: text,
  href: text,
  external: z.boolean().optional(),
}).strict();
const metadataSchema = z.object({ label: text, value: z.string() }).strict();
const cardSchema = z.object({
  id: text,
  type: text,
  title: text,
  subtitle: optionalText,
  description: optionalText,
  image: optionalText,
  imageAlt: optionalText,
  icon: optionalText,
  badge: optionalText,
  tags: z.array(text).optional(),
  metadata: z.array(metadataSchema).optional(),
  actions: z.array(actionSchema).optional(),
  links: z.array(actionSchema).optional(),
  contributions: z.array(text).optional(),
}).strict();
const sectionSchema = z.object({
  id: text,
  type: text,
  enabled: z.boolean(),
  order: z.number().int().nonnegative(),
  title: text,
  subtitle: optionalText,
  description: optionalText,
  layout: z.enum(["grid", "list", "feature"]),
  columns: z.number().int().min(1).max(4),
  items: z.array(cardSchema),
  emptyMessage: text,
}).strict();
const sectionConfigurationSchema = sectionSchema.omit({ items: true });
const localized = <T extends z.ZodObject>(schema: T) =>
  z.array(schema.extend({ language_id: z.enum(portfolioLocales) }).strict())
    .length(portfolioLocales.length)
    .refine(
      (translations) =>
        new Set(translations.map((translation) => translation.language_id)).size ===
        portfolioLocales.length,
      "Translations must include exactly one entry for each supported language",
    );

const profileSchema = z.object({
  name: text,
  role: text,
  experience: text,
  frontend: text,
  backend: text,
  learning: text,
}).strict();
const heroSchema = z.object({
  title: text,
  greeting: text,
  name: text,
  description: text,
  availability: text,
  focusDescription: text,
  technologies: z.array(text),
  actions: z.array(actionSchema),
}).strict();
const aboutTranslationSchema = z.object({
  profile: profileSchema,
  hero: heroSchema,
  section: sectionSchema,
}).strict();

const skillTranslationSchema = z.object({
  title: text,
  description: optionalText,
  tags: z.array(text).optional(),
  icon: optionalText,
}).strict();
const experienceTranslationSchema = z.object({
  title: text,
  subtitle: optionalText,
  description: optionalText,
  metadata: z.array(metadataSchema).optional(),
  tags: z.array(text).optional(),
  contributions: z.array(text).optional(),
}).strict();
const projectTranslationSchema = z.object({
  title: text,
  subtitle: optionalText,
  description: optionalText,
  image: optionalText,
  imageAlt: optionalText,
  icon: optionalText,
  badge: optionalText,
  tags: z.array(text).optional(),
  metadata: z.array(metadataSchema).optional(),
  actions: z.array(actionSchema).optional(),
  links: z.array(actionSchema).optional(),
  contributions: z.array(text).optional(),
}).strict();
const navigationItemSchema = z.object({ id: text, label: text, href: text }).strict();
const settingTranslationSchema = z.object({
  navigation: z.array(navigationItemSchema),
  sections: z.array(sectionConfigurationSchema),
  contact: sectionSchema,
  footer: z.object({ copyright: text }).strict(),
}).strict();
const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const order = z.number().int().nonnegative();

export const resourceSchemas = {
  about: {
    create: z.object({
      slug,
      translations: localized(aboutTranslationSchema),
    }).strict(),
  },
  skills: {
    create: z.object({
      slug,
      order,
      translations: localized(skillTranslationSchema),
    }).strict(),
  },
  experiences: {
    create: z.object({
      slug,
      order,
      translations: localized(experienceTranslationSchema),
    }).strict(),
  },
  projects: {
    create: z.object({
      slug,
      order,
      translations: localized(projectTranslationSchema),
    }).strict(),
  },
  settings: {
    create: z.object({
      key: slug,
      translations: localized(settingTranslationSchema),
    }).strict(),
  },
  media: {
    create: z.object({
      filename: text,
      url: z.url({ protocol: /^https?$/ }),
      mimeType: text,
      sizeBytes: z.number().int().positive(),
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional(),
      assetId: text,
      publicId: text,
      format: text,
      resourceType: z.enum(cloudinaryResourceTypes),
      altText: localized(z.object({ altText: text }).strict()),
    }).strict(),
  },
  messages: {
    create: z.object({
      name: z.string().trim().min(1).max(100),
      email: z.email().max(254),
      subject: z.string().trim().min(1).max(150).regex(/^[^\r\n]+$/),
      message: z.string().trim().min(10).max(5000),
      language_id: z.enum(portfolioLocales).default("en"),
    }).strict(),
    update: z.object({
      name: z.string().trim().min(1).max(100).optional(),
      email: z.email().max(254).optional(),
      subject: z.string().trim().min(1).max(150).regex(/^[^\r\n]+$/).optional(),
      message: z.string().trim().min(10).max(5000).optional(),
      language_id: z.enum(portfolioLocales).optional(),
      status: z.enum(messageStatuses).optional(),
    }).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required"),
  },
} as const;

export const resourceUpdateSchemas = {
  about: resourceSchemas.about.create.partial(),
  skills: resourceSchemas.skills.create.partial(),
  experiences: resourceSchemas.experiences.create.partial(),
  projects: resourceSchemas.projects.create.partial(),
  settings: resourceSchemas.settings.create.partial(),
  media: z.object({
    altText: localized(z.object({ altText: text }).strict()).optional(),
  }).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required"),
} as const;

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["createdAt", "updatedAt", "order", "slug", "key", "name", "email", "subject", "filename"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  status: z.string().trim().min(1).optional(),
  resourceType: z.enum(cloudinaryResourceTypes).optional(),
  language_id: z.enum(portfolioLocales).optional(),
  search: z.string().trim().max(100).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  slug: z.string().trim().min(1).max(100).optional(),
  key: z.string().trim().min(1).max(100).optional(),
}).strict().superRefine((query, context) => {
  if (Boolean(query.from) !== Boolean(query.to)) {
    context.addIssue({
      code: "custom",
      path: ["from"],
      message: "from and to must be provided together",
    });
  }
});

export const idParamsSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid record ID"),
}).strict();

export const publicLanguageQuerySchema = z.object({
  language_id: z.enum(portfolioLocales).default("en"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict();
