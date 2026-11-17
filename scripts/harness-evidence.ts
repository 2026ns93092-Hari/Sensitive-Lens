import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const vitest = join(projectRoot, "node_modules", "vitest", "vitest.mjs");
const reporter = "scripts/harness-evidence-reporter.ts";
const limit = 64 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const hash = /^[0-9a-f]{64}$/;

const checks = {
  "simulation-lock": {
    selector: "scripts/harness-evidence-demo.test.ts",
    tests: ["simulated specification lock > rejects a draft"],
    diagnostics: ["SIMULATED: draft specification was accepted"],
    simulated: true,
    issues: { "simulated-draft-allowed": "The simulated subject allowed a draft." },
    fixes: {
      "simulated-draft-rejected":
        "The simulated subject was corrected to reject a draft.",
    },
  },
  "s02-lock": {
    selector: "backend/src/modules/specifications/specification-lock.test.ts",
    tests: [
      "specification lock > locks only after all distinct required reviewers approve",
      "specification lock > records rejected review outcomes without locking the specification",
      "specification lock > rejects Part 1A locking when AI is enabled",
    ],
    diagnostics: ["SYNTHETIC: Part 1A locking accepted AI-enabled configuration"],
    simulated: false,
    issues: {
      "ai-enabled-lock-accepted":
        "The check observed that an AI-enabled Part 1A specification was accepted for locking.",
    },
    fixes: {
      "ai-enabled-lock-rejected":
        "The lock was corrected to reject AI-enabled Part 1A specifications.",
    },
  },
} as const;
type CheckId = keyof typeof checks;
type Outcome = "passed" | "failed" | "incomplete";
type Run = {
  kind: "run";
  trailId: string;
  runId: string;
  originalId: string | null;
  checkId: CheckId;
  selector: string;
  tests: string[];
  definitionHash: string;
  startedAt: string;
  completedAt: string;
  outcome: Outcome;
  exitCode: number | null;
  diagnostics: string[];
  simulated: boolean;
};
type Fix = {
  kind: "fix";
  trailId: string;
  recordId: string;
  originalId: string;
  checkId: CheckId;
  createdAt: string;
  issueId: string;
  fixId: string;
  simulated: boolean;
};

function getCheck(id: string) {
  if (!Object.hasOwn(checks, id)) throw new Error("Unsupported check.");
  return checks[id as CheckId];
}

function definitionHash(root: string, id: CheckId): string {
  const check = getCheck(id);
  return createHash("sha256")
    .update(JSON.stringify(check))
    .update(readFileSync(join(root, check.selector)))
    .update(readFileSync(join(root, reporter)))
    .digest("hex");
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function exactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).sort().join("|") === [...keys].sort().join("|");
}
function isId(value: unknown): value is string {
  return typeof value === "string" && uuid.test(value);
}
function isDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}
function sameStrings(value: unknown, expected: readonly string[]): boolean {
  return (
    Array.isArray(value) &&
    value.length === expected.length &&
    value.every((item, index) => item === expected[index])
  );
}

export function evaluateResult(
  id: string,
  stdout: string,
  stderr: string,
  exitCode: number | null,
): {
  outcome: Outcome;
  diagnostics: string[];
} {
  const check = getCheck(id);
  if (stderr || Buffer.byteLength(stdout) > limit)
    throw new Error("Unsafe or unexpected check output.");
  let report: unknown;
  try {
    report = JSON.parse(stdout);
  } catch {
    throw new Error("Unsafe or malformed check output.");
  }
  if (
    !isObject(report) ||
    !exactKeys(report, [
      "reason",
      "moduleCount",
      "moduleStates",
      "unhandledCount",
      "tests",
    ]) ||
    !["passed", "failed", "interrupted"].includes(String(report.reason)) ||
    !Number.isInteger(report.moduleCount) ||
    !Array.isArray(report.moduleStates) ||
    !report.moduleStates.every((state) =>
      ["passed", "failed", "skipped", "pending", "queued"].includes(state),
    ) ||
    !Number.isInteger(report.unhandledCount) ||
    !Array.isArray(report.tests)
  ) {
    throw new Error("Unsafe or malformed check output.");
  }
  const diagnostics: string[] = [];
  const names: string[] = [];
  const states: string[] = [];
  for (const test of report.tests) {
    if (
      !isObject(test) ||
      !exactKeys(test, ["name", "state", "messages"]) ||
      typeof test.name !== "string" ||
      !(check.tests as readonly string[]).includes(test.name) ||
      !["passed", "failed", "skipped", "pending"].includes(String(test.state)) ||
      !Array.isArray(test.messages) ||
      !test.messages.every(
        (message) =>
          typeof message === "string" &&
          (check.diagnostics as readonly string[]).includes(message),
      )
    ) {
      throw new Error("Unsafe or unexpected check output.");
    }
    if (test.state !== "failed" && test.messages.length)
      throw new Error("Unsafe or unexpected check output.");
    if (test.state === "failed" && test.messages.length === 0)
      throw new Error("Unsafe or unexpected check output.");
    names.push(test.name);
    states.push(String(test.state));
    diagnostics.push(...test.messages);
  }
  const complete =
    report.moduleCount === 1 &&
    sameStrings(names, check.tests) &&
    report.unhandledCount === 0 &&
    !states.some((state) => state === "skipped" || state === "pending");
  if (
    complete &&
    report.reason === "passed" &&
    sameStrings(report.moduleStates, ["passed"]) &&
    exitCode === 0 &&
    states.every((state) => state === "passed")
  ) {
    return { outcome: "passed", diagnostics: [] };
  }
  if (
    complete &&
    report.reason === "failed" &&
    sameStrings(report.moduleStates, ["failed"]) &&
    exitCode === 1 &&
    states.some((state) => state === "failed")
  ) {
    return { outcome: "failed", diagnostics };
  }
  return { outcome: "incomplete", diagnostics };
}

