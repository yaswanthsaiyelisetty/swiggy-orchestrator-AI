import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SwiggyFoodMcpGateway } from "../../../src/infrastructure/swiggy/foodMcpGateway.js";
import { SwiggyMcpClient } from "../../../src/infrastructure/swiggy/mcpClient.js";

describe("SwiggyFoodMcpGateway", () => {
  it("maps Food application calls to allowlisted MCP tools", async () => {
    const calls: { name: string | undefined; args: unknown }[] = [];
    const mcpClient = new SwiggyMcpClient({
      endpoints: {
        food: "https://mcp.swiggy.com/food",
        instamart: "https://mcp.swiggy.com/im",
        dineout: "https://mcp.swiggy.com/dineout"
      },
      timeoutMs: 1_000,
      createRequestId: () => "rpc-1",
      fetchImpl: async (_url, init) => {
        const body = JSON.parse(String(init.body)) as {
          params?: { name?: string; arguments?: unknown };
        };
        calls.push({
          name: body.params?.name,
          args: body.params?.arguments
        });

        return jsonResponse({
          jsonrpc: "2.0",
          id: "rpc-1",
          result: { success: true, data: {} }
        });
      }
    });
    const gateway = new SwiggyFoodMcpGateway(mcpClient);

    await gateway.searchRestaurants({
      accessToken: "token",
      addressId: "address-1",
      query: "biryani",
      offset: 10
    });
    await gateway.searchMenu({
      accessToken: "token",
      addressId: "address-1",
      query: "dosa",
      vegOnly: true
    });
    await gateway.updateCart({
      accessToken: "token",
      restaurantId: "restaurant-1",
      addressId: "address-1",
      cartItems: [{ itemId: "item-1", quantity: 1 }]
    });
    await gateway.placeOrder({
      accessToken: "token",
      paymentMethod: "COD",
      confirmationAccepted: true
    });

    assert.deepEqual(
      calls.map((call) => call.name),
      ["search_restaurants", "search_menu", "update_food_cart", "place_food_order"]
    );
    assert.deepEqual(calls[0]?.args, {
      addressId: "address-1",
      query: "biryani",
      offset: 10
    });
    assert.deepEqual(calls[1]?.args, {
      addressId: "address-1",
      query: "dosa",
      vegFilter: 1
    });
    assert.deepEqual(calls[3]?.args, { paymentMethod: "COD" });
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
