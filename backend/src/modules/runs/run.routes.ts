import { Router } from "express";
import type Database from "better-sqlite3";
import { runInputSchema, runResponseSchema } from "../../contracts/api-schemas.js";
import { HttpError } from "../../middleware/error-handler.js";
import { validateBody, validateResponse } from "../../middleware/request-validation.js";
import { runIdSchema } from "./run.schema.js";
import { RunRepository } from "./run.repository.js";
import { createGenerationRun, type RunOptions } from "./run.service.js";

export function createRunsRouter(
  database: Database.Database,
  aiEnabled = false,
  options: RunOptions = {},
): Router {
  const router = Router();

  router.post(
    "/runs",
    validateBody(runInputSchema),
    validateResponse(runResponseSchema),
    (request, response) => {
      const run = createGenerationRun(
        database,
        request.body.specId,
        aiEnabled,
        options,
      );
      response.status(202).json(run);
    },
  );
  router.get(
    "/runs/:runId",
    validateResponse(runResponseSchema),
    (request, response) => {
      const runId = runIdSchema.parse(request.params.runId);
      const run = new RunRepository(database).getById(runId);
      if (!run) {
        throw new HttpError(404, "NOT_FOUND", "The generation run was not found.");
      }
      response.status(200).json(run);
    },
  );
  return router;
}
