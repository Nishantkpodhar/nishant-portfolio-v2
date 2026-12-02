import type { HydratedDocument } from "mongoose";

import { AboutModel } from "../models/about.model.js";
import { MediaModel } from "../models/media.model.js";
import type { Media } from "../models/media.model.js";
import type { CloudinaryResourceType } from "../models/media.model.js";
import { ProjectModel } from "../models/project.model.js";
import { SettingModel } from "../models/setting.model.js";

export interface MediaRecord extends Media {
  _id: string;
}

export interface NewMediaRecord {
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  assetId: string;
  publicId: string;
  format: string;
  resourceType: CloudinaryResourceType;
  uploadedAt: Date;
  altText: Media["altText"];
}

export interface MediaRepository {
  findById(id: string): Promise<MediaRecord | null>;
  findByAssetId(assetId: string): Promise<MediaRecord | null>;
  findByPublicId(publicId: string): Promise<MediaRecord | null>;
  create(value: NewMediaRecord): Promise<MediaRecord>;
  findContentReferences(url: string, publicId: string): Promise<string[]>;
  deleteById(id: string): Promise<boolean>;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const projectImagePaths = ["translations.image", "pendingChanges.translations.image"];
const aboutImagePaths = [
  "translations.section.items.image",
  "pendingChanges.translations.section.items.image",
];
const settingsImagePaths = [
  "translations.contact.items.image",
  "pendingChanges.translations.contact.items.image",
];

export function createMediaRepository(): MediaRepository {
  return {
    async findById(id) {
      const record = await MediaModel.findById(id).exec();
      return record ? toRecord(record) : null;
    },

    async findByAssetId(assetId) {
      const record = await MediaModel.findOne({ assetId }).exec();
      return record ? toRecord(record) : null;
    },

    async findByPublicId(publicId) {
      const record = await MediaModel.findOne({ publicId }).exec();
      return record ? toRecord(record) : null;
    },

    async create(value) {
      return toRecord(await MediaModel.create(value));
    },

    async findContentReferences(url, publicId) {
      const pattern = new RegExp(escapeRegex(publicId));
      const matches = await Promise.all([
        ProjectModel.exists({
          $or: [
            ...projectImagePaths.map((path) => ({ [path]: pattern })),
            ...projectImagePaths.map((path) => ({ [path]: url })),
          ],
        }),
        AboutModel.exists({
          $or: [
            ...aboutImagePaths.map((path) => ({ [path]: pattern })),
            ...aboutImagePaths.map((path) => ({ [path]: url })),
          ],
        }),
        SettingModel.exists({
          $or: [
            ...settingsImagePaths.map((path) => ({ [path]: pattern })),
            ...settingsImagePaths.map((path) => ({ [path]: url })),
          ],
        }),
      ]);
      return [
        ...(matches[0] ? ["projects"] : []),
        ...(matches[1] ? ["about"] : []),
        ...(matches[2] ? ["settings"] : []),
      ];
    },

    async deleteById(id) {
      const result = await MediaModel.deleteOne({ _id: id }).exec();
      return result.deletedCount === 1;
    },
  };
}

function toRecord(value: HydratedDocument<Media>): MediaRecord {
  const record = value.toObject({ versionKey: false });
  return {
    ...record,
    _id: value._id.toString(),
  };
}
