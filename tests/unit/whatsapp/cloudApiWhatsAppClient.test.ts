import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WhatsAppCloudApiClient } from "../../../src/infrastructure/whatsapp/cloudApiWhatsAppClient.js";

describe("WhatsAppCloudApiClient", () => {
  it("sends text messages to the configured Graph API endpoint", async () => {
    let capturedUrl: string | undefined;
    let capturedInit: RequestInit | undefined;
    const client = new WhatsAppCloudApiClient({
      graphBaseUrl: "https://graph.facebook.com/",
      apiVersion: "v20.0",
      phoneNumberId: "phone-number-id",
      accessToken: "access-token",
      fetchImpl: async (url, init) => {
        capturedUrl = url;
        capturedInit = init;
        return new Response(JSON.stringify({ messages: [{ id: "wamid.sent-1" }] }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    });

    const result = await client.sendTextMessage({
      to: "919999999999",
      body: "Received your WhatsApp message.",
      replyToMessageId: "wamid.inbound-1",
      correlationId: "wa:wamid.inbound-1"
    });

    assert.deepEqual(result, {
      accepted: true,
      providerMessageId: "wamid.sent-1"
    });
    assert.equal(capturedUrl, "https://graph.facebook.com/v20.0/phone-number-id/messages");
    assert.equal(capturedInit?.method, "POST");
    assert.equal(
      (capturedInit?.headers as Record<string, string>).Authorization,
      "Bearer access-token"
    );

    const body = JSON.parse(String(capturedInit?.body)) as Record<string, unknown>;
    assert.equal(body.messaging_product, "whatsapp");
    assert.equal(body.to, "919999999999");
    assert.equal(body.type, "text");
    assert.deepEqual(body.context, { message_id: "wamid.inbound-1" });
  });
});
