import { model, Schema } from "mongoose";

import { visitorDeviceTypes } from "./visitor-session.model.js";
import type { VisitorDeviceType } from "./visitor-session.model.js";
import type { PortfolioLocale, TimestampFields } from "./model.types.js";
import { portfolioLocales } from "./model.types.js";

export interface PageView extends TimestampFields {
  eventId: string;
  visitorId: string;
  sessionId: string;
  path: string;
  pageTitle: string;
  referrer: string | null;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
  locationSource: string | null;
  browser: string;
  operatingSystem: string;
  deviceType: VisitorDeviceType;
  language_id: PortfolioLocale;
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const pageViewSchema = new Schema<PageView>(
  {
    eventId: { type: String, required: true, match: uuid, maxlength: 36 },
    visitorId: { type: String, required: true, match: uuid, maxlength: 36 },
    sessionId: { type: String, required: true, match: uuid, maxlength: 36 },
    path: { type: String, required: true, maxlength: 500 },
    pageTitle: { type: String, required: true, trim: true, maxlength: 200 },
    referrer: { type: String, maxlength: 255, default: null },
    country: { type: String, maxlength: 100, default: null },
    countryCode: { type: String, uppercase: true, minlength: 2, maxlength: 2, default: null },
    region: { type: String, maxlength: 100, default: null },
    city: { type: String, maxlength: 100, default: null },
    timezone: { type: String, maxlength: 100, default: null },
    locationSource: { type: String, maxlength: 50, default: null },
    browser: { type: String, required: true, maxlength: 40 },
    operatingSystem: { type: String, required: true, maxlength: 40 },
    deviceType: { type: String, enum: visitorDeviceTypes, required: true },
    language_id: { type: String, enum: portfolioLocales, required: true },
  },
  { timestamps: true },
);

pageViewSchema.index({ eventId: 1 }, { unique: true });
pageViewSchema.index({ sessionId: 1, createdAt: -1 });
pageViewSchema.index({ createdAt: -1 });
pageViewSchema.index({ path: 1, createdAt: -1 });
pageViewSchema.index({ countryCode: 1, createdAt: -1 });
pageViewSchema.index({ deviceType: 1, createdAt: -1 });

export const PageViewModel = model<PageView>("PageView", pageViewSchema);
