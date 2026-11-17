// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FindingsReviewPage } from "./findings-review-page";
import type { FindingSummary } from "../../services/run-api";
import type { ReviewActionResult } from "../../services/findings-api";

afterEach(cleanup);

const finding: FindingSummary = {
  id: "00000000-0000-4000-8000-000000000001",
  recordId: "synthetic-record-1",
  patternId: "HC-004",
  correctionOptions: ["Synthetic DOB 1980-01-15 linked to synthetic ZIP 00000."],
  checkId: "synthetic-content",
  resultDetails: "Validation failed; human review is required.",
  createdAt: "2026-01-01 00:00:00",
  recordState: "quarantined",
  reviewHistory: [],
};

const dispositionResult: ReviewActionResult = {
  id: "00000000-0000-4000-8000-000000000002",
  findingId: finding.id,
  reviewerId: "Reviewer 1",
  disposition: "accepted",
  createdAt: "2026-01-01 00:01:00",
  recordState: "quarantined",
  revalidationStatus: "not_requested",
  findingsCreated: 0,
};

describe("findings review page", () => {
  it("loads failed checks and records an append-only disposition", async () => {
    const api = {
      listForRun: vi.fn().mockResolvedValue([finding]),
      recordDisposition: vi.fn().mockResolvedValue(dispositionResult),
    };
    render(<FindingsReviewPage api={api} />);

    fireEvent.change(screen.getByLabelText("Generation run ID"), {
      target: { value: "00000000-0000-4000-8000-000000000003" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Load findings" }));
    expect(
      await screen.findByRole("heading", { name: /synthetic-content/ }),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Reviewer ID"), {
      target: { value: "Reviewer 1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record disposition" }));

    expect(await screen.findByText(/Disposition recorded/)).toBeTruthy();
    expect(api.recordDisposition).toHaveBeenCalledWith(finding.id, {
      reviewerId: "Reviewer 1",
      disposition: "accepted",
    });
    expect(screen.getByRole("status").textContent).toContain("quarantined");
  });

  it("reports an empty findings queue", async () => {
    const api = {
      listForRun: vi.fn().mockResolvedValue([]),
      recordDisposition: vi.fn(),
    };
    render(<FindingsReviewPage api={api} />);

    fireEvent.change(screen.getByLabelText("Generation run ID"), {
      target: { value: "00000000-0000-4000-8000-000000000003" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Load findings" }));

    expect(
      await screen.findByText("No failed checks are waiting for review."),
    ).toBeTruthy();
  });
});
