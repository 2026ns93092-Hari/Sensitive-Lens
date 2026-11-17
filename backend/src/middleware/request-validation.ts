import type { RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { HttpError } from "./error-handler.js";
import { preserveOriginalJson } from "./response-validation.js";

export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (request, _response, next) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      next(
        new HttpError(
          400,
          "VALIDATION_ERROR",
          "The request did not match the required format.",
        ),
      );
      return;
    }
    request.body = parsed.data;
    next();
  };
}

export function validateResponse<T>(schema: ZodType<T>): RequestHandler {
  return (_request, response, next) => {
    const originalJson = response.json;
    const sendJson = originalJson.bind(response);
    preserveOriginalJson(response, sendJson);
    response.json = ((body: unknown) => {
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        response.json = originalJson;
        next(
          new HttpError(
            500,
            "RESPONSE_VALIDATION_ERROR",
            "The server response did not match its contract.",
          ),
        );
        return response;
      }
      return sendJson(parsed.data);
    }) as Response["json"];
    next();
  };
}
