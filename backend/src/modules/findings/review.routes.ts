import { Router } from "express";
import type Database from "better-sqlite3";
import { validateBody, validateResponse } from "../../middleware/request-validation.js";
import { applyReviewAction } from "./review.service.js";
import { reviewActionResponseSchema, reviewActionSchema } from "./review.schema.js";

const findingIdSchema = reviewActionResponseSchema.shape.findingId;

export function createReviewRouter(
  database: Database.Database,
  repositoryRoot?: string,
): Router {
  const router = Router();
  router.post(
    "/findings/:findingId/disposition",
    validateBody(reviewActionSchema),
    validateResponse(reviewActionResponseSchema),
    (request, response, next) => {
      const findingId = findingIdSchema.parse(request.params.findingId);
      void applyReviewAction(database, findingId, request.body, repositoryRoot)
        .then((result) => response.status(200).json(result))
        .catch(next);
    },
  );
  return router;
}
