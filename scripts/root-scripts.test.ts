import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type RootManifest = {
  engines?: unknown;
  scripts?: unknown;
  workspaces?: unknown;
};

const manifest = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as RootManifest;
const lockfile = JSON.parse(
  readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"),
) as { packages?: Record<string, RootManifest> };

const scripts =
  typeof manifest.scripts === "object" &&
  manifest.scripts !== null &&
  !Array.isArray(manifest.scripts)
    ? (manifest.scripts as Record<string, unknown>)
    : {};

describe("root workspace configuration", () => {
  it("defines every agreed root command", () => {
    const requiredScripts = [
      "dev",
      "build",
      "start",
      "test",
      "test:watch",
      "lint",
      "typecheck",
      "check",
      "db:migrate",
      "db:seed",
      "db:reset",
      "db:check",
      "contract:check",
      "secrets:scan",
      "docs:check",
    ];

    expect(Object.keys(scripts)).toEqual(expect.arrayContaining(requiredScripts));
    expect(scripts.check).toBe("npm run lint && npm run typecheck && npm test");
  });

  it("declares the two workspaces and supported Node.js floor", () => {
    expect(manifest.workspaces).toEqual(["frontend", "backend"]);
    expect(manifest.engines).toEqual({ node: ">=22" });
    expect(lockfile.packages?.[""]?.workspaces).toEqual(["frontend", "backend"]);
    expect(lockfile.packages?.[""]?.engines).toEqual({ node: ">=22" });
  });
});
