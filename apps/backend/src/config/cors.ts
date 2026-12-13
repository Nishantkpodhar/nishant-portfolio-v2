import cors from "cors";

import { env } from "./env.js";

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    callback(null, origin === undefined || env.CORS_ORIGINS.includes(origin));
  },
  methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE"],
  allowedHeaders: ["Content-Type", "Idempotency-Key", "X-Analytics-User-Agent"],
  credentials: false,
});
