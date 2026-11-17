import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { templateCatalogue } from "../generation/template-catalogue.js";
import { storedGeneratedRecordSchema } from "../generation/validation/record-validator.js";
import { createGenerationRun } from "../runs/run.service.js";
import {
  createSpecification,
  lockSpecification,
} from "../specifications/specification.service.js";
import { FindingRepository } from "./finding.repository.js";
import { recordDisposition, revalidateCorrectedRecord } from "./review.service.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

const approvals = [
  { role: "domain_sme", reviewerId: "SME reviewer", decision: "approved" },
  { role: "privacy_reviewer", reviewerId: "Privacy reviewer", decision: "approved" },
  {
    role: "governance_approver",
    reviewerId: "Governance reviewer",
    decision: "approved",
  },
] as const;

function approvedCorrection(): string {
  const template = templateCatalogue["HC-004"][0];
  if (!template) {
    throw new Error("The HC-004 correction template is missing.");
  }
  return template.payload;
}

async function createQuarantinedRecord() {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-review-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  const specification = createSpecification(database, {
    name: "Synthetic review test",
    part: "1A",
    patterns: [
      "HC-004",
      "HC-009",
      "HC-015",
      "HC-025",
      "HC-046",
      "HC-049",
      "HC-058",
      "HC-059",
    ],
    demoVolumes: {
      "HC-004": 10,
      "HC-009": 10,
      "HC-015": 5,
      "HC-025": 10,
      "HC-046": 5,
      "HC-049": 10,
      "HC-058": 10,
      "HC-059": 5,
    },
    seed: 42,
  });
  lockSpecification(database, specification.id, { approvals });

  let completion: Promise<void> = Promise.resolve();
  const run = createGenerationRun(database, specification.id, false, {
    repositoryRoot: directory,
    schedule: (work) => {
      completion = work();
    },
  });
  await completion;

  const recordId = database
    .prepare(
      "SELECT record_id FROM synthetic_records WHERE run_id = ? ORDER BY jsonl_line LIMIT 1",
    )
    .get(run.id) as { record_id: string };
  const finding = new FindingRepository(database).create({
    runId: run.id,
    recordId: recordId.record_id,
    checkId: "synthetic-content",
    resultDetails: "Validation failed; human review is required.",
  });
  const outputPath = join(directory, "data", "runs", `${run.id}.jsonl`);
  const records = readFileSync(outputPath, "utf8")
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => storedGeneratedRecordSchema.parse(JSON.parse(line)));
  const firstRecord = records[0];
  if (!firstRecord) {
    throw new Error("Generation run did not produce any records.");
  }
  records[0] = {
    ...firstRecord,
    lifecycleState: "quarantined",
    validationSummary: {
      checks: [{ checkId: "synthetic-content", passed: false }],
    },
  };
  const content = `${records.map((record) => JSON.stringify(record)).join("\n")}\n`;
  writeFileSync(outputPath, content);
  database
    .prepare(
      `UPDATE synthetic_records
       SET lifecycle_state = 'quarantined',
           validation_summary_json = ?
       WHERE record_id = ?`,
    )
    .run(
      JSON.stringify({ checks: [{ checkId: "synthetic-content", passed: false }] }),
      recordId.record_id,
    );
  database.prepare("UPDATE generation_runs SET state_counts_json = ? WHERE id = ?").run(
    JSON.stringify({
      generated: 0,
      validated: 0,
      quarantined: 1,
      releasable: 64,
    }),
    run.id,
  );
  database
    .prepare("UPDATE export_manifests SET sha256 = ? WHERE run_id = ?")
    .run(createHash("sha256").update(content).digest("hex"), run.id);
  return { database, directory, finding, outputPath, recordId: recordId.record_id };
}

