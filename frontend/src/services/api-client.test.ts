import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClient, ApiError } from "./api-client";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("API client", () => {
  it("uses the bound global fetch implementation by default", async () => {
    const fetcher = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ value: "ok" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = new ApiClient("http://localhost:3000/api");

    await expect(client.get("/example")).resolves.toEqual({ value: "ok" });
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("returns decoded responses", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ value: "ok" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = new ApiClient("http://localhost:3000/api", fetcher);

    await expect(client.get<{ value: string }>("/example")).resolves.toEqual({
      value: "ok",
    });
  });

  it("surfaces API errors explicitly", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ code: "CONFLICT", message: "Execution is locked." }),
          { status: 409, headers: { "content-type": "application/json" } },
        ),
      );
    const client = new ApiClient("http://localhost:3000/api", fetcher);

    await expect(client.get("/example")).rejects.toBeInstanceOf(ApiError);
  });
});
