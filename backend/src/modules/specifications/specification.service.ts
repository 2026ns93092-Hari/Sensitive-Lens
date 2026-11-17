import type Database from "better-sqlite3";
import { HttpError } from "../../middleware/error-handler.js";
import {
  lockSpecificationInputSchema,
  specificationInputSchema,
} from "./specification.schema.js";
import {
  SpecificationRepository,
  type Specification,
} from "./specification.repository.js";

export function createSpecification(
  database: Database.Database,
  input: unknown,
  options: { allowLocalQwen?: boolean } = {},
): Specification {
  const parsedInput = specificationInputSchema.parse(input);
  return new SpecificationRepository(database).createDraft(
    parsedInput,
    options.allowLocalQwen === true,
  );
}

export function lockSpecification(
  database: Database.Database,
  id: string,
  input: unknown,
  aiEnabled = false,
): Specification {
  const approvals = lockSpecificationInputSchema.parse(input).approvals;
  const repository = new SpecificationRepository(database);
  const specification = repository.getById(id);
  if (!specification) {
    throw new HttpError(404, "NOT_FOUND", "The specification was not found.");
  }
  if (specification.part === "1A" && aiEnabled) {
    throw new HttpError(
      409,
      "AI_MUST_BE_DISABLED",
      "Part 1A specifications require AI to be disabled.",
    );
  }
  return repository.lock(id, approvals);
}