describe("review disposition service", () => {
  it("appends dispositions without releasing a quarantined record", async () => {
    const { database, finding, recordId } = await createQuarantinedRecord();
    try {
      recordDisposition(database, finding.id, {
        reviewerId: "Reviewer 1",
        disposition: "accepted",
      });
      recordDisposition(database, finding.id, {
        reviewerId: "Reviewer 2",
        disposition: "rejected",
      });
      recordDisposition(database, finding.id, {
        reviewerId: "Reviewer 3",
        disposition: "corrected",
      });

      expect(
        database
          .prepare("SELECT lifecycle_state FROM synthetic_records WHERE record_id = ?")
          .get(recordId),
      ).toEqual({ lifecycle_state: "quarantined" });
      expect(
        database
          .prepare(
            "SELECT COUNT(*) AS count FROM review_dispositions WHERE finding_id = ?",
          )
          .get(finding.id),
      ).toEqual({ count: 3 });
      expect(() =>
        database
          .prepare(
            "UPDATE review_dispositions SET reviewer = 'changed' WHERE finding_id = ?",
          )
          .run(finding.id),
      ).toThrow(/append-only/);
      expect(() =>
        database
          .prepare("DELETE FROM review_dispositions WHERE finding_id = ?")
          .run(finding.id),
      ).toThrow(/append-only/);
    } finally {
      database.close();
    }
  });

  it("requires a corrected disposition before revalidation", async () => {
    const { database, finding, directory, recordId } = await createQuarantinedRecord();
    try {
      await expect(
        revalidateCorrectedRecord(
          database,
          finding.id,
          approvedCorrection(),
          directory,
        ),
      ).rejects.toMatchObject({ code: "CORRECTION_NOT_RECORDED" });
      expect(
        database
          .prepare("SELECT lifecycle_state FROM synthetic_records WHERE record_id = ?")
          .get(recordId),
      ).toEqual({ lifecycle_state: "quarantined" });
    } finally {
      database.close();
    }
  });

  it("requires the latest disposition for every record finding to be corrected", async () => {
    const { database, finding, directory, recordId } = await createQuarantinedRecord();
    try {
      const additionalFinding = new FindingRepository(database).create({
        runId: finding.runId,
        recordId,
        checkId: "hc059-text-only",
        resultDetails: "Validation failed; human review is required.",
      });
      recordDisposition(database, finding.id, {
        reviewerId: "Reviewer 1",
        disposition: "corrected",
      });
      await expect(
        revalidateCorrectedRecord(
          database,
          finding.id,
          approvedCorrection(),
          directory,
        ),
      ).rejects.toMatchObject({ code: "CORRECTION_NOT_RECORDED" });

      recordDisposition(database, additionalFinding.id, {
        reviewerId: "Reviewer 2",
        disposition: "corrected",
      });
      const result = await revalidateCorrectedRecord(
        database,
        finding.id,
        approvedCorrection(),
        directory,
      );
      expect(result).toEqual({ state: "releasable", findingCount: 0 });
    } finally {
      database.close();
    }
  });

  it("rejects unapproved correction content without changing the quarantined record", async () => {
    const { database, finding, directory, recordId } = await createQuarantinedRecord();
    try {
      recordDisposition(database, finding.id, {
        reviewerId: "Reviewer 1",
        disposition: "corrected",
      });
      await expect(
        revalidateCorrectedRecord(
          database,
          finding.id,
          "Unmarked content without the required label.",
          directory,
        ),
      ).rejects.toMatchObject({ code: "UNAPPROVED_CORRECTION" });
      expect(
        database
          .prepare("SELECT lifecycle_state FROM synthetic_records WHERE record_id = ?")
          .get(recordId),
      ).toEqual({ lifecycle_state: "quarantined" });
      expect(
        database
          .prepare("SELECT COUNT(*) AS count FROM findings WHERE record_id = ?")
          .get(recordId),
      ).toEqual({ count: 1 });
    } finally {
      database.close();
    }
  });

  it("releases a corrected record only after successful revalidation", async () => {
    const { database, finding, directory, outputPath, recordId } =
      await createQuarantinedRecord();
    try {
      recordDisposition(database, finding.id, {
        reviewerId: "Reviewer 1",
        disposition: "corrected",
      });
      const result = await revalidateCorrectedRecord(
        database,
        finding.id,
        approvedCorrection(),
        directory,
      );

      expect(result).toEqual({ state: "releasable", findingCount: 0 });
      expect(
        database
          .prepare("SELECT lifecycle_state FROM synthetic_records WHERE record_id = ?")
          .get(recordId),
      ).toEqual({ lifecycle_state: "releasable" });
      const writtenRecord = storedGeneratedRecordSchema.parse(
        JSON.parse(readFileSync(outputPath, "utf8").split(/\r?\n/)[0] ?? ""),
      );
      expect(writtenRecord).toMatchObject({
        recordId,
        lifecycleState: "releasable",
        payload: approvedCorrection(),
      });
      const manifest = database
        .prepare("SELECT sha256 FROM export_manifests WHERE run_id = ?")
        .get(finding.runId) as { sha256: string };
      expect(createHash("sha256").update(readFileSync(outputPath)).digest("hex")).toBe(
        manifest.sha256,
      );
    } finally {
      database.close();
    }
  });
});
