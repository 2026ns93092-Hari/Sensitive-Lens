// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RunMonitorPage } from "./run-monitor-page";
import type { GenerationRun } from "../../services/run-api";

afterEach(cleanup);

const completedRun: GenerationRun = {
  id: "00000000-0000-4000-8000-000000000001",
  specId: "00000000-0000-4000-8000-000000000002",
  status: "completed",
  requestedCount: 65,
  generatedCount: 65,
  stateCounts: {
    generated: 0,
    validated: 0,
    quarantined: 1,
    releasable: 64,
  },
  findings: [],
};

describe("run monitor page", () => {
  it("shows run counts and warns when records need human review", async () => {
    const api = { get: vi.fn().mockResolvedValue(completedRun) };
    render(<RunMonitorPage api={api} />);

    fireEvent.change(screen.getByLabelText("Generation run ID"), {
      target: { value: completedRun.id },
    });
    fireEvent.click(screen.getByRole("button", { name: "Load run" }));

    expect(await screen.findByText("completed")).toBeTruthy();
    expect(screen.getByText("Requested records").nextElementSibling?.textContent).toBe(
      "65",
    );
    expect(screen.getByText("Releasable records").nextElementSibling?.textContent).toBe(
      "64",
    );
    expect(screen.getByRole("alert").textContent).toContain(
      "1 record needs human review",
    );
    expect(api.get).toHaveBeenCalledWith(completedRun.id);
  });

  it("surfaces API errors without replacing them with a success state", async () => {
    const api = {
      get: vi.fn().mockRejectedValue(new Error("Run not found.")),
    };
    render(<RunMonitorPage api={api} />);

    fireEvent.change(screen.getByLabelText("Generation run ID"), {
      target: { value: completedRun.id },
    });
    fireEvent.click(screen.getByRole("button", { name: "Load run" }));

    expect((await screen.findByRole("alert")).textContent).toContain("Run not found.");
  });
});
