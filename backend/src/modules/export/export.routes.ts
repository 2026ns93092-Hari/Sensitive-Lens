import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { Router } from "express";
import type Database from "better-sqlite3";
import { runIdSchema } from "../runs/run.schema.js";
import { exportReleasableRecords } from "./export.service.js";
import { exportResultSchema } from "./export.schema.js";
import { reconcileRunManifests } from "./manifest-reconciler.js";

export function createExportRouter(
  database: Database.Database,
  repositoryRoot: string,
): Router {
  const router = Router();
  router.get("/runs/:runId/export", (request, response, next) => {
    const runId = runIdSchema.parse(request.params.runId);
    void (async () => {
      await reconcileRunManifests(database, runId, repositoryRoot);
      const result = exportResultSchema.parse(
        await exportReleasableRecords(database, runId, repositoryRoot),
      );
      await reconcileRunManifests(database, runId, repositoryRoot);
      response.status(200).set({
        "Content-Type": "application/x-ndjson",
        "X-Export-Status": result.status,
        "X-Export-Manifest-Id": result.manifestId,
        "X-Export-Manifest-Path": result.path,
        "X-Record-Count": String(result.recordCount),
        "X-Content-SHA256": result.sha256,
      });
      createReadStream(resolve(repositoryRoot, result.path))
        .on("error", next)
        .pipe(response);
    })().catch(next);
  });
  return router;
}
