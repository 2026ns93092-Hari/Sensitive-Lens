import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export type SafeRequestLog = {
  event: "http_request";
  requestId: string;
  method: string;
  route: string;
  statusCode: number;
};

type SafeLogger = (entry: SafeRequestLog) => void;

export function safeRequestLogger(
  logger: SafeLogger = (entry) => {
    process.stdout.write(`${JSON.stringify(entry)}\n`);
  },
): RequestHandler {
  return (request, response, next) => {
    const requestId = randomUUID();
    response.setHeader("x-request-id", requestId);
    response.once("finish", () => {
      logger({
        event: "http_request",
        requestId,
        method: request.method,
        route: request.route?.path ?? "unmatched",
        statusCode: response.statusCode,
      });
    });
    next();
  };
}
