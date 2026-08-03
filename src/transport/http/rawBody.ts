import type { IncomingMessage, ServerResponse } from "node:http";
import type { Request } from "express";

export interface RequestWithRawBody extends Request {
  rawBody: Buffer | undefined;
}

export function captureRawBody(
  request: IncomingMessage,
  _response: ServerResponse,
  buffer: Buffer
): void {
  (request as RequestWithRawBody).rawBody = Buffer.from(buffer);
}

export function getRawBody(request: Request): Buffer | undefined {
  return (request as RequestWithRawBody).rawBody;
}
