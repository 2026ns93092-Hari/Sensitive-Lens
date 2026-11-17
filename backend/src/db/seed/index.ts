import type Database from "better-sqlite3";
import { patterns } from "./patterns.js";

export function seedPatternReference(database: Database.Database): number {
  const insertPattern = database.prepare(`
    INSERT INTO pattern_reference (
      pattern_id, pattern_name, definition, linkage_requirement, action_policy,
      detection_approach, positive_example, negative_example, available_parts_json,
      generation_constraints_json, reference_version
    ) VALUES (
      @patternId, @patternName, @definition, @linkageRequirement, @actionPolicy,
      @detectionApproach, @positiveExample, @negativeExample, @availableParts,
      @generationConstraints, 'pattern-library-v1'
    )
    ON CONFLICT(pattern_id) DO UPDATE SET
      pattern_name = excluded.pattern_name,
      definition = excluded.definition,
      linkage_requirement = excluded.linkage_requirement,
      action_policy = excluded.action_policy,
      detection_approach = excluded.detection_approach,
      positive_example = excluded.positive_example,
      negative_example = excluded.negative_example,
      available_parts_json = excluded.available_parts_json,
      generation_constraints_json = excluded.generation_constraints_json,
      reference_version = excluded.reference_version
  `);
  const insert = database.transaction(() => {
    for (const pattern of patterns) {
      insertPattern.run({
        ...pattern,
        availableParts: JSON.stringify(pattern.availableParts),
        generationConstraints: JSON.stringify(pattern.generationConstraints),
      });
    }
  });
  insert();
  return patterns.length;
}
