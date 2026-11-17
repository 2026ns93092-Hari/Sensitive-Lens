import { describe, expect, it, vi } from "vitest";
import {
  generateLocal,
  LocalModelError,
  REQUEST_TIMEOUT_MS,
} from "./ollama-adapter.js";

const actual = {
  patternId: "HC-025",
  confidence: 0.9,
  reasoning: "The diagnosis is linked to the subject.",
  linkageFound: true,
  status: "positive",
};

describe("local Ollama adapter", () => {
  it("uses fixed loopback and returns the actual response without scoring data", async () => {
    const fetcher = vi.fn<typeof fetch>(
      async () =>
        new Response(
          JSON.stringify({
            model: "qwen2.5:1.5b",
            response: JSON.stringify(actual),
          }),
          { status: 200 },
        ),
    );
    const result = await generateLocal("Synthetic subject has asthma.", { fetcher });
    expect(result).toEqual(actual);
    const [url, options] = fetcher.mock.calls[0];
    expect(url).toBe("http://127.0.0.1:11434/api/generate");
    const body = JSON.parse(String(options?.body));
    expect(body.prompt).toContain("Synthetic subject has asthma.");
    expect(body.prompt).not.toContain("QWEN-001");
    expect(body.prompt).not.toContain("conceptGroups");
  });

  it("reports missing model or endpoint and unreachable service without a fallback", async () => {
    await expect(
      generateLocal("Synthetic input", {
        fetcher: async () => new Response("", { status: 404 }),
      }),
    ).rejects.toMatchObject({ code: "MODEL_OR_ENDPOINT_NOT_FOUND" });
    await expect(
      generateLocal("Synthetic input", {
        fetcher: async () => {
          throw new TypeError("network detail");
        },
      }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });

  it("aborts a timed-out request and rejects malformed or oversized output", async () => {
    expect(REQUEST_TIMEOUT_MS).toBe(60_000);
    const fetcher: typeof fetch = async (_url, options) =>
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      });
    await expect(
      generateLocal("Synthetic input", { fetcher, timeoutMs: 20 }),
    ).rejects.toMatchObject({ code: "TIMEOUT" });
    await expect(
      generateLocal("Synthetic input", {
        fetcher: async () => new Response("not json"),
      }),
    ).rejects.toBeInstanceOf(LocalModelError);
    await expect(
      generateLocal("Synthetic input", {
        fetcher: async () =>
          new Response(
            JSON.stringify({
              model: "qwen2.5:1.5b",
              response: "not json",
            }),
          ),
      }),
    ).rejects.toMatchObject({ code: "INVALID_MODEL_JSON" });
    await expect(
      generateLocal("Synthetic input", {
        fetcher: async () => new Response("x".repeat(70_000)),
      }),
    ).rejects.toMatchObject({ code: "INVALID_ENVELOPE" });
  });
});
