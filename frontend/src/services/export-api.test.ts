import { describe, expect, it, vi } from "vitest";
import { ApiClient } from "./api-client";
import { ExportApi } from "./export-api";

describe("export API", () => {
  it("validates response headers and exposes the JSONL body", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response('{"recordId":"synthetic-record"}\n', {
        status: 200,
        headers: {
          "X-Export-Status": "exported",
          "X-Export-Manifest-Id": "00000000-0000-4000-8000-000000000001",
          "X-Export-Manifest-Path": "data/exports/run.jsonl",
          "X-Record-Count": "1",
          "X-Content-SHA256": "a".repeat(64),
        },
      }),
    );
    const api = new ExportApi(new ApiClient("http://localhost:3000/api/", fetcher));

    await expect(
      api.export("00000000-0000-4000-8000-000000000002"),
    ).resolves.toMatchObject({
      status: "exported",
      recordCount: 1,
      content: '{"recordId":"synthetic-record"}\n',
    });
  });

  it("rejects incomplete export metadata", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response("", {
        status: 200,
        headers: { "X-Export-Status": "empty" },
      }),
    );
    const api = new ExportApi(new ApiClient("http://localhost:3000/api/", fetcher));

    await expect(api.export("00000000-0000-4000-8000-000000000002")).rejects.toThrow(
      "invalid export manifest metadata",
    );
  });
});
