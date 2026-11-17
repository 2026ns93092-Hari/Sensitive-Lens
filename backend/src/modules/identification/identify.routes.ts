import { Router } from "express";
import type Database from "better-sqlite3";
import {
  identifyResponseSchema,
  identifyTextRequestSchema,
} from "../../contracts/api-schemas.js";
import { validateBody, validateResponse } from "../../middleware/request-validation.js";
import { identifyText } from "./identify.service.js";

export function createIdentificationRouter(
  database: Database.Database,
  aiEnabled = false,
): Router {
  const router = Router();
  router.post(
    "/identify",
    validateBody(identifyTextRequestSchema),
    validateResponse(identifyResponseSchema),
    (request, response) => {
      response.status(200).json(identifyText(database, request.body, aiEnabled));
    },
  );
  return router;
}
