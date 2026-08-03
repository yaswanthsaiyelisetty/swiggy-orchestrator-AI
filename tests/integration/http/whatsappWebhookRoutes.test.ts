import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { MessageDeduplicator } from "../../../src/application/conversation/messageDeduplicator.js";
import { SwiggyOAuthService } from "../../../src/application/authentication/index.js";
import { WhatsAppWebhookHandler } from "../../../src/application/whatsapp/webhookHandler.js";
import type {
  SendWhatsAppMessageResult,
  SendWhatsAppTextMessageInput,
  WhatsAppOutboundClient
} from "../../../src/application/whatsapp/types.js";
import { loadConfig } from "../../../src/config/environment.js";
import { createLogger } from "../../../src/infrastructure/observability/logger.js";
import { InMemoryMessageDedupStore } from "../../../src/infrastructure/persistence/memory/inMemoryConversationStores.js";
import {
  InMemoryOAuthStateStore,
  InMemorySwiggyTokenStore
} from "../../../src/infrastructure/persistence/memory/inMemoryOAuthStores.js";
import { LocalOnlyTokenCipher } from "../../../src/infrastructure/security/tokenCipher.js";
import { createHttpApp } from "../../../src/transport/http/createHttpApp.js";
import { createWhatsAppSignature } from "../../../src/transport/whatsapp/signature.js";

class RecordingWhatsAppOutboundClient implements WhatsAppOutboundClient {
  public readonly sent: SendWhatsAppTextMessageInput[] = [];

  public async sendTextMessage(
    input: SendWhatsAppTextMessageInput
  ): Promise<SendWhatsAppMessageResult> {
    this.sent.push(input);
    return {
      accepted: true,
      providerMessageId: `wamid.sent-${this.sent.length}`
    };
  }
}

function createPayload(messageId = "wamid.inbound-1"): string {
  return JSON.stringify({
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
                  id: messageId,
                  timestamp: "1785238200",
                  type: "text",
                  text: { body: "hello" }
                }
              ]
            }
          }
        ]
      }
    ]
  });
}

describe("WhatsApp webhook routes", () => {
  let server: Server;
  let baseUrl: string;
  let outboundClient: RecordingWhatsAppOutboundClient;

  before(() => {
    const config = loadConfig({
      APP_ENV: "test",
      LOG_LEVEL: "silent",
      WA_VERIFY_TOKEN: "verify-token",
      WA_APP_SECRET: "app-secret"
    });
    outboundClient = new RecordingWhatsAppOutboundClient();
    const handler = new WhatsAppWebhookHandler({
      deduplicator: new MessageDeduplicator({
        store: new InMemoryMessageDedupStore(),
        ttlSeconds: 86_400
      }),
      outboundClient
    });
    const httpApp = createHttpApp({
      config,
      logger: createLogger(config),
      swiggyOAuthService: new SwiggyOAuthService({
        redirectUri: "http://localhost:3000/oauth/swiggy/callback",
        scope: "mcp:tools",
        stateTtlSeconds: 600,
        oauthClient: {
          async resolveClientId() {
            return "test-client-id";
          },
          buildAuthorizationUrl() {
            return "https://mcp.swiggy.com/auth/authorize";
          },
          async exchangeAuthorizationCode() {
            return {
              accessToken: "test-token",
              tokenType: "Bearer",
              expiresInSeconds: 432_000,
              scope: "mcp:tools"
            };
          },
          async revokeToken() {
            return { providerAccepted: true, statusCode: 200 };
          }
        },
        stateStore: new InMemoryOAuthStateStore(),
        tokenStore: new InMemorySwiggyTokenStore(new LocalOnlyTokenCipher())
      }),
      whatsappWebhookHandler: handler
    });

    server = httpApp.listen(0);
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(() => {
    server.close();
  });

  it("echoes Meta verification challenges", async () => {
    const response = await fetch(
      `${baseUrl}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-token&hub.challenge=challenge-123`
    );

    assert.equal(response.status, 200);
    assert.equal(await response.text(), "challenge-123");
  });

  it("rejects invalid verification tokens", async () => {
    const response = await fetch(
      `${baseUrl}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=bad-token&hub.challenge=challenge-123`
    );

    assert.equal(response.status, 403);
  });

  it("accepts signed message webhooks and sends a deterministic reply", async () => {
    const body = createPayload("wamid.inbound-2");
    const response = await fetch(`${baseUrl}/webhooks/whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": createWhatsAppSignature(body, "app-secret")
      },
      body
    });
    const parsed = (await response.json()) as Record<string, unknown>;

    assert.equal(response.status, 200);
    assert.equal(parsed.status, "received");
    assert.equal(parsed.signature, "verified");
    assert.equal(parsed.acceptedMessages, 1);
    assert.equal(outboundClient.sent.at(-1)?.to, "919999999999");
    assert.equal(outboundClient.sent.at(-1)?.body, "Received your WhatsApp message.");
  });

  it("does not process duplicate inbound message ids twice", async () => {
    const body = createPayload("wamid.duplicate-1");
    const signature = createWhatsAppSignature(body, "app-secret");
    const request = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": signature
      },
      body
    };

    await fetch(`${baseUrl}/webhooks/whatsapp`, request);
    const sentBeforeDuplicate = outboundClient.sent.length;
    const duplicateResponse = await fetch(`${baseUrl}/webhooks/whatsapp`, request);
    const duplicate = (await duplicateResponse.json()) as Record<string, unknown>;

    assert.equal(duplicateResponse.status, 200);
    assert.equal(duplicate.duplicateMessages, 1);
    assert.equal(outboundClient.sent.length, sentBeforeDuplicate);
  });

  it("rejects webhooks with invalid signatures", async () => {
    const response = await fetch(`${baseUrl}/webhooks/whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": "sha256=wrong"
      },
      body: createPayload("wamid.inbound-3")
    });

    assert.equal(response.status, 401);
  });
});
