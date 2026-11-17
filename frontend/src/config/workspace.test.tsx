import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const packageJson = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as {
  dependencies?: Record<string, string>;
  scripts?: Record<string, string>;
};

const tsconfig = JSON.parse(
  readFileSync(new URL("../../tsconfig.json", import.meta.url), "utf8"),
) as { compilerOptions?: { strict?: boolean; jsx?: string } };

describe("frontend workspace configuration", () => {
  it("uses React and provides build and typecheck scripts", () => {
    expect(packageJson.dependencies?.react).toBeDefined();
    expect(packageJson.scripts?.build).toBeDefined();
    expect(packageJson.scripts?.typecheck).toBeDefined();
  });

  it("enables strict TypeScript with the React JSX transform", () => {
    expect(tsconfig.compilerOptions?.strict).toBe(true);
    expect(tsconfig.compilerOptions?.jsx).toBe("react-jsx");
  });
});
