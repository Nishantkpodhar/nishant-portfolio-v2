import { z } from "zod";

import { portfolioLocales } from "../models/model.types.js";

const localizedAltText = z.array(z.object({
  language_id: z.enum(portfolioLocales),
  altText: z.string().trim().min(1).max(300),
}).strict())
  .length(portfolioLocales.length)
  .refine(
    (translations) =>
      new Set(translations.map((translation) => translation.language_id)).size ===
      portfolioLocales.length,
    "Alternative text must include exactly one entry for each supported language",
  );

export const mediaUploadSignatureSchema = z.object({
  filename: z.string().trim().min(1).max(255).refine(
    (value) => !Array.from(value).some((character) => {
      const codePoint = character.codePointAt(0);
      return codePoint !== undefined && (codePoint <= 31 || codePoint === 127);
    }),
    "Filename contains unsupported characters",
  ),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
  sizeBytes: z.number().int().positive().max(20 * 1024 * 1024),
}).strict();

export const mediaUploadConfirmationSchema = z.object({
  uploadIntent: z.string().min(100).max(4096),
  altText: localizedAltText,
}).strict();

export const mediaAltTextSchema = localizedAltText;

export const mediaUploadLocales = portfolioLocales;
