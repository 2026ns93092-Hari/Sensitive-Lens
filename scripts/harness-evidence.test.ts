import { spawn, spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { capture, recordFix, show, evaluateResult } from "./harness-evidence.js";

vi.mock("node:child_process", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:child_process")>();
  return { ...actual, spawn: vi.fn(actual.spawn) };
});

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return { ...actual, writeFileSync: vi.fn(actual.writeFileSync) };
});

const root = resolve(".");
const temporaryDirectories: string[] = [];

function fixture() {
  const directory = mkdtempSync(join(root, ".harness-evidence-test-"));
  temporaryDirectories.push(directory);
  mkdirSync(join(directory, "scripts"));
  for (const name of [
    "harness-evidence-demo.test.ts",
    "harness-evidence-demo-subject.ts",
    "harness-evidence-reporter.ts",
  ]) {
    copyFileSync(join(root, "scripts", name), join(directory, "scripts", name));
  }
  return directory;
}

afterEach(() => {
  vi.mocked(spawn).mockReset();
  vi.mocked(writeFileSync).mockReset();
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("Part 1A harness evidence", () => {
  it("preserves an actual simulated failure, explicit fix and later unchanged passing rerun", async () => {
    const directory = fixture();
    const subject = join(directory, "scripts", "harness-evidence-demo-subject.ts");
    const baseline = readFileSync(subject, "utf8");
    expect(baseline.replace(/\r\n/g, "\n")).toBe(
      "export function acceptsDraft(): boolean {\n  return false;\n}\n",
    );
    try {
      writeFileSync(subject, baseline.replace("return false;", "return true;"));
      const failure = await capture(directory, "simulation-lock");
      const failurePath = join(
        directory,
        "data",
        "harness-evidence",
        failure.trailId,
        `run-${failure.run.runId}.json`,
      );
      const originalEvidence = readFileSync(failurePath, "utf8");
      expect(failure.run.outcome).toBe("failed");
      expect(failure.run.diagnostics).toEqual([
        "SIMULATED: draft specification was accepted",
      ]);
      expect(show(directory, failure.trailId)).toContain("Not verified");

      writeFileSync(subject, baseline);
      const prematurePass = await capture(
        directory,
        "simulation-lock",
        failure.trailId,
      );
      expect(prematurePass.run.outcome).toBe("passed");
      expect(show(directory, failure.trailId)).toContain("Not verified");
      expect(() =>
        recordFix(directory, failure.trailId, "unknown", "simulated-draft-rejected"),
      ).toThrow("Unsupported");
      recordFix(
        directory,
        failure.trailId,
        "simulated-draft-allowed",
        "simulated-draft-rejected",
      );
      expect(show(directory, failure.trailId)).toContain("Not verified");
      vi.mocked(writeFileSync).mockImplementationOnce(() => {
        throw new Error("Synthetic save failure");
      });
      await expect(
        capture(directory, "simulation-lock", failure.trailId),
      ).rejects.toThrow("Evidence could not be saved");
      expect(show(directory, failure.trailId)).toContain("Not verified");
      writeFileSync(subject, baseline.replace("return false;", "return true;"));
      const repeatedFailure = await capture(
        directory,
        "simulation-lock",
        failure.trailId,
      );
      expect(repeatedFailure.run.outcome).toBe("failed");
      expect(show(directory, failure.trailId)).toContain("Not verified");
      writeFileSync(subject, baseline);
      const pass = await capture(directory, "simulation-lock", failure.trailId);
      expect(pass.run.outcome).toBe("passed");
      expect(pass.run.runId).not.toBe(failure.run.runId);
      const summary = show(directory, failure.trailId);
      expect(summary).toContain("SIMULATED");
      expect(summary).toContain("Verified for this check only");
      expect(summary).toContain(failure.run.runId);
      expect(summary).toContain(pass.run.runId);
      expect(summary).toContain(repeatedFailure.run.runId);
      expect(summary).toContain(prematurePass.run.runId);
      expect(summary).not.toContain("human approved");
      expect(readFileSync(failurePath, "utf8")).toBe(originalEvidence);
      expect(
        readdirSync(join(directory, "data", "harness-evidence", failure.trailId)),
      ).toHaveLength(5);
    } finally {
      writeFileSync(subject, baseline);
    }
  }, 30000);

  it("retains a standalone passing run without inventing a failure or fix", async () => {
    const directory = fixture();
    const result = await capture(directory, "simulation-lock");
    expect(result.run.outcome).toBe("passed");
    expect(show(directory, result.trailId)).toContain("No original failure");
    expect(show(directory, result.trailId)).toContain("Not verified");
    expect(() =>
      recordFix(
        directory,
        result.trailId,
        "simulated-draft-allowed",
        "simulated-draft-rejected",
      ),
    ).toThrow();
  }, 30000);

  it("refuses unknown input and malformed or unsafe stored evidence without echoing it", async () => {
    const directory = fixture();
    await expect(capture(directory, "secret-unknown-check")).rejects.toThrow(
      "Unsupported",
    );
    const result = await capture(directory, "simulation-lock");
    const path = join(
      directory,
      "data",
      "harness-evidence",
      result.trailId,
      `run-${result.run.runId}.json`,
    );
    writeFileSync(path, '{"unsafe":"secret-unknown-content"}');
    expect(() => show(directory, result.trailId)).toThrow("Invalid evidence");
    try {
      show(directory, result.trailId);
    } catch (error) {
      expect(String(error)).not.toContain("secret-unknown-content");
    }
    const cli = spawnSync(
      process.execPath,
      [
        join(root, "node_modules", "tsx", "dist", "cli.mjs"),
        join(root, "scripts", "harness-evidence.ts"),
        "capture",
        "--check",
        "secret-unknown-check",
      ],
      { cwd: root, encoding: "utf8" },
    );
    expect(cli.status).not.toBe(0);
    expect(cli.stdout + cli.stderr).toContain("Unsupported check.");
    expect(cli.stdout + cli.stderr).not.toContain("secret-unknown-check");
  }, 30000);

  it("rejects unexpected diagnostics and never considers skipped or conflicting results a pass", () => {
    const passed = {
      reason: "passed",
      moduleCount: 1,
      moduleStates: ["passed"],
      unhandledCount: 0,
      tests: [
        {
          name: "simulated specification lock > rejects a draft",
          state: "passed",
          messages: [],
        },
      ],
    };
    expect(
      evaluateResult("simulation-lock", JSON.stringify(passed), "", 0).outcome,
    ).toBe("passed");
    expect(
      evaluateResult("simulation-lock", JSON.stringify(passed), "", 1).outcome,
    ).toBe("incomplete");
    expect(
      evaluateResult("simulation-lock", JSON.stringify({ ...passed, tests: [] }), "", 0)
        .outcome,
    ).toBe("incomplete");
    expect(
      evaluateResult(
        "simulation-lock",
        JSON.stringify({ ...passed, tests: [passed.tests[0], passed.tests[0]] }),
        "",
        0,
      ).outcome,
    ).toBe("incomplete");
    expect(
      evaluateResult(
        "simulation-lock",
        JSON.stringify({
          ...passed,
          tests: [{ ...passed.tests[0], state: "skipped" }],
        }),
        "",
        0,
      ).outcome,
    ).toBe("incomplete");
    expect(
      evaluateResult(
        "simulation-lock",
        JSON.stringify({ ...passed, reason: "interrupted" }),
        "",
        null,
      ).outcome,
    ).toBe("incomplete");
    expect(() =>
      evaluateResult(
        "simulation-lock",
        JSON.stringify({
          ...passed,
          tests: [
            {
              ...passed.tests[0],
              state: "failed",
              messages: ["secret-unknown-output"],
            },
          ],
        }),
        "",
        1,
      ),
    ).toThrow("Unsafe");
    expect(() =>
      evaluateResult("simulation-lock", "secret-unknown-output", "", 0),
    ).toThrow("Unsafe");
    expect(() =>
      evaluateResult(
        "simulation-lock",
        JSON.stringify(passed),
        "secret-unknown-output",
        0,
      ),
    ).toThrow("Unsafe");
    expect(() => evaluateResult("simulation-lock", "x".repeat(65537), "", 0)).toThrow(
      "Unsafe",
    );
  });

  it("accepts only the reviewed S02 diagnostic for the supported non-simulated scenario", () => {
    const report = {
      reason: "failed",
      moduleCount: 1,
      moduleStates: ["failed"],
      unhandledCount: 0,
      tests: [
        {
          name: "specification lock > locks only after all distinct required reviewers approve",
          state: "passed",
          messages: [],
        },
        {
          name: "specification lock > records rejected review outcomes without locking the specification",
          state: "passed",
          messages: [],
        },
        {
          name: "specification lock > rejects Part 1A locking when AI is enabled",
          state: "failed",
          messages: ["SYNTHETIC: Part 1A locking accepted AI-enabled configuration"],
        },
      ],
    };
    expect(evaluateResult("s02-lock", JSON.stringify(report), "", 1)).toEqual({
      outcome: "failed",
      diagnostics: ["SYNTHETIC: Part 1A locking accepted AI-enabled configuration"],
    });
  });

  it("reports spawn failure and child-output overflow without saving raw output", async () => {
    const directory = fixture();
    const actual =
      await vi.importActual<typeof import("node:child_process")>("node:child_process");
    vi.mocked(spawn).mockImplementationOnce(() =>
      actual.spawn(join(directory, "missing-runner")),
    );
    await expect(capture(directory, "simulation-lock")).rejects.toThrow(
      "Unable to start",
    );
    vi.mocked(spawn).mockImplementationOnce(() =>
      actual.spawn(
        process.execPath,
        ["-e", 'process.stdout.write("x".repeat(100000))'],
        {
          stdio: ["ignore", "pipe", "pipe"],
        },
      ),
    );
    await expect(capture(directory, "simulation-lock")).rejects.toThrow("safety limit");
    expect(() => readdirSync(join(directory, "data", "harness-evidence"))).toThrow();
  }, 30000);

  it("rejects a changed check and explicitly reports a save error", async () => {
    const directory = fixture();
    const subject = join(directory, "scripts", "harness-evidence-demo-subject.ts");
    const baseline = readFileSync(subject, "utf8");
    writeFileSync(subject, baseline.replace("return false;", "return true;"));
    const failure = await capture(directory, "simulation-lock");
    mkdirSync(join(directory, "backend", "src", "modules", "specifications"), {
      recursive: true,
    });
    copyFileSync(
      join(
        root,
        "backend",
        "src",
        "modules",
        "specifications",
        "specification-lock.test.ts",
      ),
      join(
        directory,
        "backend",
        "src",
        "modules",
        "specifications",
        "specification-lock.test.ts",
      ),
    );
    await expect(capture(directory, "s02-lock", failure.trailId)).rejects.toThrow(
      "Check does not match",
    );
    const test = join(directory, "scripts", "harness-evidence-demo.test.ts");
    writeFileSync(test, `${readFileSync(test, "utf8")}\n`);
    await expect(
      capture(directory, "simulation-lock", failure.trailId),
    ).rejects.toThrow("Check does not match");

    const unsaveable = fixture();
    mkdirSync(join(unsaveable, "data"));
    writeFileSync(join(unsaveable, "data", "harness-evidence"), "not a directory");
    await expect(capture(unsaveable, "simulation-lock")).rejects.toThrow(
      "Evidence could not be saved",
    );
  }, 30000);
});
