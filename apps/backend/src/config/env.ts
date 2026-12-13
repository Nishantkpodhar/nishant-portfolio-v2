import "dotenv/config";
import { z } from "zod";

const originList = z
  .string()
  .default("http://localhost:3000,http://localhost:3001")
  .transform((value) => value.split(",").map((origin) => origin.trim()).filter(Boolean))
  .pipe(
    z.array(
      z.url().refine((value) => {
        const parsed = new URL(value);
        return (
          parsed.origin === value &&
          (parsed.protocol === "http:" || parsed.protocol === "https:")
        );
      }, "Each CORS origin must not include a path, query, or fragment"),
    ),
  );

const mongoUri = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z
    .string()
    .trim()
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return (
          (parsed.protocol === "mongodb:" || parsed.protocol === "mongodb+srv:") &&
          parsed.hostname.length > 0
        );
      } catch {
        return false;
      }
    }, "MONGODB_URI must be a MongoDB connection string")
    .optional(),
);

const optionalValue = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

const optionalProxyHops = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.coerce.number().int().min(0).max(10).optional(),
);

export const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_NAME: z.string().trim().min(1).default("nishant-portfolio-backend"),
  CORS_ORIGINS: originList,
  TRUST_PROXY_HOPS: optionalProxyHops,
  MONGODB_URI: mongoUri,
  MONGODB_DB_NAME: z.string().trim().min(1).optional(),
  AUTH_ACCESS_TOKEN_SECRET: z.preprocess(
    (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().min(32).optional(),
  ),
  AUTH_ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(300).max(3600).default(900),
  AUTH_REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  AUTH_ACCESS_COOKIE_PATH: z.string().regex(/^\/admin(?:\/|$)/).default("/admin"),
  AUTH_REFRESH_COOKIE_PATH: z.string().regex(/^\/admin\/api\/v1\/auth(?:\/|$)/).default("/admin/api/v1/auth"),
  CLOUDINARY_CLOUD_NAME: optionalValue,
  CLOUDINARY_API_KEY: optionalValue,
  CLOUDINARY_API_SECRET: optionalValue,
  GEOIP_DATABASE_PATH: optionalValue,
  CLOUDINARY_FOLDER: z.string()
    .trim()
    .regex(/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/)
    .default("portfolio-media"),
}).superRefine((value, context) => {
  if (value.NODE_ENV === "production" && !value.AUTH_ACCESS_TOKEN_SECRET) {
    context.addIssue({
      code: "custom",
      path: ["AUTH_ACCESS_TOKEN_SECRET"],
      message: "is required in production",
    });
  }
  if (
    value.NODE_ENV === "production" &&
    value.CORS_ORIGINS.some((origin) => new URL(origin).protocol !== "https:")
  ) {
    context.addIssue({
      code: "custom",
      path: ["CORS_ORIGINS"],
      message: "must contain only HTTPS origins in production",
    });
  }
  if (value.NODE_ENV === "production" && !value.MONGODB_URI) {
    context.addIssue({
      code: "custom",
      path: ["MONGODB_URI"],
      message: "is required in production for authentication sessions",
    });
  }
  if (
    value.NODE_ENV === "production" &&
    (value.TRUST_PROXY_HOPS === undefined || value.TRUST_PROXY_HOPS === 0)
  ) {
    context.addIssue({
      code: "custom",
      path: ["TRUST_PROXY_HOPS"],
      message: "must be explicitly set to the trusted Render proxy hop count in production",
    });
  }
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  const invalidVariables = result.error.issues
    .map((issue) => String(issue.path[0] ?? "environment"))
    .filter((name, index, names) => names.indexOf(name) === index);
  throw new Error(`Invalid environment configuration: ${invalidVariables.join(", ")}`);
}

export const env = result.data;
