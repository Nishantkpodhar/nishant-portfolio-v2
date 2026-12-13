import { model, Schema } from "mongoose";
import type { Model } from "mongoose";

import { languageIdField, translationsArray } from "./embedded.schemas.js";
import { addPublicationLifecycle, publicationFields } from "./publication.js";
import type { LanguageTranslation, PublicationFields, TimestampFields, Translations } from "./model.types.js";

export const cloudinaryResourceTypes = ["image", "raw"] as const;
export type CloudinaryResourceType = (typeof cloudinaryResourceTypes)[number];

export interface MediaTranslation extends LanguageTranslation {
  altText: string;
}

export interface Media extends PublicationFields, TimestampFields {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  assetId?: string;
  publicId?: string;
  format?: string;
  resourceType?: CloudinaryResourceType;
  uploadedAt?: Date;
  altText: Translations<MediaTranslation>;
}

const mediaTranslationSchema = new Schema<MediaTranslation>(
  {
    ...languageIdField,
    altText: { type: String, required: true, trim: true },
  },
  { _id: false },
);

export const mediaSchema = new Schema<Media, Model<Media>>(
  {
    ...publicationFields,
    filename: { type: String, required: true, trim: true },
    url: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value: string) => {
          try {
            const parsed = new URL(value);
            return parsed.protocol === "https:" || parsed.protocol === "http:";
          } catch {
            return false;
          }
        },
        message: "Media URL must be an HTTP(S) URL",
      },
    },
    mimeType: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 1, validate: Number.isInteger },
    width: { type: Number, min: 1, validate: Number.isInteger },
    height: { type: Number, min: 1, validate: Number.isInteger },
    assetId: { type: String, trim: true },
    publicId: { type: String, trim: true },
    format: { type: String, trim: true, lowercase: true },
    resourceType: { type: String, enum: [...cloudinaryResourceTypes] },
    uploadedAt: { type: Date },
    altText: translationsArray(mediaTranslationSchema),
  },
  { timestamps: true },
);

addPublicationLifecycle(mediaSchema);
mediaSchema.index({ url: 1 });
mediaSchema.index({ assetId: 1 }, { unique: true, sparse: true });
mediaSchema.index({ publicId: 1 }, { unique: true, sparse: true });

export const MediaModel = model<Media>("Media", mediaSchema);
