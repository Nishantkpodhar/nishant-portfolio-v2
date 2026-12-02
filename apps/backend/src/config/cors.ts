import cors from "cors";

import { env } from "./env.js";

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    callback(null, origin === undefined || env.CORS_ORIGINS.includes(origin));
  },
});
