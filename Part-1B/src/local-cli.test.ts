import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openDatabase } from "../../backend/src/db/connection.mjs";
import { runMigrations } from "../../backend/src/db/migrate.mjs";
import { seedPatternReference } from "../../backend/src/db/seed/index.js";
import {
  createSpecification,
  lockSpecification,
} from "../../backend/src/modules/specifications/specification.service.js";
import {
  describeCliError,
  executeLocalCli,
  type LocalCliContext,
} from "./local-cli.js";

const directories: string[] = [];
const approvals = [
  { role: "domain_sme", reviewerId: "test-sme", decision: "approved" },
  { role: "privacy_reviewer", reviewerId: "test-privacy", decision: "approved" },
  { role: "governance_approver", reviewerId: "test-governance", decision: "approved" },
] as const;
const valid = {
  patternId: "HC-025",
  confidence: 0.9,
  reasoning: "The diagnosis is linked to the subject.",
  linkageFound: true,
  status: "positive",
};

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "qwen-cli-"));
  directories.push(directory);
  const datasetPath = join(directory, "dataset.json");
  const approvalPath = join(directory, "approval.json");
  const databasePath = join(directory, "test.db");
  const bytes = readFileSync(new URL("../evals/local-qwen-v1.json", import.meta.url));
  writeFileSync(datasetPath, bytes);
  writeFileSync(
    approvalPath,
    JSON.stringify({
      sha256: createHash("sha256").update(bytes).digest("hex"),
      reviewer: "test-reviewer",
      reviewedAt: "2026-01-01",
    }),
  );
  const database = openDatabase(databasePath);
  runMigrations(database);
  seedPatternReference(database);
  const draft = createSpecification(
    database,
    {
      name: "Synthetic HC-025",
      part: "1B",
      patterns: ["HC-025"],
      demoVolumes: { "HC-025": 0 },
      toolAssignments: { "HC-025": ["T09"] },
    },
    { allowLocalQwen: true },
  );
  const output: string[] = [];
  const fetcher = vi.fn<typeof fetch>(
    async () =>
      new Response(
        JSON.stringify({
          model: "qwen2.5:1.5b",
          response: JSON.stringify(valid),
        }),
      ),
  );
  const context: LocalCliContext = {
    datasetPath,
    approvalPath,
    databasePath,
    evidenceDirectory: join(directory, "evidence"),
    enabled: true,
    fetcher,
    print: (line) => output.push(line),
  };
  return { database, draft, output, context, fetcher };
}

describe("local model CLI", () => {
  it("reports useful error categories without echoing unexpected details", () => {
    expect(describeCliError(new Error("Unknown benchmark case."))).toBe(
      "Unknown benchmark case.",
    );
    expect(describeCliError(new Error("privateidentifier"))).not.toContain(
      "privateidentifier",
    );
  });

  it("lists reviewed case IDs without contacting a model", async () => {
    const { database, context, fetcher, output } = fixture();
    try {
      expect(await executeLocalCli(["list"], context)).toBe(0);
      expect(output).toHaveLength(15);
      expect(output[0]).toContain("QWEN-001");
      expect(fetcher).not.toHaveBeenCalled();
    } finally {
      database.close();
    }
  });

  it("refuses draft, unknown case and disabled execution before any model call", async () => {
    const { database, draft, context, fetcher } = fixture();
    try {
      await expect(
        executeLocalCli(["run", "--spec", draft.id, "--case", "QWEN-001"], context),
      ).rejects.toThrow();
      lockSpecification(database, draft.id, { approvals });
      await expect(
        executeLocalCli(["run", "--spec", draft.id, "--case", "free text"], context),
      ).rejects.toThrow();
      await expect(
        executeLocalCli(["run", "--spec", draft.id, "--case", "QWEN-001"], {
          ...context,
          enabled: false,
        }),
      ).rejects.toThrow();
      expect(fetcher).not.toHaveBeenCalled();
    } finally {
      database.close();
    }
  });

  it("retains and displays actual safe output after the locked route is checked", async () => {
    const { database, draft, context, fetcher, output } = fixture();
    try {
      lockSpecification(database, draft.id, { approvals });
      expect(
        await executeLocalCli(
          ["run", "--spec", draft.id, "--case", "QWEN-001"],
          context,
        ),
      ).toBe(0);
      expect(fetcher).toHaveBeenCalledOnce();
      expect(output.join("\n")).toContain(valid.reasoning);
      expect(output.join("\n")).toContain("Report saved:");
      expect(output.join("\n")).toContain(
        "Report saved: Sensitive Lens Demo\\Part-1B\\evidence\\local-model\\reports\\run-",
      );
      expect(output.join("\n")).not.toContain(context.evidenceDirectory);
    } finally {
      database.close();
    }
  });

  it("does not display unsafe model text and returns a non-passing outcome", async () => {
    const { database, draft, context, output } = fixture();
    try {
      lockSpecification(database, draft.id, { approvals });
      context.fetcher = async () =>
        new Response(
          JSON.stringify({
            model: "qwen2.5:1.5b",
            response: JSON.stringify({ ...valid, reasoning: "privateidentifier" }),
          }),
        );
      expect(
        await executeLocalCli(
          ["run", "--spec", draft.id, "--case", "QWEN-001"],
          context,
        ),
      ).toBe(1);
      expect(output.join("\n")).not.toContain("privateidentifier");
      expect(output.join("\n")).toContain("UNSAFE_OUTPUT");
      const reportName = readdirSync(context.evidenceDirectory)[0];
      expect(
        readFileSync(join(context.evidenceDirectory, reportName), "utf8"),
      ).not.toContain("privateidentifier");
    } finally {
      database.close();
    }
  });

  it("evaluates all frozen cases with injected responses and saves the real denominator", async () => {
    const { database, draft, context, fetcher } = fixture();
    try {
      lockSpecification(database, draft.id, { approvals });
      await executeLocalCli(["eval", "--spec", draft.id], context);
      expect(fetcher).toHaveBeenCalledTimes(15);
      const reportName = readdirSync(context.evidenceDirectory)[0];
      const report = JSON.parse(
        readFileSync(join(context.evidenceDirectory, reportName), "utf8"),
      );
      expect(report).toMatchObject({
        kind: "evaluation",
        complete: true,
        humanVerdict: "PENDING",
        score: { total: 15, required: 14 },
      });
      expect(report.results).toHaveLength(15);
    } finally {
      database.close();
    }
  });

  it("never reports success when evidence cannot be saved", async () => {
    const { database, draft, context, output } = fixture();
    try {
      lockSpecification(database, draft.id, { approvals });
      context.evidenceDirectory = context.datasetPath;
      await expect(
        executeLocalCli(["run", "--spec", draft.id, "--case", "QWEN-001"], context),
      ).rejects.toThrow();
      expect(output.join("\n")).not.toContain("Report saved:");
    } finally {
      database.close();
    }
  });
});
