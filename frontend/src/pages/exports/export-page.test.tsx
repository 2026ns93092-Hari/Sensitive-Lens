// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportPage } from "./export-page";
import type { ExportResult } from "../../services/export-api";

afterEach(cleanup);

const exportedResult: ExportResult = {
  status: "exported",
  manifestId: "00000000-0000-4000-8000-000000000001",
  runId: "00000000-0000-4000-8000-000000000002",
  recordCount: 2,
  sha256: "a".repeat(64),
  path: "data/exports/run.jsonl",
  content: '{"recordId":"synthetic-record"}\n',
};

describe("export page", () => {
  it("shows a verified manifest and offers the JSONL download", async () => {
    const api = { export: vi.fn().mockResolvedValue(exportedResult) };
    const download = vi.fn();
    render(<ExportPage api={api} download={download} />);

    fireEvent.change(screen.getByLabelText("Generation run ID"), {
      target: { value: exportedResult.runId },
    });
    fireEvent.click(screen.getByRole("button", { name: "Export releasable records" }));

    expect(await screen.findByText("2 releasable records exported.")).toBeTruthy();
    expect(screen.getByText(exportedResult.sha256)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Download JSONL" }));
    expect(download).toHaveBeenCalledWith(exportedResult);
  });

  it("clearly reports an empty export", async () => {
    const api = {
      export: vi.fn().mockResolvedValue({
        ...exportedResult,
        status: "empty",
        recordCount: 0,
        content: "",
      }),
    };
    render(<ExportPage api={api} download={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Generation run ID"), {
      target: { value: exportedResult.runId },
    });
    fireEvent.click(screen.getByRole("button", { name: "Export releasable records" }));

    expect(
      await screen.findByText("No releasable records are available for this run."),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Download JSONL" })).toBeNull();
  });
});
