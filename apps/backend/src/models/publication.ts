import { Schema } from "mongoose";
import type { FilterQuery, Model, Schema as MongooseSchema } from "mongoose";

import { contentStatuses } from "./model.types.js";
import type { PublicationFields } from "./model.types.js";

export const publicationFields = {
  status: {
    type: String,
    enum: [...contentStatuses],
    default: "draft" as const,
    required: true as const,
  },
  publishedAt: { type: Date },
  archivedAt: { type: Date },
  publishedBy: { type: Schema.Types.ObjectId, ref: "User" },
  pendingChanges: { type: Schema.Types.Mixed, default: undefined },
};

export function addPublicationLifecycle<T extends PublicationFields, M extends Model<T>>(
  schema: MongooseSchema<T, M>,
): void {
  schema.pre("validate", function () {
    if (this.status === "published" && !this.publishedAt) {
      this.publishedAt = new Date();
    }
    if (this.status === "archived" && !this.archivedAt) {
      this.archivedAt = new Date();
    }
  });
}

export function findPublished<T extends PublicationFields>(
  model: Model<T>,
  filter: FilterQuery<T> = {},
) {
  return model.find({ ...filter, status: "published" });
}
