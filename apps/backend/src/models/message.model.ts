import { model, Schema } from "mongoose";

import { portfolioLocales } from "./model.types.js";
import type { PortfolioLocale, TimestampFields } from "./model.types.js";

export const messageStatuses = ["unread", "read", "archived"] as const;
export type MessageStatus = (typeof messageStatuses)[number];

export interface Message extends TimestampFields {
  name: string;
  email: string;
  subject: string;
  message: string;
  language_id: PortfolioLocale;
  status: MessageStatus;
  readAt?: Date;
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
    status: { type: String, enum: messageStatuses, required: true, default: "unread" },
    readAt: { type: Date },
  },
  { timestamps: true },
);

messageSchema.index({ status: 1, createdAt: -1 });

export const MessageModel = model<Message>("Message", messageSchema);
