import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseWhatsAppWebhookPayload } from "../../../src/transport/whatsapp/webhookPayloadParser.js";

describe("parseWhatsAppWebhookPayload", () => {
  it("normalizes inbound text messages", () => {
    const parsed = parseWhatsAppWebhookPayload({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              field: "messages",
              value: {
                messages: [
                  {
                    from: "919999999999",
                    id: "wamid.text-1",
                    timestamp: "1785238200",
                    type: "text",
                    text: { body: "I want biryani" }
                  }
                ]
              }
            }
          ]
        }
      ]
    });

    assert.equal(parsed.messages.length, 1);
    assert.equal(parsed.messages[0]?.type, "text");
    assert.equal(parsed.messages[0]?.text, "I want biryani");
    assert.equal(parsed.messages[0]?.correlationId, "wa:wamid.text-1");
  });

  it("normalizes interactive list replies", () => {
    const parsed = parseWhatsAppWebhookPayload({
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: "919999999999",
                    id: "wamid.interactive-1",
                    timestamp: "1785238200",
                    type: "interactive",
                    interactive: {
                      type: "list_reply",
                      list_reply: {
                        id: "restaurant:1",
                        title: "First restaurant"
                      }
                    }
                  }
                ]
              }
            }
          ]
        }
      ]
    });

    assert.equal(parsed.messages[0]?.type, "interactive");
    assert.deepEqual(parsed.messages[0]?.interactiveSelection, {
      kind: "list_reply",
      id: "restaurant:1",
      title: "First restaurant"
    });
  });

  it("normalizes message status updates", () => {
    const parsed = parseWhatsAppWebhookPayload({
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [
                  {
                    id: "wamid.outbound-1",
                    recipient_id: "919999999999",
                    status: "delivered",
                    timestamp: "1785238200"
                  }
                ]
              }
            }
          ]
        }
      ]
    });

    assert.equal(parsed.messages.length, 0);
    assert.equal(parsed.statusUpdates.length, 1);
    assert.equal(parsed.statusUpdates[0]?.messageId, "wamid.outbound-1");
    assert.equal(parsed.statusUpdates[0]?.status, "delivered");
  });
});
