import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { writeExportJsonl } from "./jsonl-writer.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("export JSONL writer", () => {
  it("streams records and returns their exact count and digest", async () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-export-"));
    temporaryDirectories.push(directory);
    const path = join(directory, "records.jsonl");
    async function* records() {
      yield { recordId: "synthetic-1" };
      yield { recordId: "synthetic-2" };
    }

    const result = await writeExportJsonl(records(), path);
    const content = readFileSync(path);

    expect(result.recordCount).toBe(2);
    expect(result.sha256).toBe(createHash("sha256").update(content).digest("hex"));
    expect(content.toString("utf8").trimEnd().split(/\r?\n/)).toHaveLength(2);
  });

  it("writes an explicit empty JSONL file with the empty-content digest", async () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-export-"));
    temporaryDirectories.push(directory);
    const path = join(directory, "empty.jsonl");

    const result = await writeExportJsonl([], path);

    expect(result).toEqual({
      recordCount: 0,
      sha256: createHash("sha256").update("").digest("hex"),
    });
    expect(readFileSync(path)).toHaveLength(0);
  });
});
