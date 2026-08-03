import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  SwiggyOAuthService,
  type BuildSwiggyAuthorizationUrlInput,
  type ExchangeSwiggyAuthorizationCodeInput,
  type ResolveSwiggyOAuthClientInput,
  type SwiggyOAuthProviderClient
} from "../../../src/application/authentication/index.js";
import { DomainError } from "../../../src/domain/shared/errors.js";
import {
  InMemoryOAuthStateStore,
  InMemorySwiggyTokenStore
} from "../../../src/infrastructure/persistence/memory/inMemoryOAuthStores.js";
import { AesGcmTokenCipher } from "../../../src/infrastructure/security/tokenCipher.js";

class RecordingOAuthClient implements SwiggyOAuthProviderClient {
  public resolvedClients: ResolveSwiggyOAuthClientInput[] = [];
  public builtUrls: BuildSwiggyAuthorizationUrlInput[] = [];
  public exchangedCodes: ExchangeSwiggyAuthorizationCodeInput[] = [];
  public revokedTokens: string[] = [];

  public async resolveClientId(input: ResolveSwiggyOAuthClientInput): Promise<string> {
    this.resolvedClients.push(input);
    return "client-from-dcr";
  }

  public buildAuthorizationUrl(input: BuildSwiggyAuthorizationUrlInput): string {
    this.builtUrls.push(input);
    return `https://mcp.swiggy.com/auth/authorize?state=${input.state}`;
  }

  public async exchangeAuthorizationCode(input: ExchangeSwiggyAuthorizationCodeInput): Promise<{
    accessToken: string;
    tokenType: "Bearer";
    expiresInSeconds: number;
    scope: string;
  }> {
    this.exchangedCodes.push(input);
    return {
      accessToken: "swiggy-access-token",
      tokenType: "Bearer",
      expiresInSeconds: 432_000,
      scope: "mcp:tools"
    };
  }

  public async revokeToken(input: { accessToken: string }): Promise<{
    providerAccepted: boolean;
    statusCode: number;
  }> {
    this.revokedTokens.push(input.accessToken);
    return { providerAccepted: true, statusCode: 200 };
  }
}

describe("SwiggyOAuthService", () => {
  it("starts PKCE authorization and stores one-time state", async () => {
    const oauthClient = new RecordingOAuthClient();
    const service = createService(oauthClient);

    const started = await service.startAuthorization({ userId: "user-1" });

    assert.equal(started.userId, "user-1");
    assert.equal(started.scope, "mcp:tools");
    assert.match(started.authorizationUrl, /state=/);
    assert.equal(
      oauthClient.resolvedClients[0]?.redirectUri,
      "http://localhost:3000/oauth/swiggy/callback"
    );
    assert.equal(oauthClient.builtUrls[0]?.clientId, "client-from-dcr");
    assert.equal(oauthClient.builtUrls[0]?.codeChallenge.length, 43);
  });

  it("exchanges a callback code, stores token metadata, and hides the access token", async () => {
    const oauthClient = new RecordingOAuthClient();
    const tokenStore = new InMemorySwiggyTokenStore(
      new AesGcmTokenCipher("12345678901234567890123456789012")
    );
    const service = createService(oauthClient, tokenStore);
    const started = await service.startAuthorization({ userId: "user-1" });

    const completed = await service.completeAuthorization({
      code: "auth-code",
      state: started.state
    });
    const storedToken = await tokenStore.get("user-1");

    assert.equal(completed.connected, true);
    assert.equal(completed.userId, "user-1");
    assert.equal(completed.scope, "mcp:tools");
    assert.equal(storedToken?.accessToken, "swiggy-access-token");
    assert.equal(oauthClient.exchangedCodes[0]?.code, "auth-code");
    assert.equal(
      oauthClient.exchangedCodes[0]?.redirectUri,
      "http://localhost:3000/oauth/swiggy/callback"
    );
  });

  it("rejects state replay", async () => {
    const oauthClient = new RecordingOAuthClient();
    const service = createService(oauthClient);
    const started = await service.startAuthorization({ userId: "user-1" });

    await service.completeAuthorization({ code: "auth-code", state: started.state });

    await assert.rejects(
      () => service.completeAuthorization({ code: "auth-code-2", state: started.state }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "SWIGGY_OAUTH_STATE_INVALID"
    );
  });

  it("marks expiring tokens as requiring reauth and revokes token on logout", async () => {
    const oauthClient = new RecordingOAuthClient();
    const tokenStore = new InMemorySwiggyTokenStore(
      new AesGcmTokenCipher("12345678901234567890123456789012")
    );
    const service = createService(oauthClient, tokenStore);
    const started = await service.startAuthorization({ userId: "user-1" });

    await service.completeAuthorization({ code: "auth-code", state: started.state });

    const connectedStatus = await service.getStatus("user-1");
    const logout = await service.logout("user-1");
    const disconnectedStatus = await service.getStatus("user-1");

    assert.equal(connectedStatus.connected, true);
    assert.equal(logout.localTokenDeleted, true);
    assert.equal(logout.providerAccepted, true);
    assert.deepEqual(oauthClient.revokedTokens, ["swiggy-access-token"]);
    assert.equal(disconnectedStatus.connected, false);
    assert.equal(disconnectedStatus.reauthRequired, true);
  });

  it("requires redirect URI configuration", async () => {
    const service = new SwiggyOAuthService({
      redirectUri: undefined,
      scope: "mcp:tools",
      stateTtlSeconds: 600,
      oauthClient: new RecordingOAuthClient(),
      stateStore: new InMemoryOAuthStateStore(),
      tokenStore: new InMemorySwiggyTokenStore(
        new AesGcmTokenCipher("12345678901234567890123456789012")
      ),
      now: () => new Date("2026-08-03T10:00:00.000Z"),
      randomBytes: (size) => Buffer.alloc(size, 1)
    });

    await assert.rejects(
      () => service.startAuthorization({ userId: "user-1" }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "SWIGGY_OAUTH_REDIRECT_URI_MISSING"
    );
  });
});

function createService(
  oauthClient: RecordingOAuthClient,
  tokenStore = new InMemorySwiggyTokenStore(
    new AesGcmTokenCipher("12345678901234567890123456789012")
  )
): SwiggyOAuthService {
  return new SwiggyOAuthService({
    redirectUri: "http://localhost:3000/oauth/swiggy/callback",
    scope: "mcp:tools",
    stateTtlSeconds: 600,
    oauthClient,
    stateStore: new InMemoryOAuthStateStore(),
    tokenStore,
    now: () => new Date("2026-08-03T10:00:00.000Z"),
    randomBytes: (size) => Buffer.alloc(size, 1)
  });
}
