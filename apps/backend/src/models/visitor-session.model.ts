import { model, Schema } from "mongoose";

import type { TimestampFields } from "./model.types.js";

export const visitorDeviceTypes = ["desktop", "mobile", "tablet", "unknown"] as const;
export type VisitorDeviceType = (typeof visitorDeviceTypes)[number];

export interface VisitorSession extends TimestampFields {
  visitorId: string;
  sessionId: string;
  firstSeenAt: Date;
  lastSeenAt: Date;
  isReturningVisitor: boolean;
  pageViewCount: number;
  lastPath: string;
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
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const visitorSessionSchema = new Schema<VisitorSession>(
  {
    visitorId: { type: String, required: true, match: uuid, maxlength: 36 },
    sessionId: { type: String, required: true, match: uuid, maxlength: 36 },
    firstSeenAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
    isReturningVisitor: { type: Boolean, required: true, default: false },
    pageViewCount: { type: Number, required: true, min: 0, default: 0 },
    lastPath: { type: String, required: true, maxlength: 500 },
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
  },
  { timestamps: true },
);

visitorSessionSchema.index({ sessionId: 1 }, { unique: true });
visitorSessionSchema.index({ visitorId: 1, firstSeenAt: -1 });
visitorSessionSchema.index({ firstSeenAt: -1 });
visitorSessionSchema.index({ lastSeenAt: -1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
visitorSessionSchema.index({ countryCode: 1, firstSeenAt: -1 });
visitorSessionSchema.index({ deviceType: 1, firstSeenAt: -1 });

export const VisitorSessionModel = model<VisitorSession>("VisitorSession", visitorSessionSchema);
