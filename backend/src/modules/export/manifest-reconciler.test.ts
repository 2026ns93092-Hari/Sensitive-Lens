import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { createSpecification } from "../specifications/specification.service.js";
import {
  reconcileAllFinalizedManifests,
  reconcileRunManifests,
} from "./manifest-reconciler.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createManifestSetup() {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-reconcile-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  const specification = createSpecification(database, {
    name: "Synthetic reconciliation test",
    part: "1A",
    patterns: ["HC-004"],
    demoVolumes: { "HC-004": 10 },
    seed: 1,
  });
  const runId = randomUUID();
  const manifestId = randomUUID();
  const content = '{"recordId":"synthetic-record"}\n';
  const path = `data/runs/${runId}.jsonl`;
  mkdirSync(join(directory, "data", "runs"), { recursive: true });
  writeFileSync(join(directory, path), content);
  database
    .prepare(
      `INSERT INTO generation_runs (
        id, specification_id, status, requested_count, generated_count,
        requested_volumes_json, state_counts_json
      ) VALUES (?, ?, 'completed', 1, 1, ?, ?)`,
    )
    .run(
      runId,
      specification.id,
      JSON.stringify({ "HC-004": 1 }),
      JSON.stringify({ generated: 0, validated: 0, quarantined: 0, releasable: 1 }),
    );
  database
    .prepare(
      `INSERT INTO export_manifests
       (id, run_id, record_count, sha256, jsonl_path, status, manifest_type)
       VALUES (?, ?, 1, ?, ?, 'finalized', 'generation')`,
    )
    .run(manifestId, runId, createHash("sha256").update(content).digest("hex"), path);
  return { database, directory, runId, manifestId, outputPath: join(directory, path) };
}

describe("manifest reconciliation", () => {
  it("reconciles streamed output count and hash", async () => {
    const { database, directory, runId } = createManifestSetup();
    try {
      await expect(reconcileRunManifests(database, runId, directory)).resolves.toBe(1);
    } finally {
      database.close();
    }
  });

  it("marks mismatched manifests failed and reports them during restart recovery", async () => {
    const { database, directory, runId, manifestId, outputPath } =
      createManifestSetup();
    try {
      writeFileSync(outputPath, '{"recordId":"changed"}\n');
      await expect(
        reconcileRunManifests(database, runId, directory),
      ).rejects.toMatchObject({ code: "MANIFEST_RECONCILIATION_FAILED" });
      expect(
        database
          .prepare("SELECT status FROM export_manifests WHERE id = ?")
          .get(manifestId),
      ).toEqual({ status: "reconciliation_failed" });
      await expect(
        reconcileAllFinalizedManifests(database, directory),
      ).resolves.toEqual([
        {
          runId,
          manifestId,
          errorCode: "MANIFEST_RECONCILIATION_FAILED",
        },
      ]);
    } finally {
      database.close();
    }
  });

  it.each(["missing output", "invalid path"])(
    "reports a %s as a failed restart reconciliation",
    async (failure) => {
      const { database, directory, runId, manifestId, outputPath } =
        createManifestSetup();
      try {
        if (failure === "missing output") {
          rmSync(outputPath);
        } else {
          database
            .prepare("UPDATE export_manifests SET jsonl_path = ? WHERE id = ?")
            .run("data/../outside.jsonl", manifestId);
        }

        await expect(
          reconcileAllFinalizedManifests(database, directory),
        ).resolves.toEqual([
          {
            runId,
            manifestId,
            errorCode: "MANIFEST_RECONCILIATION_FAILED",
          },
        ]);
        expect(
          database
            .prepare("SELECT status FROM export_manifests WHERE id = ?")
            .get(manifestId),
        ).toEqual({ status: "reconciliation_failed" });
      } finally {
        database.close();
      }
    },
  );
});
