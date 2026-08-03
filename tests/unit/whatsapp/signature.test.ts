import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createWhatsAppSignature,
  validateWhatsAppSignature
} from "../../../src/transport/whatsapp/signature.js";

describe("WhatsApp webhook signatures", () => {
  it("validates a matching sha256 signature", () => {
    const body = Buffer.from(JSON.stringify({ hello: "whatsapp" }), "utf8");
    const signature = createWhatsAppSignature(body, "app-secret");

    assert.deepEqual(
      validateWhatsAppSignature({
        rawBody: body,
        appSecret: "app-secret",
        providedSignature: signature,
        requireSignature: true
      }),
      { ok: true, skipped: false }
    );
  });

  it("rejects mismatched signatures", () => {
    const result = validateWhatsAppSignature({
      rawBody: Buffer.from("body", "utf8"),
      appSecret: "app-secret",
      providedSignature: "sha256=bad",
      requireSignature: true
    });

    assert.equal(result.ok, false);
    assert.equal(result.ok ? undefined : result.reason, "mismatch");
  });

  it("allows local unsigned payloads only when signatures are not required", () => {
    assert.deepEqual(
      validateWhatsAppSignature({
        rawBody: Buffer.from("body", "utf8"),
        appSecret: undefined,
        providedSignature: undefined,
        requireSignature: false
      }),
      { ok: true, skipped: true }
    );
  });
});
