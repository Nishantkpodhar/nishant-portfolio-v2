import { createHmac } from "node:crypto";
import mongoose from "mongoose";

import { env } from "../config/env.js";
import { RateLimitCounterModel } from "../models/rate-limit-counter.model.js";

export interface RateLimitResult {
  totalHits: number;
  resetAt: Date;
}

export interface RateLimitStore {
  consume(scope: string, identity: string, windowMs: number): Promise<RateLimitResult>;
}

interface AtomicCounterUpdater {
  increment(key: string, windowMs: number): Promise<RateLimitResult>;
}

const expiredWindow = {
  $or: [
    { $eq: [{ $type: "$resetAt" }, "missing"] },
    { $lte: ["$resetAt", "$$NOW"] },
  ],
};

const mongoCounterUpdater: AtomicCounterUpdater = {
  async increment(key, windowMs) {
    if (mongoose.connection.readyState !== 1) {
      throw new Error("MongoDB rate-limit store is unavailable");
    }

    const update = [
      {
        $set: {
          hits: {
            $cond: [
              expiredWindow,
              1,
              { $add: [{ $ifNull: ["$hits", 0] }, 1] },
            ],
          },
          resetAt: {
            $cond: [
              expiredWindow,
              { $add: ["$$NOW", windowMs] },
              "$resetAt",
            ],
          },
        },
      },
    ];

    const updateCounter = (upsert: boolean) =>
      RateLimitCounterModel.findOneAndUpdate(
        { _id: key },
        update,
        { upsert, returnDocument: "after" },
      )
        .lean()
        .exec();

    let counter;
    try {
      counter = await updateCounter(true);
    } catch (error: unknown) {
      if (
        typeof error !== "object" ||
        error === null ||
        !("code" in error) ||
        error.code !== 11000
      ) {
        throw error;
      }
      counter = await updateCounter(false);
    }

    if (!counter) {
      throw new Error("MongoDB rate-limit counter update returned no record");
    }

    return { totalHits: counter.hits, resetAt: counter.resetAt };
  },
};

export class MongoRateLimitStore implements RateLimitStore {
  constructor(
    private readonly updater: AtomicCounterUpdater = mongoCounterUpdater,
    private readonly keySecret =
      env.AUTH_ACCESS_TOKEN_SECRET ?? "local-development-rate-limit-key",
  ) {}

  consume(scope: string, identity: string, windowMs: number): Promise<RateLimitResult> {
    if (!scope || !identity || !Number.isSafeInteger(windowMs) || windowMs < 1) {
      throw new Error("Invalid rate-limit counter parameters");
    }

    const key = createHmac("sha256", this.keySecret)
      .update(`${scope}\u0000${identity}`)
      .digest("hex");
    return this.updater.increment(key, windowMs);
  }
}

export const mongoRateLimitStore = new MongoRateLimitStore();
