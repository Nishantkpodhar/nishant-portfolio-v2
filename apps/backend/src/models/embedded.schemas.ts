import { Schema } from "mongoose";

import type {
  CardMetadata,
  FooterContent,
  HeroContent,
  NavigationItem,
  PortfolioAction,
  PortfolioCard,
  PortfolioSection,
  ProfileContent,
  LanguageTranslation,
} from "./model.types.js";
import { cardTypes, portfolioLocales } from "./model.types.js";

export const actionSchema = new Schema<PortfolioAction>(
  {
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
    external: { type: Boolean, default: false },
  },
  { _id: false },
);

export const metadataSchema = new Schema<CardMetadata>(
  {
    label: { type: String, required: true, trim: true },
    value: {
      type: Schema.Types.Mixed,
      required: true,
      validate: {
        validator: (value: unknown) => typeof value === "string",
        message: "Metadata value must be a string",
      },
    },
  },
  { _id: false },
);

export const cardSchema = new Schema<PortfolioCard>(
  {
    id: { type: String, required: true, trim: true },
    type: { type: String, enum: cardTypes, required: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true },
    description: { type: String, trim: true },
    image: { type: String, trim: true },
    imageAlt: { type: String, trim: true },
    icon: { type: String, trim: true },
    badge: { type: String, trim: true },
    tags: [{ type: String, trim: true }],
    metadata: { type: [metadataSchema], default: undefined },
    actions: { type: [actionSchema], default: undefined },
    links: { type: [actionSchema], default: undefined },
    contributions: [{ type: String, trim: true }],
  },
  { _id: false },
);

export const sectionSchema = new Schema<PortfolioSection>(
  {
    id: { type: String, required: true, trim: true },
    type: { type: String, enum: cardTypes, required: true },
    enabled: { type: Boolean, required: true },
    order: { type: Number, required: true, min: 0, validate: Number.isInteger },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true },
    description: { type: String, trim: true },
    layout: { type: String, enum: ["grid", "list", "feature"], required: true },
    columns: { type: Number, required: true, min: 1, max: 4, validate: Number.isInteger },
    items: { type: [cardSchema], required: true, default: [] },
    emptyMessage: { type: String, required: true, trim: true },
  },
  { _id: false },
);

export const profileSchema = new Schema<ProfileContent>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    experience: { type: String, required: true, trim: true },
    frontend: { type: String, required: true, trim: true },
    backend: { type: String, required: true, trim: true },
    learning: { type: String, required: true, trim: true },
  },
  { _id: false },
);

export const heroSchema = new Schema<HeroContent>(
  {
    title: { type: String, required: true, trim: true },
    greeting: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    availability: { type: String, required: true, trim: true },
    focusDescription: { type: String, required: true, trim: true },
    technologies: [{ type: String, required: true, trim: true }],
    actions: { type: [actionSchema], required: true },
  },
  { _id: false },
);

export const navigationItemSchema = new Schema<NavigationItem>(
  {
    id: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    href: { type: String, required: true, trim: true },
  },
  { _id: false },
);

export const footerSchema = new Schema<FooterContent>(
  {
    copyright: { type: String, required: true, trim: true },
  },
  { _id: false },
);

export const languageIdField = {
  language_id: { type: String, enum: [...portfolioLocales], required: true },
};

export function translationsArray<T extends LanguageTranslation>(translationSchema: Schema<T>) {
  return {
    type: [translationSchema],
    required: true,
    validate: {
      validator: (translations: unknown): boolean => {
        if (!Array.isArray(translations) || translations.length !== portfolioLocales.length) {
          return false;
        }
        const languageIds = translations.flatMap((translation) => {
          if (
            typeof translation === "object" &&
            translation !== null &&
            "language_id" in translation &&
            typeof translation.language_id === "string"
          ) {
            return [translation.language_id];
          }
          return [];
        });
        return (
          languageIds.every((languageId) => typeof languageId === "string") &&
          new Set(languageIds).size === portfolioLocales.length &&
          portfolioLocales.every((languageId) => languageIds.includes(languageId))
        );
      },
      message: "Translations must include exactly one entry for each supported language",
    },
  };
}

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
