import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import {
  reviewDispositionInputSchema,
  type ReviewDisposition,
  type ReviewDispositionInput,
} from "./review.schema.js";

type ReviewDispositionRow = {
  id: string;
  finding_id: string;
  reviewer: string;
  disposition: ReviewDisposition["disposition"];
  created_at: string;
};

export class ReviewRepository {
  constructor(private readonly database: Database.Database) {}

  create(findingId: string, input: ReviewDispositionInput): ReviewDisposition {
    const disposition = reviewDispositionInputSchema.parse(input);
    const id = randomUUID();
    this.database
      .prepare(
        `INSERT INTO review_dispositions (id, finding_id, reviewer, disposition)
         VALUES (?, ?, ?, ?)`,
      )
      .run(id, findingId, disposition.reviewerId, disposition.disposition);
    const created = this.getById(id);
    if (!created) {
      throw new Error("Created review disposition could not be reloaded.");
    }
    return created;
  }

  listByFinding(findingId: string): ReviewDisposition[] {
    const rows = this.database
      .prepare(
        `SELECT id, finding_id, reviewer, disposition, created_at
         FROM review_dispositions WHERE finding_id = ?
         ORDER BY rowid`,
      )
      .all(findingId) as ReviewDispositionRow[];
    return rows.map(mapReviewDisposition);
  }

  allFindingsMarkedCorrected(recordId: string): boolean {
    const unresolved = this.database
      .prepare(
        `SELECT 1 FROM findings AS finding
         WHERE finding.record_id = ?
           AND NOT EXISTS (
             SELECT 1 FROM review_dispositions AS disposition
             WHERE disposition.finding_id = finding.id
               AND disposition.rowid = (
                 SELECT MAX(latest.rowid) FROM review_dispositions AS latest
                 WHERE latest.finding_id = finding.id
               )
               AND disposition.disposition = 'corrected'
           )
         LIMIT 1`,
      )
      .get(recordId);
    return unresolved === undefined;
  }

  private getById(id: string): ReviewDisposition | null {
    const row = this.database
      .prepare(
        `SELECT id, finding_id, reviewer, disposition, created_at
         FROM review_dispositions WHERE id = ?`,
      )
      .get(id) as ReviewDispositionRow | undefined;
    return row ? mapReviewDisposition(row) : null;
  }
}

function mapReviewDisposition(row: ReviewDispositionRow): ReviewDisposition {
  return {
    id: row.id,
    findingId: row.finding_id,
    reviewerId: row.reviewer,
    disposition: row.disposition,
    createdAt: row.created_at,
  };
}
