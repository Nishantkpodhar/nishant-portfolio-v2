import { model, Schema } from "mongoose";

import type { TimestampFields } from "./model.types.js";

export interface User extends TimestampFields {
  email: string;
  displayName: string;
  passwordHash: string;
  status: "active" | "disabled";
  bootstrapAdmin: boolean;
  lastLoginAt?: Date;
  passwordChangedAt: Date;
}

export const userSchema = new Schema<User>(
  {
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      unique: true,
    },
    displayName: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    passwordHash: { type: String, required: true, minlength: 1, select: false },
    status: { type: String, enum: ["active", "disabled"], default: "active", required: true },
    bootstrapAdmin: { type: Boolean, default: false, required: true },
    lastLoginAt: { type: Date },
    passwordChangedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

userSchema.index(
  { bootstrapAdmin: 1 },
  { unique: true, partialFilterExpression: { bootstrapAdmin: true } },
);

export const UserModel = model<User>("User", userSchema);
