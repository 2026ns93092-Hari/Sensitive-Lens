import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function scan(source: string) {
  return spawnSync(
    process.execPath,
    [
      resolve("node_modules/eslint/bin/eslint.js"),
      "--config",
      "eslint.sast.config.js",
      "--max-warnings=0",
      "--stdin",
      "--stdin-filename",
      "backend/src/sast-fixture.ts",
    ],
    { encoding: "utf8", input: source },
  );
}

describe("security static-analysis gate", () => {
  it("fails on a representative unsafe dynamic evaluation", () => {
    const result = scan("eval(input);\n");
    expect(result.status).toBe(1);
    expect(result.stdout).toContain("security/detect-eval-with-expression");
  }, 30000);

  it("passes a synthetic safe expression", () => {
    const result = scan("const value = 2;\n");
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  }, 30000);
});
