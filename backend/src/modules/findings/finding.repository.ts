import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import {
  createFindingSchema,
  type CreateFinding,
  type Finding,
} from "./finding.schema.js";

type FindingRow = {
  id: string;
  run_id: string;
  record_id: string;
  check_id: string;
  result_details: string;
  created_at: string;
};

export class FindingRepository {
  constructor(private readonly database: Database.Database) {}

  create(input: CreateFinding): Finding {
    const finding = createFindingSchema.parse(input);
    const id = randomUUID();
    this.database
      .prepare(
        `INSERT INTO findings (id, run_id, record_id, check_id, result_details)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(id, finding.runId, finding.recordId, finding.checkId, finding.resultDetails);
    const created = this.getById(id);
    if (!created) {
      throw new Error("Created finding could not be reloaded.");
    }
    return created;
  }

  listByRun(runId: string): Finding[] {
    const rows = this.database
      .prepare(
        `SELECT id, run_id, record_id, check_id, result_details, created_at
         FROM findings WHERE run_id = ? ORDER BY created_at, id`,
      )
      .all(runId) as FindingRow[];
    return rows.map((row) => ({
      id: row.id,
      runId: row.run_id,
      recordId: row.record_id,
      checkId: createFindingSchema.shape.checkId.parse(row.check_id),
      resultDetails: createFindingSchema.shape.resultDetails.parse(row.result_details),
      createdAt: row.created_at,
    }));
  }

  getById(id: string): Finding | null {
    const row = this.database
      .prepare(
        `SELECT id, run_id, record_id, check_id, result_details, created_at
         FROM findings WHERE id = ?`,
      )
      .get(id) as FindingRow | undefined;
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      runId: row.run_id,
      recordId: row.record_id,
      checkId: createFindingSchema.shape.checkId.parse(row.check_id),
      resultDetails: createFindingSchema.shape.resultDetails.parse(row.result_details),
      createdAt: row.created_at,
    };
  }
}
