import express from "express";
import helmet from "helmet";
import { Router } from "express";

import { corsMiddleware } from "./config/cors.js";
import { env } from "./config/env.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { notFoundMiddleware } from "./middlewares/not-found.middleware.js";
import healthRouter from "./routes/health.routes.js";
import versionRouter from "./routes/version.routes.js";
import authRouter from "./routes/auth.routes.js";
import adminRouter from "./routes/admin.routes.js";
import publicRouter from "./routes/public.routes.js";
import { requestLogger } from "./utils/logger.js";

const app = express();
const apiRouter = Router();

app.set("trust proxy", env.TRUST_PROXY_HOPS ?? false);

apiRouter.use("/health", healthRouter);
apiRouter.use("/version", versionRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/admin", adminRouter);
apiRouter.use("/public", publicRouter);

app.disable("x-powered-by");
app.use(requestLogger);
app.use((_request, response, next) => {
  response.setHeader("X-Robots-Tag", "noindex, nofollow");
  next();
});
app.use(helmet());
app.use(corsMiddleware);
app.use(express.json({ limit: "1mb" }));
app.use("/api/v1", apiRouter);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
