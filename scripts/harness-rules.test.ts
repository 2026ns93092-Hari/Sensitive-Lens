import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sensorDocument = readFileSync(
  new URL("../harness/feedback-sensor.md", import.meta.url),
  "utf8",
);
const rulesDocument = readFileSync(
  new URL("../harness/harness-rules.md", import.meta.url),
  "utf8",
);
const packageJson = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as { scripts: Record<string, string> };

describe("harness sensor references", () => {
  it("defines stable R01-R20 and S01-S17 identifiers", () => {
    for (let index = 1; index <= 17; index += 1) {
      expect(rulesDocument).toContain(`R${String(index).padStart(2, "0")}`);
    }
    expect(rulesDocument).toContain("R18");
    expect(rulesDocument).toContain("R19");
    expect(rulesDocument).toContain("R20");
    for (let index = 1; index <= 17; index += 1) {
      expect(sensorDocument).toContain(`S${String(index).padStart(2, "0")}`);
    }
  });

  it("documents a command, pass criteria, failure action, rule and requirement per sensor", () => {
    for (let index = 1; index <= 17; index += 1) {
      const id = `S${String(index).padStart(2, "0")}`;
      const sectionStart = sensorDocument.indexOf(`### ${id} —`);
      expect(sectionStart).toBeGreaterThanOrEqual(0);
      const nextSection = sensorDocument.indexOf("\n### S", sectionStart + 1);
      const section = sensorDocument.slice(
        sectionStart,
        nextSection === -1 ? undefined : nextSection,
      );
      expect(section).toContain("**Exact command:**");
      expect(section).toContain("**Pass criteria:**");
      expect(section).toContain("**Action on failure:**");
      expect(section).toMatch(/\bR\d{2}\b/);
      expect(section).toMatch(/\b(?:FR|SC)-\d{3}\b/);
      for (const [, scriptName] of section.matchAll(/npm run ([a-z:]+)/g)) {
        expect(packageJson.scripts).toHaveProperty(scriptName);
      }
    }
  });

  it("maps every stable sensor to a rule and requirement", () => {
    const mapping = sensorDocument.split(
      "## Sensor-to-Rule and Requirement Mapping",
    )[1];
    expect(mapping).toBeDefined();
    for (let index = 1; index <= 17; index += 1) {
      const id = `S${String(index).padStart(2, "0")}`;
      const row = mapping?.split(/\r?\n/).find((line) => line.startsWith(`| ${id} |`));
      expect(row).toMatch(/\bR\d{2}\b/);
      expect(row).toMatch(/\b(?:FR|SC)-\d{3}\b/);
    }
  });

  it("connects R19 to the runnable S16 evidence check", () => {
    expect(rulesDocument).toMatch(/R19[\s\S]*?Verify:\*\* S16/);
    expect(sensorDocument).toContain("`npm test -- scripts/harness-evidence.test.ts`");
    expect(sensorDocument).toContain(
      "Block the change and route the safe failure report to human review",
    );
    expect(packageJson.scripts.test).toContain("vitest run");
  });
});
