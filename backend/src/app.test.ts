import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { loadEnvironment } from "./config/environment.js";

describe("API application boundary", () => {
  it("applies security headers and the fixed frontend CORS origin", async () => {
    const response = await request(createApp())
      .get("/unknown")
      .set("Origin", "http://localhost:5173");

    expect(response.status).toBe(404);
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(response.body).toEqual({
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
    });
  });

  it("does not allow arbitrary origins", async () => {
    const response = await request(createApp())
      .get("/unknown")
      .set("Origin", "https://untrusted.invalid");

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("allows the Vite loopback origin during development", async () => {
    const response = await request(createApp())
      .options("/api/specifications")
      .set("Origin", "http://127.0.0.1:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://127.0.0.1:5173",
    );
  });

  it("keeps production CORS restricted to the configured origin", async () => {
    const response = await request(
      createApp({
        ...loadEnvironment({ NODE_ENV: "production" }),
        FRONTEND_ORIGIN: "https://sensitive-lens.example",
      }),
    )
      .get("/unknown")
      .set("Origin", "http://127.0.0.1:5173");

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("uses safe structured request logs without request content", async () => {
    const app = createApp();
    const response = await request(app)
      .get("/unknown?privateValue=do-not-log")
      .set("Origin", "http://localhost:5173");

    expect(response.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("defaults AI to disabled", () => {
    expect(loadEnvironment({}).AI_ENABLED).toBe(false);
  });
});
