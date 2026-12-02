import { model, Schema } from "mongoose";
import type { Model } from "mongoose";

import { languageIdField, metadataSchema, slugPattern, translationsArray } from "./embedded.schemas.js";
import { addPublicationLifecycle, publicationFields } from "./publication.js";
import type { LanguageTranslation, PortfolioCard, PublicationFields, TimestampFields, Translations } from "./model.types.js";

export type ExperienceTranslation = LanguageTranslation & Pick<
  PortfolioCard,
  "title" | "subtitle" | "description" | "metadata" | "tags" | "contributions"
>;

export interface Experience extends PublicationFields, TimestampFields {
  slug: string;
  order: number;
  translations: Translations<ExperienceTranslation>;
}

const experienceTranslationSchema = new Schema<ExperienceTranslation>(
  {
    ...languageIdField,
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true },
    description: { type: String, trim: true },
    metadata: { type: [metadataSchema], default: undefined },
    tags: [{ type: String, trim: true }],
    contributions: [{ type: String, trim: true }],
  },
  { _id: false },
);

export const experienceSchema = new Schema<Experience, Model<Experience>>(
  {
    ...publicationFields,
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: slugPattern,
    },
    order: { type: Number, required: true, min: 0, validate: Number.isInteger },
    translations: translationsArray(experienceTranslationSchema),
  },
  { timestamps: true },
);

addPublicationLifecycle(experienceSchema);
experienceSchema.index({ slug: 1 }, { unique: true });
experienceSchema.index({ status: 1, order: 1 });

export const ExperienceModel = model<Experience>("Experience", experienceSchema);
