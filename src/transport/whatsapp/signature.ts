import { createHmac, timingSafeEqual } from "node:crypto";

export type WhatsAppSignatureValidationResult =
  | { ok: true; skipped: boolean }
  | {
      ok: false;
      reason:
        | "missing_app_secret"
        | "missing_raw_body"
        | "missing_signature"
        | "malformed_signature"
        | "mismatch";
    };

export interface ValidateWhatsAppSignatureInput {
  rawBody: Buffer | undefined;
  appSecret: string | undefined;
  providedSignature: string | undefined;
  requireSignature: boolean;
}

export function createWhatsAppSignature(rawBody: Buffer | string, appSecret: string): string {
  const body = typeof rawBody === "string" ? Buffer.from(rawBody, "utf8") : rawBody;
  const digest = createHmac("sha256", appSecret).update(body).digest("hex");

  return `sha256=${digest}`;
}

export function validateWhatsAppSignature(
  input: ValidateWhatsAppSignatureInput
): WhatsAppSignatureValidationResult {
  if (!input.requireSignature && !input.appSecret) {
    return { ok: true, skipped: true };
  }

  if (!input.appSecret) {
    return { ok: false, reason: "missing_app_secret" };
  }

  if (!input.rawBody) {
    return { ok: false, reason: "missing_raw_body" };
  }

  if (!input.providedSignature) {
    return { ok: false, reason: "missing_signature" };
  }

  if (!input.providedSignature.startsWith("sha256=")) {
    return { ok: false, reason: "malformed_signature" };
  }

  const expected = createWhatsAppSignature(input.rawBody, input.appSecret);
  const expectedBuffer = Buffer.from(expected, "utf8");
  const actualBuffer = Buffer.from(input.providedSignature, "utf8");

  if (expectedBuffer.length !== actualBuffer.length) {
    return { ok: false, reason: "mismatch" };
  }

  if (!timingSafeEqual(expectedBuffer, actualBuffer)) {
    return { ok: false, reason: "mismatch" };
  }

  return { ok: true, skipped: false };
}
