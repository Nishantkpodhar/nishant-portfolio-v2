import { Schema } from "mongoose";
import type {
  HydratedDocument,
  Model,
  QueryFilter,
  Schema as MongooseSchema,
} from "mongoose";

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

export function addPublicationLifecycle<T extends PublicationFields>(schema: MongooseSchema<T>): void {
  schema.pre("validate", function (this: HydratedDocument<T>) {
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
  filter: QueryFilter<T> = {},
) {
  return model.find({ ...filter, status: "published" });
}