async function runCheck(
  root: string,
  id: CheckId,
): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  const check = getCheck(id);
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      process.execPath,
      [
        vitest,
        "run",
        check.selector,
        `--reporter=${join(root, reporter)}`,
        "--no-color",
      ],
      {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      },
    );
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    let size = 0;
    let overflow = false;
    const collect = (target: Buffer[], chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        overflow = true;
        child.kill();
      } else {
        target.push(chunk);
      }
    };
    child.stdout.on("data", (chunk: Buffer) => collect(stdout, chunk));
    child.stderr.on("data", (chunk: Buffer) => collect(stderr, chunk));
    child.on("error", () => {
      reject(new Error("Unable to start the check."));
    });
    child.on("close", (code, signal) => {
      if (overflow) return reject(new Error("Check output exceeded the safety limit."));
      if (signal) return reject(new Error("Check was interrupted."));
      resolvePromise({
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
        exitCode: code,
      });
    });
  });
}

function evidenceDirectory(root: string, trailId: string): string {
  if (!isId(trailId)) throw new Error("Invalid evidence identifier.");
  return join(root, "data", "harness-evidence", trailId);
}
function save(root: string, trailId: string, name: string, record: Run | Fix): void {
  try {
    const directory = evidenceDirectory(root, trailId);
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, name), `${JSON.stringify(record, null, 2)}\n`, {
      flag: "wx",
    });
  } catch {
    throw new Error("Evidence could not be saved.");
  }
}
function validateRecord(value: unknown, trailId: string): Run | Fix {
  if (
    !isObject(value) ||
    value.trailId !== trailId ||
    typeof value.checkId !== "string" ||
    !Object.hasOwn(checks, value.checkId)
  )
    throw new Error("Invalid evidence.");
  const id = value.checkId as CheckId;
  const check = getCheck(id);
  if (value.simulated !== check.simulated) throw new Error("Invalid evidence.");
  if (value.kind === "run") {
    if (
      !exactKeys(value, [
        "kind",
        "trailId",
        "runId",
        "originalId",
        "checkId",
        "selector",
        "tests",
        "definitionHash",
        "startedAt",
        "completedAt",
        "outcome",
        "exitCode",
        "diagnostics",
        "simulated",
      ]) ||
      !isId(value.runId) ||
      !(value.originalId === null || isId(value.originalId)) ||
      value.selector !== check.selector ||
      !sameStrings(value.tests, check.tests) ||
      typeof value.definitionHash !== "string" ||
      !hash.test(value.definitionHash) ||
      !isDate(value.startedAt) ||
      !isDate(value.completedAt) ||
      value.startedAt > value.completedAt ||
      !["passed", "failed", "incomplete"].includes(String(value.outcome)) ||
      !(value.exitCode === null || Number.isInteger(value.exitCode)) ||
      !Array.isArray(value.diagnostics) ||
      !value.diagnostics.every(
        (message) =>
          typeof message === "string" &&
          (check.diagnostics as readonly string[]).includes(message),
      ) ||
      (value.outcome === "failed" &&
        (value.exitCode !== 1 || value.diagnostics.length === 0)) ||
      (value.outcome === "passed" &&
        (value.exitCode !== 0 || value.diagnostics.length !== 0))
    ) {
      throw new Error("Invalid evidence.");
    }
    return value as Run;
  }
  if (value.kind === "fix") {
    if (
      !exactKeys(value, [
        "kind",
        "trailId",
        "recordId",
        "originalId",
        "checkId",
        "createdAt",
        "issueId",
        "fixId",
        "simulated",
      ]) ||
      !isId(value.recordId) ||
      !isId(value.originalId) ||
      !isDate(value.createdAt) ||
      typeof value.issueId !== "string" ||
      !Object.hasOwn(check.issues, value.issueId) ||
      typeof value.fixId !== "string" ||
      !Object.hasOwn(check.fixes, value.fixId)
    )
      throw new Error("Invalid evidence.");
    return value as Fix;
  }
  throw new Error("Invalid evidence.");
}
function load(root: string, trailId: string): { runs: Run[]; fixes: Fix[] } {
  const directory = evidenceDirectory(root, trailId);
  let names: string[];
  try {
    names = readdirSync(directory);
  } catch {
    throw new Error("Evidence trail could not be read.");
  }
  const runs: Run[] = [];
  const fixes: Fix[] = [];
  for (const name of names) {
    if (!/^(run|fix)-[0-9a-f-]+\.json$/.test(name))
      throw new Error("Invalid evidence.");
    let value: unknown;
    try {
      const path = join(directory, name);
      if (statSync(path).size > limit) throw new Error("Oversized record.");
      value = JSON.parse(readFileSync(path, "utf8"));
    } catch {
      throw new Error("Invalid evidence.");
    }
    const record = validateRecord(value, trailId);
    if (
      name !==
      `${record.kind}-${record.kind === "run" ? record.runId : record.recordId}.json`
    )
      throw new Error("Invalid evidence.");
    if (record.kind === "run") runs.push(record);
    else fixes.push(record);
  }
  const originals = runs.filter((run) => run.originalId === null);
  if (
    originals.length !== 1 ||
    runs.some(
      (run) =>
        run.checkId !== originals[0].checkId ||
        (run.originalId !== null &&
          (originals[0].outcome !== "failed" ||
            run.originalId !== originals[0].runId ||
            run.startedAt < originals[0].completedAt)),
    ) ||
    fixes.some(
      (fix) =>
        originals[0].outcome !== "failed" ||
        fix.originalId !== originals[0].runId ||
        fix.checkId !== originals[0].checkId ||
        fix.createdAt < originals[0].completedAt,
    )
  ) {
    throw new Error("Invalid evidence.");
  }
  return { runs, fixes };
}

