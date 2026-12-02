import { readFileSync } from "node:fs";
import { z } from "zod";

import type { About } from "../models/about.model.js";
import type { Experience } from "../models/experience.model.js";
import type { Project } from "../models/project.model.js";
import type { Setting } from "../models/setting.model.js";
import type { Skill } from "../models/skill.model.js";
import type { Translations, SectionConfiguration } from "../models/model.types.js";
import { cardTypes, portfolioLocales } from "../models/model.types.js";

const actionSchema = z.object({
  label: z.string(),
  href: z.string(),
  external: z.boolean().optional(),
});

const metadataSchema = z.object({
  label: z.string(),
  value: z.string(),
});

const portfolioCardSchema = z.object({
  id: z.string(),
  type: z.enum(cardTypes),
  title: z.string(),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional(),
  icon: z.string().optional(),
  badge: z.string().optional(),
  tags: z.array(z.string()).optional(),
  metadata: z.array(metadataSchema).optional(),
  actions: z.array(actionSchema).optional(),
  links: z.array(actionSchema).optional(),
  contributions: z.array(z.string()).optional(),
});

const sectionSchema = z.object({
  id: z.string(),
  type: z.enum(cardTypes),
  enabled: z.boolean(),
  order: z.number().int().min(0),
  title: z.string(),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  layout: z.enum(["grid", "list", "feature"]),
  columns: z.number().int().min(1).max(4),
  items: z.array(portfolioCardSchema),
  emptyMessage: z.string(),
});

const profileSchema = z.object({
  name: z.string(),
  role: z.string(),
  experience: z.string(),
  frontend: z.string(),
  backend: z.string(),
  learning: z.string(),
});

const heroSchema = z.object({
  title: z.string(),
  greeting: z.string(),
  name: z.string(),
  description: z.string(),
  availability: z.string(),
  focusDescription: z.string(),
  technologies: z.array(z.string()),
  actions: z.array(actionSchema),
});

const navigationItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  href: z.string(),
});

const portfolioSchema = z.object({
  locale: z.enum(portfolioLocales),
  profile: profileSchema,
  hero: heroSchema,
  about: sectionSchema,
  skills: sectionSchema,
  experience: sectionSchema,
  projects: sectionSchema,
  contact: sectionSchema,
  sections: z.array(sectionSchema),
  navigation: z.array(navigationItemSchema),
  footer: z.object({ copyright: z.string() }),
});

const sourceSchema = z.object({
  locales: z.object({
    en: portfolioSchema,
    hi: portfolioSchema,
    de: portfolioSchema,
    fr: portfolioSchema,
    es: portfolioSchema,
  }),
});

type SourcePortfolio = z.infer<typeof portfolioSchema>;
type SourceCard = z.infer<typeof portfolioCardSchema>;
type SourceSection = z.infer<typeof sectionSchema>;
type SourceSectionKey = "skills" | "experience" | "projects";

export interface SeedDocuments {
  about: About;
  skills: Skill[];
  experiences: Experience[];
  projects: Project[];
  setting: Setting;
}

function localize<T>(select: (portfolio: SourcePortfolio) => T): Translations<T> {
  return portfolioLocales.map((language_id) => ({
    language_id,
    ...select(source.locales[language_id]),
  }));
}

function toSectionConfiguration(section: SourceSection): SectionConfiguration {
  return {
    id: section.id,
    type: section.type,
    enabled: section.enabled,
    order: section.order,
    title: section.title,
    subtitle: section.subtitle,
    description: section.description,
    layout: section.layout,
    columns: section.columns,
    emptyMessage: section.emptyMessage,
  };
}

function toOrderedContent<T>(
  sectionKey: SourceSectionKey,
  mapCard: (card: SourceCard) => T,
): Array<{ slug: string; order: number; status: "draft"; translations: Translations<T> }> {
  const sourceCards = source.locales.en[sectionKey].items;
  const sourceIds = sourceCards.map(({ id }) => id);

  if (new Set(sourceIds).size !== sourceIds.length) {
    throw new Error(`Duplicate ${sectionKey} item IDs in the English source data`);
  }

  for (const locale of portfolioLocales) {
    const localizedIds = source.locales[locale][sectionKey].items.map(({ id }) => id);
    if (
      new Set(localizedIds).size !== localizedIds.length ||
      [...localizedIds].sort().join(",") !== [...sourceIds].sort().join(",")
    ) {
      throw new Error(`Mismatched ${sectionKey} item IDs for locale "${locale}"`);
    }
  }

  return sourceCards.map((sourceCard, order) => ({
    slug: sourceCard.id,
    order,
    status: "draft",
    translations: localize((portfolio) => {
      const localizedCard = portfolio[sectionKey].items.find(({ id }) => id === sourceCard.id);
      if (!localizedCard) {
        throw new Error(`Missing ${sectionKey} item "${sourceCard.id}" for a supported locale`);
      }
      return mapCard(localizedCard);
    }),
  }));
}

const source = sourceSchema.parse(
  JSON.parse(
    readFileSync(new URL("../../../portfolio/src/data/portfolio.mock.json", import.meta.url), "utf8"),
  ),
);

for (const language_id of portfolioLocales) {
  if (source.locales[language_id].locale !== language_id) {
    throw new Error(`Source language_id does not match the "${language_id}" portfolio data`);
  }
}

export function buildSeedDocuments(): SeedDocuments {
  const about: About = {
    slug: "portfolio-about",
    status: "draft",
    translations: localize((portfolio) => ({
      profile: portfolio.profile,
      hero: portfolio.hero,
      section: portfolio.about,
    })),
  };

  const skills: Skill[] = toOrderedContent("skills", (card) => ({
    title: card.title,
    description: card.description,
    tags: card.tags,
    icon: card.icon,
  }));

  const experiences: Experience[] = toOrderedContent("experience", (card) => ({
    title: card.title,
    subtitle: card.subtitle,
    description: card.description,
    metadata: card.metadata,
    tags: card.tags,
    contributions: card.contributions,
  }));

  const projects: Project[] = toOrderedContent("projects", (card) => ({
    title: card.title,
    subtitle: card.subtitle,
    description: card.description,
    image: card.image,
    imageAlt: card.imageAlt,
    icon: card.icon,
    badge: card.badge,
    tags: card.tags,
    metadata: card.metadata,
    actions: card.actions,
    links: card.links,
    contributions: card.contributions,
  }));

  const setting: Setting = {
    key: "portfolio-ui",
    status: "draft",
    translations: localize((portfolio) => ({
      navigation: portfolio.navigation,
      sections: portfolio.sections.map(toSectionConfiguration),
      contact: portfolio.contact,
      footer: portfolio.footer,
    })),
  };

  return { about, skills, experiences, projects, setting };
}

export { portfolioLocales };
