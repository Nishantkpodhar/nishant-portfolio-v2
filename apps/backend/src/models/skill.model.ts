import { model, Schema } from "mongoose";
import type { Model } from "mongoose";

import { languageIdField, slugPattern, translationsArray } from "./embedded.schemas.js";
import { addPublicationLifecycle, publicationFields } from "./publication.js";
import type { LanguageTranslation, PublicationFields, TimestampFields, Translations } from "./model.types.js";

export interface SkillTranslation extends LanguageTranslation {
  title: string;
  description?: string;
  tags?: string[];
  icon?: string;
}

export interface Skill extends PublicationFields, TimestampFields {
  slug: string;
  order: number;
  translations: Translations<SkillTranslation>;
}

const skillTranslationSchema = new Schema<SkillTranslation>(
  {
    ...languageIdField,
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    tags: [{ type: String, trim: true }],
    icon: { type: String, trim: true },
  },
  { _id: false },
);

export const skillSchema = new Schema<Skill, Model<Skill>>(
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
    translations: translationsArray(skillTranslationSchema),
  },
  { timestamps: true },
);

addPublicationLifecycle(skillSchema);
skillSchema.index({ slug: 1 }, { unique: true });
skillSchema.index({ status: 1, order: 1 });

export const SkillModel = model<Skill>("Skill", skillSchema);
