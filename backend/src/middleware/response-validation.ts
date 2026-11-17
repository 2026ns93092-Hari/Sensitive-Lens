import type { Response } from "express";

const originalJsonMethods = new WeakMap<Response, Response["json"]>();

export function preserveOriginalJson(
  response: Response,
  sendJson: Response["json"],
): void {
  originalJsonMethods.set(response, sendJson);
}

export function sendApiError(
  response: Response,
  body: { code: string; message: string },
): Response {
  const sendJson = originalJsonMethods.get(response);
  return sendJson ? sendJson(body) : response.json(body);
}
