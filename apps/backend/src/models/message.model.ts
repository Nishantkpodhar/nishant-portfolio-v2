import { model, Schema } from "mongoose";

import { portfolioLocales } from "./model.types.js";
import type { PortfolioLocale, TimestampFields } from "./model.types.js";

export const messageStatuses = ["new", "unread", "read", "replied", "archived"] as const;
export type MessageStatus = (typeof messageStatuses)[number];

export interface Message extends TimestampFields {
  name: string;
  email: string;
  subject: string;
  message: string;
  language_id: PortfolioLocale;
  status: MessageStatus;
  idempotencyKey?: string;
  country?: string | null;
  countryCode?: string | null;
  region?: string | null;
  city?: string | null;
  timezone?: string | null;
  locationSource?: string | null;
  readAt?: Date;
  repliedAt?: Date;
  archivedAt?: Date;
}

export const messageSchema = new Schema<Message>(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 150,
      match: /^[^\r\n]+$/,
    },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    language_id: { type: String, enum: portfolioLocales, required: true, default: "en" },
    status: { type: String, enum: messageStatuses, required: true, default: "new" },
    idempotencyKey: {
      type: String,
      match: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      select: false,
    },
    country: { type: String, maxlength: 100, default: null },
    countryCode: { type: String, uppercase: true, minlength: 2, maxlength: 2, default: null },
    region: { type: String, maxlength: 100, default: null },
    city: { type: String, maxlength: 100, default: null },
    timezone: { type: String, maxlength: 100, default: null },
    locationSource: { type: String, maxlength: 50, default: null },
    readAt: { type: Date },
    repliedAt: { type: Date },
    archivedAt: { type: Date },
  },
  { timestamps: true },
);

messageSchema.index({ status: 1, createdAt: -1 });
messageSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const MessageModel = model<Message>("Message", messageSchema);
