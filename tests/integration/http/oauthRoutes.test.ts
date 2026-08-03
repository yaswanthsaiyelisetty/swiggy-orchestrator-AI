import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { SwiggyOAuthService } from "../../../src/application/authentication/index.js";
import { MessageDeduplicator } from "../../../src/application/conversation/messageDeduplicator.js";
import { WhatsAppWebhookHandler } from "../../../src/application/whatsapp/index.js";
import { createContainer } from "../../../src/bootstrap/createContainer.js";
import { loadConfig } from "../../../src/config/environment.js";
import {
  InMemoryOAuthStateStore,
  InMemorySwiggyTokenStore
} from "../../../src/infrastructure/persistence/memory/inMemoryOAuthStores.js";
import { InMemoryMessageDedupStore } from "../../../src/infrastructure/persistence/memory/inMemoryConversationStores.js";
import { AesGcmTokenCipher } from "../../../src/infrastructure/security/tokenCipher.js";
import { NoopWhatsAppOutboundClient } from "../../../src/infrastructure/whatsapp/noopWhatsAppOutboundClient.js";
import { createLogger } from "../../../src/infrastructure/observability/logger.js";
import { createHttpApp } from "../../../src/transport/http/createHttpApp.js";

describe("Swiggy OAuth routes", () => {
  let server: Server;
  let baseUrl: string;
  const calls: { url: string; init: RequestInit }[] = [];

  before(() => {
    const container = createOAuthTestContainer(calls);

    server = container.listen(0);
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(() => {
    server.close();
  });

  it("starts connect, completes callback, reports status, and logs out without exposing token", async () => {
    const connectResponse = await fetch(
      `${baseUrl}/oauth/swiggy/connect?userId=user-1&response_mode=json`,
      {
        headers: {
          Accept: "application/json"
        }
      }
    );
    const connect = (await connectResponse.json()) as {
      authorizationUrl?: string;
      state?: string;
      scope?: string;
    };

    assert.equal(connectResponse.status, 200);
    assert.equal(connect.scope, "mcp:tools");
    assert.match(connect.authorizationUrl ?? "", /^https:\/\/mcp\.swiggy\.com\/auth\/authorize/);
    assert.ok(connect.state);

    const callbackResponse = await fetch(
      `${baseUrl}/oauth/swiggy/callback?code=auth-code&state=${connect.state}`
    );
    const callback = (await callbackResponse.json()) as Record<string, unknown>;

    assert.equal(callbackResponse.status, 200);
    assert.equal(callback.connected, true);
    assert.equal(callback.userId, "user-1");
    assert.equal(callback.accessToken, undefined);

    const statusResponse = await fetch(`${baseUrl}/oauth/swiggy/status?userId=user-1`);
    const status = (await statusResponse.json()) as Record<string, unknown>;

    assert.equal(statusResponse.status, 200);
    assert.equal(status.connected, true);
    assert.equal(status.reauthRequired, false);

    const logoutResponse = await fetch(`${baseUrl}/oauth/swiggy/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "user-1" })
    });
    const logout = (await logoutResponse.json()) as Record<string, unknown>;

    assert.equal(logoutResponse.status, 200);
    assert.equal(logout.connected, false);
    assert.equal(logout.localTokenDeleted, true);
    assert.equal(
      calls.some((call) => call.url.endsWith("/auth/logout")),
      true
    );
  });

  it("rejects missing user ids and state replay", async () => {
    const missingUserResponse = await fetch(`${baseUrl}/oauth/swiggy/connect?response_mode=json`);

    assert.equal(missingUserResponse.status, 400);

    const connectResponse = await fetch(
      `${baseUrl}/oauth/swiggy/connect?userId=user-2&response_mode=json`
    );
    const connect = (await connectResponse.json()) as { state?: string };

    await fetch(`${baseUrl}/oauth/swiggy/callback?code=auth-code&state=${connect.state}`);
    const replayResponse = await fetch(
      `${baseUrl}/oauth/swiggy/callback?code=auth-code&state=${connect.state}`
    );

    assert.equal(replayResponse.status, 401);
  });

  it("reports unconfigured local OAuth state from the default container", async () => {
    const { httpApp } = createContainer({
      APP_ENV: "test",
      LOG_LEVEL: "silent"
    });
    const localServer = httpApp.listen(0);

    try {
      const address = localServer.address() as AddressInfo;
      const response = await fetch(
        `http://127.0.0.1:${address.port}/oauth/swiggy/connect?userId=user-3&response_mode=json`
      );

      assert.equal(response.status, 400);
    } finally {
      localServer.close();
    }
  });
});

function createOAuthTestContainer(calls: { url: string; init: RequestInit }[]) {
  const config = loadConfig({
    APP_ENV: "test",
    LOG_LEVEL: "silent",
    SWIGGY_OAUTH_REDIRECT_URI: "http://localhost:3000/oauth/swiggy/callback",
    SWIGGY_OAUTH_CLIENT_ID: "test-client-id",
    TOKEN_ENCRYPTION_KEY: "12345678901234567890123456789012"
  });
  const oauthClient = {
    async resolveClientId() {
      return "test-client-id";
    },
    buildAuthorizationUrl(input: { state: string }) {
      return `https://mcp.swiggy.com/auth/authorize?state=${input.state}`;
    },
    async exchangeAuthorizationCode() {
      calls.push({
        url: "https://mcp.swiggy.com/auth/token",
        init: { method: "POST" }
      });
      return {
        accessToken: "access-token",
        tokenType: "Bearer" as const,
        expiresInSeconds: 432_000,
        scope: "mcp:tools"
      };
    },
    async revokeToken(input: { accessToken: string }) {
      calls.push({
        url: "https://mcp.swiggy.com/auth/logout",
        init: {
          method: "POST",
          headers: { Authorization: `Bearer ${input.accessToken}` }
        }
      });
      return { providerAccepted: true, statusCode: 200 };
    }
  };
  const swiggyOAuthService = new SwiggyOAuthService({
    redirectUri: config.swiggy.oauthRedirectUri,
    scope: config.swiggy.oauthScopes,
    stateTtlSeconds: config.swiggy.oauthStateTtlSeconds,
    oauthClient,
    stateStore: new InMemoryOAuthStateStore(),
    tokenStore: new InMemorySwiggyTokenStore(
      new AesGcmTokenCipher("12345678901234567890123456789012")
    ),
    now: () => new Date("2026-08-03T10:00:00.000Z")
  });

  return createHttpApp({
    config,
    logger: createLogger(config),
    swiggyOAuthService,
    whatsappWebhookHandler: new WhatsAppWebhookHandler({
      deduplicator: new MessageDeduplicator({
        store: new InMemoryMessageDedupStore(),
        ttlSeconds: 86_400
      }),
      outboundClient: new NoopWhatsAppOutboundClient()
    })
  });
}
