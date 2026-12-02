import { model, Schema } from "mongoose";
import type { Model } from "mongoose";

import { actionSchema, languageIdField, metadataSchema, slugPattern, translationsArray } from "./embedded.schemas.js";
import { addPublicationLifecycle, publicationFields } from "./publication.js";
import type { LanguageTranslation, PortfolioCard, PublicationFields, TimestampFields, Translations } from "./model.types.js";

export type ProjectTranslation = LanguageTranslation & Pick<PortfolioCard,
  | "title"
  | "subtitle"
  | "description"
  | "image"
  | "imageAlt"
  | "icon"
  | "badge"
  | "tags"
  | "metadata"
  | "actions"
  | "links"
  | "contributions"
>;

export interface Project extends PublicationFields, TimestampFields {
  slug: string;
  order: number;
  translations: Translations<ProjectTranslation>;
}

const projectTranslationSchema = new Schema<ProjectTranslation>(
  {
    ...languageIdField,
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

export const projectSchema = new Schema<Project, Model<Project>>(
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
    translations: translationsArray(projectTranslationSchema),
  },
  { timestamps: true },
);

addPublicationLifecycle(projectSchema);
projectSchema.index({ slug: 1 }, { unique: true });
projectSchema.index({ status: 1, order: 1 });

export const ProjectModel = model<Project>("Project", projectSchema);
