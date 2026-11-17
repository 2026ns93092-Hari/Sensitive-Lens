import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import { HttpError } from "../../middleware/error-handler.js";
import { resolveToolAssignments } from "../identification/tool-assignment.service.js";
import type {
  PatternId,
  SpecificationInput,
  SpecificationReview,
} from "./specification.schema.js";

type PatternRow = {
  pattern_id: PatternId;
  pattern_name: string;
  definition: string;
  linkage_requirement: string;
  action_policy: string;
  detection_approach: string;
};

type SpecificationRow = {
  id: string;
  name: string;
  part: "1A" | "1B";
  status: "draft" | "locked";
  created_at: string;
  locked_at: string | null;
  seed: number | null;
  choices_json: string;
};

type PatternPolicySnapshot = {
  patternName: string;
  definition: string;
  linkageRequirement: string;
  actionPolicy: string;
  detectionApproach: string;
};

export type SpecificationChoices = {
  patterns: PatternId[];
  demoVolumes: Record<string, number>;
  seed?: number;
  patternPolicies: Partial<Record<PatternId, PatternPolicySnapshot>>;
  toolAssignments: Record<string, string[]>;
};

export type Specification = {
  id: string;
  name: string;
  part: "1A" | "1B";
  status: "draft" | "locked";
  createdAt: string;
  lockedAt: string | null;
} & SpecificationChoices;

export class SpecificationRepository {
  constructor(private readonly database: Database.Database) {}

  createDraft(input: SpecificationInput, allowLocalQwen = false): Specification {
    const patternRows = this.database
      .prepare(
        `SELECT pattern_id, pattern_name, definition, linkage_requirement,
                action_policy, detection_approach
         FROM pattern_reference`,
      )
      .all() as PatternRow[];
    const patternById = new Map(
      patternRows.map((pattern) => [pattern.pattern_id, pattern]),
    );
    const missingPattern = input.patterns.find(
      (patternId) => !patternById.has(patternId),
    );
    if (missingPattern) {
      throw new HttpError(400, "UNKNOWN_PATTERN", "A selected pattern is not seeded.");
    }

    const toolAssignments: SpecificationChoices["toolAssignments"] =
      resolveToolAssignments(
        input.part,
        input.patterns,
        input.toolAssignments,
        allowLocalQwen,
      );

    const patternPolicies: SpecificationChoices["patternPolicies"] = {};
    for (const patternId of input.patterns) {
      const pattern = patternById.get(patternId);
      if (!pattern) {
        throw new HttpError(
          400,
          "UNKNOWN_PATTERN",
          "A selected pattern is not seeded.",
        );
      }
      patternPolicies[patternId] = {
        patternName: pattern.pattern_name,
        definition: pattern.definition,
        linkageRequirement: pattern.linkage_requirement,
        actionPolicy: pattern.action_policy,
        detectionApproach: pattern.detection_approach,
      };
    }
    const choices: SpecificationChoices = {
      patterns: input.patterns,
      demoVolumes: input.demoVolumes,
      ...(input.seed === undefined ? {} : { seed: input.seed }),
      patternPolicies,
      toolAssignments,
    };
    const id = randomUUID();
    const create = this.database.transaction(() => {
      this.database
        .prepare(
          `INSERT INTO execution_specifications
            (id, name, part, status, seed, choices_json)
           VALUES (?, ?, ?, 'draft', ?, ?)`,
        )
        .run(id, input.name, input.part, input.seed ?? null, JSON.stringify(choices));
      const insertAssignment = this.database.prepare(
        `INSERT INTO tool_assignments
          (specification_id, pattern_id, tool_id, tool_version, part, approved)
         VALUES (?, ?, ?, '1.0.0', ?, 1)`,
      );
      for (const [patternId, tools] of Object.entries(toolAssignments)) {
        for (const tool of tools ?? []) {
          insertAssignment.run(id, patternId, tool, input.part);
        }
      }
    });
    create();
    const specification = this.getById(id);
    if (!specification) {
      throw new Error("Created specification could not be reloaded.");
    }
    return specification;
  }

  getById(id: string): Specification | null {
    const row = this.database
      .prepare(
        `SELECT id, name, part, status, created_at, locked_at, seed, choices_json
         FROM execution_specifications WHERE id = ?`,
      )
      .get(id) as SpecificationRow | undefined;
    if (!row) {
      return null;
    }
    const choices = JSON.parse(row.choices_json) as SpecificationChoices;
    return {
      id: row.id,
      name: row.name,
      part: row.part,
      status: row.status,
      createdAt: row.created_at,
      lockedAt: row.locked_at,
      ...choices,
    };
  }

  lock(id: string, approvals: SpecificationReview[]): Specification {
    const outcome = this.database.transaction(() => {
      const current = this.database
        .prepare(
          "SELECT status, choices_json FROM execution_specifications WHERE id = ?",
        )
        .get(id) as { status: "draft" | "locked"; choices_json: string } | undefined;
      if (!current) {
        throw new HttpError(404, "NOT_FOUND", "The specification was not found.");
      }
      if (current.status !== "draft") {
        throw new HttpError(
          409,
          "SPECIFICATION_LOCKED",
          "The specification is already locked.",
        );
      }

      const insertReview = this.database.prepare(
        `INSERT INTO specification_reviews
          (id, specification_id, role, reviewer_id, decision, note)
         VALUES (?, ?, ?, ?, ?, ?)`,
      );
      for (const approval of approvals) {
        insertReview.run(
          randomUUID(),
          id,
          approval.role,
          approval.reviewerId,
          approval.decision,
          approval.note ?? null,
        );
      }
      if (approvals.some((approval) => approval.decision !== "approved")) {
        return false;
      }

      const choices = JSON.parse(current.choices_json) as SpecificationChoices;
      const assignments = this.database
        .prepare(
          `SELECT pattern_id, tool_id, approved FROM tool_assignments
           WHERE specification_id = ? ORDER BY pattern_id, tool_id`,
        )
        .all(id) as Array<{
        pattern_id: PatternId;
        tool_id: string;
        approved: number;
      }>;
      for (const patternId of choices.patterns) {
        const expected = [...(choices.toolAssignments[patternId] ?? [])].sort();
        const actual = assignments
          .filter((assignment) => assignment.pattern_id === patternId)
          .map((assignment) => assignment.tool_id)
          .sort();
        const unapproved = assignments.some(
          (assignment) =>
            assignment.pattern_id === patternId && assignment.approved !== 1,
        );
        if (
          expected.length === 0 ||
          expected.length !== actual.length ||
          expected.some((tool, index) => tool !== actual[index]) ||
          unapproved
        ) {
          throw new HttpError(
            409,
            "INVALID_TOOL_ASSIGNMENT",
            "The specification has an incomplete or unapproved tool assignment.",
          );
        }
      }

      const result = this.database
        .prepare(
          `UPDATE execution_specifications
           SET status = 'locked', locked_at = CURRENT_TIMESTAMP
           WHERE id = ? AND status = 'draft'`,
        )
        .run(id);
      if (result.changes !== 1) {
        throw new HttpError(
          409,
          "SPECIFICATION_LOCKED",
          "The specification could not be locked in its current state.",
        );
      }
      return true;
    })();

    if (!outcome) {
      throw new HttpError(
        409,
        "REVIEW_NOT_APPROVED",
        "All required reviewers must approve before the specification is locked.",
      );
    }
    const specification = this.getById(id);
    if (!specification) {
      throw new Error("Locked specification could not be reloaded.");
    }
    return specification;
  }
}
