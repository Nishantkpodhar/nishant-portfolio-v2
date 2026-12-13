import { model, Schema } from "mongoose";

export interface RateLimitCounter {
  _id: string;
  hits: number;
  resetAt: Date;
}

export const rateLimitCounterSchema = new Schema<RateLimitCounter>(
  {
    _id: { type: String, required: true },
    hits: { type: Number, required: true, min: 1 },
    resetAt: { type: Date, required: true },
  },
  { collection: "rate_limit_counters", versionKey: false },
);

rateLimitCounterSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimitCounterModel = model<RateLimitCounter>(
  "RateLimitCounter",
  rateLimitCounterSchema,
);
