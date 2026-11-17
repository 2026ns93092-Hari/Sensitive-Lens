import cors from "cors";
import express from "express";
import helmet from "helmet";
import type Database from "better-sqlite3";
import { loadEnvironment } from "./config/environment.js";
import { repositoryRoot } from "./db/paths.mjs";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { safeRequestLogger } from "./middleware/safe-request-logger.js";
import type { Environment } from "./config/environment.js";
import { createSpecificationRouter } from "./modules/specifications/specification.routes.js";
import { createIdentificationRouter } from "./modules/identification/identify.routes.js";
import { createRunsRouter } from "./modules/runs/run.routes.js";
import { createReviewRouter } from "./modules/findings/review.routes.js";
import { createExportRouter } from "./modules/export/export.routes.js";

export function createApp(
  environment: Environment = loadEnvironment(),
  database?: Database.Database,
) {
  const app = express();
  const allowedOrigins = new Set([environment.FRONTEND_ORIGIN]);
  if (environment.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:5173");
    allowedOrigins.add("http://127.0.0.1:5173");
  }

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(safeRequestLogger());
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, origin === undefined || allowedOrigins.has(origin));
      },
      methods: ["GET", "POST"],
      allowedHeaders: ["Content-Type"],
      exposedHeaders: [
        "X-Export-Status",
        "X-Export-Manifest-Id",
        "X-Export-Manifest-Path",
        "X-Record-Count",
        "X-Content-SHA256",
      ],
    }),
  );
  app.use(express.json({ limit: "256kb" }));
  if (database) {
    app.use(
      "/api",
      createSpecificationRouter(
        database,
        environment.AI_ENABLED,
        environment.PART_1B_QWEN_ENABLED,
      ),
    );
    app.use("/api", createIdentificationRouter(database, environment.AI_ENABLED));
    app.use("/api", createRunsRouter(database, environment.AI_ENABLED));
    app.use("/api", createReviewRouter(database));
    app.use("/api", createExportRouter(database, repositoryRoot));
  }
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
