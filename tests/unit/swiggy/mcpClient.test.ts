import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DomainError } from "../../../src/domain/shared/errors.js";
import { SwiggyMcpClient } from "../../../src/infrastructure/swiggy/mcpClient.js";

describe("SwiggyMcpClient", () => {
  it("sends allowlisted tools through JSON-RPC tools/call", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const client = new SwiggyMcpClient({
      endpoints: {
        food: "https://mcp.swiggy.com/food",
        instamart: "https://mcp.swiggy.com/im",
        dineout: "https://mcp.swiggy.com/dineout"
      },
      timeoutMs: 1_000,
      createRequestId: () => "rpc-1",
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        return jsonResponse({
          jsonrpc: "2.0",
          id: "rpc-1",
          result: {
            success: true,
            data: { restaurants: [] }
          }
        });
      }
    });

    const result = await client.callTool({
      domain: "food",
      toolName: "search_restaurants",
      toolArguments: { query: "biryani" },
      accessToken: "token-1"
    });

    assert.equal(result.retryClass, "safe_read");
    assert.equal(calls[0]?.url, "https://mcp.swiggy.com/food");
    assert.equal(
      (calls[0]?.init.headers as Record<string, string>).Authorization,
      "Bearer token-1"
    );

    const body = JSON.parse(String(calls[0]?.init.body)) as {
      method?: string;
      params?: { name?: string; arguments?: Record<string, unknown> };
    };
    assert.equal(body.method, "tools/call");
    assert.equal(body.params?.name, "search_restaurants");
    assert.deepEqual(body.params?.arguments, { query: "biryani" });
  });

  it("rejects non-allowlisted or cross-domain tools before the network call", async () => {
    let calls = 0;
    const client = new SwiggyMcpClient({
      endpoints: {
        food: "https://mcp.swiggy.com/food",
        instamart: "https://mcp.swiggy.com/im",
        dineout: "https://mcp.swiggy.com/dineout"
      },
      timeoutMs: 1_000,
      fetchImpl: async () => {
        calls += 1;
        return jsonResponse({});
      }
    });

    await assert.rejects(
      () =>
        client.callTool({
          domain: "food",
          toolName: "checkout",
          toolArguments: {},
          accessToken: "token-1"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "SWIGGY_MCP_TOOL_NOT_ALLOWLISTED"
    );
    assert.equal(calls, 0);
  });

  it("requires confirmation before non-idempotent tool calls", async () => {
    const client = new SwiggyMcpClient({
      endpoints: {
        food: "https://mcp.swiggy.com/food",
        instamart: "https://mcp.swiggy.com/im",
        dineout: "https://mcp.swiggy.com/dineout"
      },
      timeoutMs: 1_000
    });

    await assert.rejects(
      () =>
        client.callTool({
          domain: "food",
          toolName: "place_food_order",
          toolArguments: {},
          accessToken: "token-1"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "SWIGGY_MCP_CONFIRMATION_REQUIRED"
    );
  });

  it("maps HTTP 401 and JSON-RPC auth errors to reauth-required errors", async () => {
    const http401Client = new SwiggyMcpClient({
      endpoints: {
        food: "https://mcp.swiggy.com/food",
        instamart: "https://mcp.swiggy.com/im",
        dineout: "https://mcp.swiggy.com/dineout"
      },
      timeoutMs: 1_000,
      fetchImpl: async () => jsonResponse({}, 401)
    });
    const rpcAuthClient = new SwiggyMcpClient({
      endpoints: {
        food: "https://mcp.swiggy.com/food",
        instamart: "https://mcp.swiggy.com/im",
        dineout: "https://mcp.swiggy.com/dineout"
      },
      timeoutMs: 1_000,
      fetchImpl: async () =>
        jsonResponse({
          jsonrpc: "2.0",
          id: "rpc-1",
          error: {
            code: -32001,
            message: "Unauthorized"
          }
        })
    });

    await assert.rejects(
      () =>
        http401Client.callTool({
          domain: "food",
          toolName: "search_restaurants",
          toolArguments: {},
          accessToken: "bad-token"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "SWIGGY_MCP_REAUTH_REQUIRED"
    );
    await assert.rejects(
      () =>
        rpcAuthClient.callTool({
          domain: "food",
          toolName: "search_restaurants",
          toolArguments: {},
          accessToken: "bad-token"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "SWIGGY_MCP_REAUTH_REQUIRED"
    );
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
