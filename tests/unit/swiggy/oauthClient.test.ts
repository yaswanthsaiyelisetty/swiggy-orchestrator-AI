import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SwiggyOAuthHttpClient } from "../../../src/infrastructure/swiggy/oauthClient.js";

describe("SwiggyOAuthHttpClient", () => {
  it("uses a configured client id without dynamic registration", async () => {
    let calls = 0;
    const client = new SwiggyOAuthHttpClient({
      authorizationUrl: "https://mcp.swiggy.com/auth/authorize",
      tokenUrl: "https://mcp.swiggy.com/auth/token",
      registerUrl: "https://mcp.swiggy.com/auth/register",
      logoutUrl: "https://mcp.swiggy.com/auth/logout",
      clientId: "configured-client-id",
      clientName: "Test Client",
      fetchImpl: async () => {
        calls += 1;
        return jsonResponse({});
      }
    });

    assert.equal(
      await client.resolveClientId({
        redirectUri: "http://localhost:3000/oauth/swiggy/callback",
        scope: "mcp:tools"
      }),
      "configured-client-id"
    );
    assert.equal(calls, 0);
  });

  it("dynamically registers a public PKCE client and caches the client id", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const client = new SwiggyOAuthHttpClient({
      authorizationUrl: "https://mcp.swiggy.com/auth/authorize",
      tokenUrl: "https://mcp.swiggy.com/auth/token",
      registerUrl: "https://mcp.swiggy.com/auth/register",
      logoutUrl: "https://mcp.swiggy.com/auth/logout",
      clientId: undefined,
      clientName: "Test Client",
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        return jsonResponse({ client_id: "registered-client-id" });
      }
    });

    const first = await client.resolveClientId({
      redirectUri: "http://localhost:3000/oauth/swiggy/callback",
      scope: "mcp:tools"
    });
    const second = await client.resolveClientId({
      redirectUri: "http://localhost:3000/oauth/swiggy/callback",
      scope: "mcp:tools"
    });

    assert.equal(first, "registered-client-id");
    assert.equal(second, "registered-client-id");
    assert.equal(calls.length, 1);

    const payload = JSON.parse(String(calls[0]?.init.body)) as Record<string, unknown>;
    assert.deepEqual(payload.redirect_uris, ["http://localhost:3000/oauth/swiggy/callback"]);
    assert.deepEqual(payload.grant_types, ["authorization_code"]);
    assert.equal(payload.token_endpoint_auth_method, "none");
    assert.equal(payload.application_type, "native");
    assert.equal(payload.scope, "mcp:tools");
  });

  it("builds the Swiggy authorization URL with PKCE parameters", () => {
    const client = new SwiggyOAuthHttpClient({
      authorizationUrl: "https://mcp.swiggy.com/auth/authorize",
      tokenUrl: "https://mcp.swiggy.com/auth/token",
      registerUrl: "https://mcp.swiggy.com/auth/register",
      logoutUrl: "https://mcp.swiggy.com/auth/logout",
      clientId: "client-id",
      clientName: "Test Client"
    });

    const url = new URL(
      client.buildAuthorizationUrl({
        clientId: "client-id",
        redirectUri: "http://localhost:3000/oauth/swiggy/callback",
        codeChallenge: "challenge",
        state: "state-1",
        scope: "mcp:tools"
      })
    );

    assert.equal(url.origin + url.pathname, "https://mcp.swiggy.com/auth/authorize");
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("client_id"), "client-id");
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("scope"), "mcp:tools");
  });

  it("exchanges authorization code and revokes logout token", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const client = new SwiggyOAuthHttpClient({
      authorizationUrl: "https://mcp.swiggy.com/auth/authorize",
      tokenUrl: "https://mcp.swiggy.com/auth/token",
      registerUrl: "https://mcp.swiggy.com/auth/register",
      logoutUrl: "https://mcp.swiggy.com/auth/logout",
      clientId: "client-id",
      clientName: "Test Client",
      fetchImpl: async (url, init) => {
        calls.push({ url, init });

        if (url.endsWith("/auth/token")) {
          return jsonResponse({
            access_token: "access-token",
            token_type: "Bearer",
            expires_in: 432_000,
            scope: "mcp:tools"
          });
        }

        return jsonResponse({ ok: true });
      }
    });

    const token = await client.exchangeAuthorizationCode({
      code: "auth-code",
      codeVerifier: "verifier",
      redirectUri: "http://localhost:3000/oauth/swiggy/callback"
    });
    const logout = await client.revokeToken({ accessToken: token.accessToken });

    assert.equal(token.accessToken, "access-token");
    assert.equal(logout.providerAccepted, true);

    const tokenPayload = JSON.parse(String(calls[0]?.init.body)) as Record<string, unknown>;
    assert.deepEqual(tokenPayload, {
      grant_type: "authorization_code",
      code: "auth-code",
      code_verifier: "verifier",
      redirect_uri: "http://localhost:3000/oauth/swiggy/callback"
    });
    assert.equal(
      (calls[1]?.init.headers as Record<string, string>).Authorization,
      "Bearer access-token"
    );
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
