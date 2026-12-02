import { model, Schema } from "mongoose";
import type { Model } from "mongoose";

import {
  footerSchema,
  languageIdField,
  navigationItemSchema,
  sectionSchema,
  slugPattern,
  translationsArray,
} from "./embedded.schemas.js";
import { addPublicationLifecycle, publicationFields } from "./publication.js";
import type {
  FooterContent,
  LanguageTranslation,
  NavigationItem,
  PortfolioSection,
  PublicationFields,
  SectionConfiguration,
  TimestampFields,
  Translations,
} from "./model.types.js";
import { cardTypes } from "./model.types.js";

export interface SettingTranslation extends LanguageTranslation {
  navigation: NavigationItem[];
  sections: SectionConfiguration[];
  contact: PortfolioSection;
  footer: FooterContent;
}

export interface Setting extends PublicationFields, TimestampFields {
  key: string;
  translations: Translations<SettingTranslation>;
}

const settingTranslationSchema = new Schema<SettingTranslation>(
  {
    ...languageIdField,
    navigation: { type: [navigationItemSchema], required: true },
    sections: {
      type: [
        new Schema<SectionConfiguration>(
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
            emptyMessage: { type: String, required: true, trim: true },
          },
          { _id: false },
        ),
      ],
      required: true,
    },
    contact: { type: sectionSchema, required: true },
    footer: { type: footerSchema, required: true },
  },
  { _id: false },
);

export const settingSchema = new Schema<Setting, Model<Setting>>(
  {
    ...publicationFields,
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: slugPattern,
    },
    translations: translationsArray(settingTranslationSchema),
  },
  { timestamps: true },
);

addPublicationLifecycle(settingSchema);
settingSchema.index({ key: 1 }, { unique: true });

export const SettingModel = model<Setting>("Setting", settingSchema);
