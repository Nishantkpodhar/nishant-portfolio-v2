import { z } from "zod";

import { portfolioLocales } from "../models/model.types.js";

const uuid = z.string().uuid();
function hasContactControlCharacters(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 8 || (code >= 11 && code <= 12) || (code >= 14 && code <= 31) || code === 127;
  });
}

function hasControlCharacters(value: string): boolean {
  return [...value].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 31 || code === 127;
  });
}

const safeText = (max: number) =>
  z.string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !hasContactControlCharacters(value));

export const contactSubmissionSchema = z.object({
  name: safeText(100),
  email: z.email().trim().toLowerCase().max(254),
  subject: safeText(150).refine((value) => !/[\r\n]/.test(value)),
  message: z.string()
    .trim()
    .min(10)
    .max(5000)
    .refine((value) => !hasContactControlCharacters(value)),
}).strict();

export const idempotencyKeySchema = uuid;

export const pageViewSubmissionSchema = z.object({
  eventId: uuid,
  visitorId: uuid,
  sessionId: uuid,
  path: z.string().trim().min(1).max(500).startsWith("/").refine((value) =>
    !/[?#]/.test(value) && !hasControlCharacters(value),
  ),
  pageTitle: z.string().trim().max(200).default(""),
  referrer: z.string().trim().max(2048).optional(),
  language_id: z.enum(portfolioLocales),
}).strict();

export const analyticsQuerySchema = z.object({
  range: z.enum(["today", "yesterday", "7d", "30d", "custom"]).default("7d"),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  countryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
  deviceType: z.enum(["desktop", "mobile", "tablet", "unknown"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict().superRefine((query, context) => {
  if (query.range === "custom" && (!query.from || !query.to)) {
    context.addIssue({
      code: "custom",
      path: ["from"],
      message: "Custom ranges require both from and to dates",
    });
  }
  if (query.range !== "custom" && (query.from || query.to)) {
    context.addIssue({
      code: "custom",
      path: ["range"],
      message: "from and to are only accepted for custom ranges",
    });
  }
});

export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;
export type PageViewSubmission = z.infer<typeof pageViewSubmissionSchema>;