export async function capture(
  root: string,
  checkId: string,
  trailId?: string,
): Promise<{ trailId: string; run: Run }> {
  const check = getCheck(checkId);
  const id = checkId as CheckId;
  const currentHash = definitionHash(root, id);
  let original: Run | undefined;
  if (trailId) {
    const trail = load(root, trailId);
    original = trail.runs.find((run) => run.originalId === null);
    if (
      !original ||
      original.outcome !== "failed" ||
      original.checkId !== id ||
      original.definitionHash !== currentHash ||
      original.selector !== check.selector ||
      !sameStrings(original.tests, check.tests)
    )
      throw new Error("Check does not match the original failure.");
  }
  const startedAt = new Date().toISOString();
  const child = await runCheck(root, id);
  const completedAt = new Date().toISOString();
  if (definitionHash(root, id) !== currentHash)
    throw new Error("Check changed during execution.");
  const result = evaluateResult(id, child.stdout, child.stderr, child.exitCode);
  const actualTrail = trailId ?? randomUUID();
  const run: Run = {
    kind: "run",
    trailId: actualTrail,
    runId: randomUUID(),
    originalId: original?.runId ?? null,
    checkId: id,
    selector: check.selector,
    tests: [...check.tests],
    definitionHash: currentHash,
    startedAt,
    completedAt,
    outcome: result.outcome,
    exitCode: child.exitCode,
    diagnostics: result.diagnostics,
    simulated: check.simulated,
  };
  save(root, actualTrail, `run-${run.runId}.json`, run);
  return { trailId: actualTrail, run };
}

