import { describe, expect, it } from "vitest";
import { findCredentialFindings } from "./secrets-scan.mjs";

describe("credential scanner", () => {
  it("detects private keys and credential assignments", () => {
    expect(findCredentialFindings(`API_TOKEN=${"A".repeat(32)}`)).toHaveLength(1);
    expect(findCredentialFindings("-----BEGIN " + "PRIVATE KEY-----")).toHaveLength(1);
  });

  it("allows explicit placeholders and ordinary documentation", () => {
    expect(
      findCredentialFindings(
        "API_TOKEN=replace-with-placeholder\nNo secrets are included.",
      ),
    ).toEqual([]);
  });
});
