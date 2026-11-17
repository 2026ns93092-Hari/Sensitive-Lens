import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import {
  createSpecification,
  lockSpecification,
} from "../specifications/specification.service.js";
import { identifyText } from "./identify.service.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("unsupported Part 1A patterns", () => {
  it("returns unsupported for each Part 1B pattern without an accuracy result", () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-unsupported-"));
    temporaryDirectories.push(directory);
    const database = openDatabase(join(directory, "test.db"));
    try {
      runMigrations(database);
      seedPatternReference(database);
      const specification = createSpecification(database, {
        name: "Synthetic unsupported-route test",
        part: "1A",
        patterns: ["HC-015", "HC-025", "HC-046", "HC-049", "HC-058", "HC-059"],
        demoVolumes: {
          "HC-015": 5,
          "HC-025": 10,
          "HC-046": 5,
          "HC-049": 10,
          "HC-058": 10,
          "HC-059": 5,
        },
      });
      lockSpecification(database, specification.id, {
        approvals: [
          {
            role: "domain_sme",
            reviewerId: "SME reviewer",
            decision: "approved",
          },
          {
            role: "privacy_reviewer",
            reviewerId: "Privacy reviewer",
            decision: "approved",
          },
          {
            role: "governance_approver",
            reviewerId: "Governance reviewer",
            decision: "approved",
          },
        ],
      });

      const result = identifyText(database, {
        specId: specification.id,
        texts: [{ id: "synthetic-unsupported", text: "Synthetic content." }],
      });

      expect(result.results).toHaveLength(6);
      expect(result.results.every((entry) => entry.status === "unsupported")).toBe(
        true,
      );
      expect(result.results.every((entry) => entry.route === undefined)).toBe(true);
    } finally {
      database.close();
    }
  });
});
