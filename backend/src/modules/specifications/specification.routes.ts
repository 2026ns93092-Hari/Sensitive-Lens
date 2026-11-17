import { Router } from "express";
import type Database from "better-sqlite3";
import { specificationResponseSchema } from "../../contracts/api-schemas.js";
import { validateBody, validateResponse } from "../../middleware/request-validation.js";
import {
  lockSpecificationInputSchema,
  specificationInputSchema,
  specificationIdSchema,
} from "./specification.schema.js";
import { lockSpecification, createSpecification } from "./specification.service.js";

export function createSpecificationRouter(
  database: Database.Database,
  aiEnabled = false,
  allowLocalQwen = false,
): Router {
  const router = Router();

  router.post(
    "/specifications",
    validateBody(specificationInputSchema),
    validateResponse(specificationResponseSchema),
    (request, response) => {
      const specification = createSpecification(database, request.body, {
        allowLocalQwen: aiEnabled && allowLocalQwen,
      });
      response.status(201).json(specification);
    },
  );
  router.post(
    "/specifications/:specId/lock",
    validateBody(lockSpecificationInputSchema),
    validateResponse(specificationResponseSchema),
    (request, response) => {
      const specificationId = specificationIdSchema.parse(request.params.specId);
      const specification = lockSpecification(
        database,
        specificationId,
        request.body,
        aiEnabled,
      );
      response.status(200).json(specification);
    },
  );
  return router;
}
