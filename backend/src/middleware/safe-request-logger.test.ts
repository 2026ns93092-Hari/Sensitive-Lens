import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { safeRequestLogger } from "./safe-request-logger.js";

describe("safe request logger", () => {
  it("logs structured route metadata without identifiers or query values", async () => {
    const entries: unknown[] = [];
    const app = express();
    app.use(safeRequestLogger((entry) => entries.push(entry)));
    app.get("/records/:recordId", (_request, response) => response.json({ ok: true }));

    await request(app).get("/records/synthetic-record?privateValue=not-logged");

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      event: "http_request",
      method: "GET",
      route: "/records/:recordId",
      statusCode: 200,
    });
    expect(JSON.stringify(entries)).not.toContain("synthetic-record");
    expect(JSON.stringify(entries)).not.toContain("not-logged");
  });
});
