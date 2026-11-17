import { describe, it } from "vitest";
import { acceptsDraft } from "./harness-evidence-demo-subject.js";

describe("simulated specification lock", () => {
  it("rejects a draft", () => {
    if (acceptsDraft()) {
      throw new Error("SIMULATED: draft specification was accepted");
    }
  });
});