export function recordFix(
  root: string,
  trailId: string,
  issueId: string,
  fixId: string,
): Fix {
  const { runs } = load(root, trailId);
  const original = runs.find((run) => run.originalId === null);
  if (!original || original.outcome !== "failed")
    throw new Error("A recorded failure is required.");
  const check = getCheck(original.checkId);
  if (!Object.hasOwn(check.issues, issueId) || !Object.hasOwn(check.fixes, fixId))
    throw new Error("Unsupported issue or fix.");
  const record: Fix = {
    kind: "fix",
    trailId,
    recordId: randomUUID(),
    originalId: original.runId,
    checkId: original.checkId,
    createdAt: new Date().toISOString(),
    issueId,
    fixId,
    simulated: check.simulated,
  };
  save(root, trailId, `fix-${record.recordId}.json`, record);
  return record;
}

export function show(root: string, trailId: string): string {
  const { runs, fixes } = load(root, trailId);
  const original = runs.find((run) => run.originalId === null);
  if (!original) throw new Error("Invalid evidence.");
  const check = getCheck(original.checkId);
  const verified =
    original.outcome === "failed" &&
    fixes.some((fix) =>
      runs.some(
        (run) =>
          run.originalId === original.runId &&
          run.outcome === "passed" &&
          run.definitionHash === original.definitionHash &&
          run.startedAt > fix.createdAt,
      ),
    );
  const lines = [
    `${check.simulated ? "SIMULATED" : "Non-simulated"} | ${original.checkId} | trail ${trailId}`,
    original.outcome === "failed"
      ? `Original failure: ${original.runId}`
      : "No original failure.",
    ...runs
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
      .map(
        (run) =>
          `Run ${run.runId}: ${run.outcome} (${run.startedAt} to ${run.completedAt})${run.diagnostics.length ? ` - ${run.diagnostics.join("; ")}` : ""} [data/harness-evidence/${trailId}/run-${run.runId}.json]`,
      ),
    ...fixes.map((fix) => {
      const issues: Readonly<Record<string, string>> = check.issues;
      const fixesById: Readonly<Record<string, string>> = check.fixes;
      return `Issue: ${issues[fix.issueId]} Fix: ${fixesById[fix.fixId]} [data/harness-evidence/${trailId}/fix-${fix.recordId}.json]`;
    }),
    verified
      ? "Verified for this check only; human review is not recorded."
      : "Not verified; human review is not recorded.",
  ];
  return lines.join("\n");
}

async function main(args: string[]): Promise<number> {
  const [action, ...options] = args;
  if (options.length % 2 !== 0) throw new Error("Invalid command.");
  const values: Record<string, string> = {};
  for (let index = 0; index < options.length; index += 2) {
    const key = options[index];
    if (
      !["--check", "--trail", "--issue", "--fix"].includes(key) ||
      Object.hasOwn(values, key)
    )
      throw new Error("Invalid command.");
    values[key] = options[index + 1];
  }
  if (
    action === "capture" &&
    values["--check"] &&
    Object.keys(values).every((key) => ["--check", "--trail"].includes(key))
  ) {
    const result = await capture(projectRoot, values["--check"], values["--trail"]);
    console.log(
      `${result.run.simulated ? "SIMULATED | " : ""}Trail ${result.trailId} | run ${result.run.runId} | ${result.run.outcome}`,
    );
    for (const diagnostic of result.run.diagnostics) console.log(diagnostic);
    return result.run.outcome === "passed" ? 0 : 1;
  }
  if (
    action === "record-fix" &&
    values["--trail"] &&
    values["--issue"] &&
    values["--fix"] &&
    Object.keys(values).length === 3
  ) {
    const fix = recordFix(
      projectRoot,
      values["--trail"],
      values["--issue"],
      values["--fix"],
    );
    console.log(
      `${fix.simulated ? "SIMULATED | " : ""}Fix record ${fix.recordId} saved.`,
    );
    return 0;
  }
  if (action === "show" && values["--trail"] && Object.keys(values).length === 1) {
    console.log(show(projectRoot, values["--trail"]));
    return 0;
  }
  throw new Error("Invalid command.");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error: unknown) => {
      const safeErrors = [
        "Unsupported check.",
        "Invalid command.",
        "Invalid evidence identifier.",
        "Evidence could not be saved.",
        "Evidence trail could not be read.",
        "Invalid evidence.",
        "Unable to start the check.",
        "Check output exceeded the safety limit.",
        "Check was interrupted.",
        "Unsafe or unexpected check output.",
        "Unsafe or malformed check output.",
        "Check does not match the original failure.",
        "Check changed during execution.",
        "A recorded failure is required.",
        "Unsupported issue or fix.",
      ];
      const message =
        error instanceof Error && safeErrors.includes(error.message)
          ? error.message
          : "Evidence workflow failed.";
      console.error(message);
      process.exitCode = 1;
    });
}
