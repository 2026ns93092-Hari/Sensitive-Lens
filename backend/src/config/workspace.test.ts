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
) as { compilerOptions?: { strict?: boolean; module?: string } };

describe("backend workspace configuration", () => {
  it("declares the required backend dependencies and scripts", () => {
    expect(packageJson.dependencies).toEqual(
      expect.objectContaining({
        express: expect.any(String),
        helmet: expect.any(String),
        cors: expect.any(String),
        dotenv: expect.any(String),
        zod: expect.any(String),
      }),
    );
    expect(packageJson.scripts?.build).toBeDefined();
    expect(packageJson.scripts?.typecheck).toBeDefined();
  });

  it("enables strict NodeNext TypeScript", () => {
    expect(tsconfig.compilerOptions?.strict).toBe(true);
    expect(tsconfig.compilerOptions?.module).toBe("NodeNext");
  });
});
