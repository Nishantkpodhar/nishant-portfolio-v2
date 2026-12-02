import { model, Schema } from "mongoose";
import type { Model } from "mongoose";

import { heroSchema, languageIdField, profileSchema, sectionSchema, slugPattern, translationsArray } from "./embedded.schemas.js";
import { addPublicationLifecycle, publicationFields } from "./publication.js";
import type {
  HeroContent,
  LanguageTranslation,
  PortfolioSection,
  ProfileContent,
  PublicationFields,
  TimestampFields,
  Translations,
} from "./model.types.js";

export interface AboutTranslation extends LanguageTranslation {
  profile: ProfileContent;
  hero: HeroContent;
  section: PortfolioSection;
}

export interface About extends PublicationFields, TimestampFields {
  slug: string;
  translations: Translations<AboutTranslation>;
}

const aboutTranslationSchema = new Schema<AboutTranslation>(
  {
    ...languageIdField,
    profile: { type: profileSchema, required: true },
    hero: { type: heroSchema, required: true },
    section: { type: sectionSchema, required: true },
  },
  { _id: false },
);

export const aboutSchema = new Schema<About, Model<About>>(
  {
    ...publicationFields,
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: slugPattern,
    },
    translations: translationsArray(aboutTranslationSchema),
  },
  { timestamps: true },
);

addPublicationLifecycle(aboutSchema);
aboutSchema.index({ slug: 1 }, { unique: true });

export const AboutModel = model<About>("About", aboutSchema);
