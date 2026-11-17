import express from "express";
import request from "supertest";
import { z } from "zod";
import { describe, expect, it } from "vitest";
import { errorHandler } from "./error-handler.js";
import { validateBody, validateResponse } from "./request-validation.js";

describe("request body validation", () => {
  it("returns a safe 400 response for invalid bodies", async () => {
    const app = express();
    app.use(express.json());
    app.post(
      "/test",
      validateBody(z.object({ name: z.string().min(1) })),
      (_request, response) => response.status(201).json({ ok: true }),
    );
    app.use(errorHandler);

    const response = await request(app).post("/test").send({ name: "" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ERROR");
  });

  it("passes valid bodies to the route", async () => {
    const app = express();
    app.use(express.json());
    app.post(
      "/test",
      validateBody(z.object({ name: z.string().min(1) })),
      (_request, response) => response.status(201).json({ ok: true }),
    );
    app.use(errorHandler);

    const response = await request(app).post("/test").send({ name: "Synthetic demo" });

    expect(response.status).toBe(201);
  });

  it("allows responses that match their zod contract", async () => {
    const app = express();
    app.get(
      "/test",
      validateResponse(z.object({ ok: z.boolean() })),
      (_request, response) => response.json({ ok: true }),
    );
    app.use(errorHandler);

    const response = await request(app).get("/test");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it("returns a safe server error for responses outside their contract", async () => {
    const app = express();
    app.get(
      "/test",
      validateResponse(z.object({ ok: z.boolean() })),
      (_request, response) => response.json({ privateValue: "must-not-be-returned" }),
    );
    app.use(errorHandler);

    const response = await request(app).get("/test");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      code: "RESPONSE_VALIDATION_ERROR",
      message: "The server response did not match its contract.",
    });
    expect(JSON.stringify(response.body)).not.toContain("must-not-be-returned");
  });
});
