// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SpecificationPage } from "./specification-page";
import type { Specification } from "../../services/specification-api";

afterEach(cleanup);

const draft: Specification = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Synthetic demo",
  part: "1A",
  status: "draft",
  patterns: ["HC-004"],
  demoVolumes: { "HC-004": 10 },
  patternPolicies: {
    "HC-004": {
      patternName: "Date of Birth",
      definition: "Synthetic date of birth.",
      linkageRequirement: "requires_quasi_combo",
      actionPolicy: "Mask (generalize)",
      detectionApproach: "Regex + NER",
    },
  },
  toolAssignments: { "HC-004": ["T01", "T02", "T03", "T04"] },
};

describe("specification page", () => {
  it("creates a draft and displays its policy snapshot and approval checkpoints", async () => {
    const create = vi.fn().mockResolvedValue(draft);
    const lock = vi.fn();
    render(<SpecificationPage api={{ create, lock }} />);

    fireEvent.change(screen.getByLabelText("Specification name"), {
      target: { value: "Synthetic demo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create draft" }));

    expect(await screen.findByText(/is draft\./)).toBeTruthy();
    expect(screen.getByText(/requires_quasi_combo/)).toBeTruthy();
    expect(screen.getByText("Domain / Clinical SME")).toBeTruthy();
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Synthetic demo",
        part: "1A",
        patterns: expect.arrayContaining(["HC-004"]),
      }),
    );
  });

  it("requires three separate approvals and explicit lock confirmation", async () => {
    const locked = { ...draft, status: "locked" as const };
    const create = vi.fn().mockResolvedValue(draft);
    const lock = vi.fn().mockResolvedValue(locked);
    render(<SpecificationPage api={{ create, lock }} />);

    fireEvent.change(screen.getByLabelText("Specification name"), {
      target: { value: "Synthetic demo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create draft" }));
    await screen.findByText(/is draft\./);

    const reviewerInputs = screen.getAllByLabelText("Reviewer ID");
    ["SME reviewer", "Privacy reviewer", "Governance reviewer"].forEach(
      (reviewer, index) =>
        fireEvent.change(reviewerInputs[index], { target: { value: reviewer } }),
    );
    for (const role of [
      "Domain / Clinical SME",
      "Privacy / Regulatory reviewer",
      "Governance Approver",
    ]) {
      fireEvent.click(
        within(screen.getByRole("group", { name: role })).getByLabelText(
          "Approve this specification",
        ),
      );
    }
    fireEvent.click(
      screen.getByLabelText("I confirm the reviewed specification is ready to lock."),
    );
    fireEvent.click(screen.getByRole("button", { name: "Lock specification" }));

    expect(await screen.findByText(/is locked\./)).toBeTruthy();
    expect(lock).toHaveBeenCalledWith(
      draft.id,
      expect.arrayContaining([expect.objectContaining({ decision: "approved" })]),
    );
  });
});
