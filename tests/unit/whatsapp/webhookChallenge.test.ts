import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { verifyWhatsAppWebhookChallenge } from "../../../src/transport/whatsapp/webhookChallenge.js";

describe("verifyWhatsAppWebhookChallenge", () => {
  it("echoes the challenge for a valid subscription request", () => {
    assert.deepEqual(
      verifyWhatsAppWebhookChallenge({
        mode: "subscribe",
        verifyToken: "local-token",
        challenge: "challenge-123",
        expectedVerifyToken: "local-token"
      }),
      { ok: true, challenge: "challenge-123" }
    );
  });

  it("rejects token mismatches", () => {
    assert.deepEqual(
      verifyWhatsAppWebhookChallenge({
        mode: "subscribe",
        verifyToken: "wrong-token",
        challenge: "challenge-123",
        expectedVerifyToken: "local-token"
      }),
      { ok: false, reason: "invalid_request" }
    );
  });

  it("rejects verification when no local token is configured", () => {
    assert.deepEqual(
      verifyWhatsAppWebhookChallenge({
        mode: "subscribe",
        verifyToken: "local-token",
        challenge: "challenge-123",
        expectedVerifyToken: undefined
      }),
      { ok: false, reason: "missing_verify_token" }
    );
  });
});
