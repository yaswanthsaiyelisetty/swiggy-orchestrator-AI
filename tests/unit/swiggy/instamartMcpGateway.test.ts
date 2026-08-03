import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SwiggyInstamartMcpGateway } from "../../../src/infrastructure/swiggy/instamartMcpGateway.js";
import { SwiggyMcpClient } from "../../../src/infrastructure/swiggy/mcpClient.js";

describe("SwiggyInstamartMcpGateway", () => {
  it("maps Instamart application calls to allowlisted MCP tools", async () => {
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
    const gateway = new SwiggyInstamartMcpGateway(mcpClient);

    await gateway.searchProducts({
      accessToken: "token",
      addressId: "address-1",
      query: "milk",
      offset: 10
    });
    await gateway.updateCart({
      accessToken: "token",
      selectedAddressId: "address-1",
      items: [{ spinId: "spin-1", skuId: "sku-1", quantity: 2 }]
    });
    await gateway.listCoupons({
      accessToken: "token",
      addressId: "address-1"
    });
    await gateway.getPaymentOptions({
      accessToken: "token"
    });
    await gateway.checkout({
      accessToken: "token",
      addressId: "address-1",
      paymentMethod: "Cash",
      confirmationAccepted: true
    });
    await gateway.trackOrder({
      accessToken: "token",
      orderId: "order-1",
      lat: 12.9716,
      lng: 77.5946
    });

    assert.deepEqual(
      calls.map((call) => call.name),
      [
        "search_products",
        "update_cart",
        "list_coupons",
        "get_payment_options",
        "checkout",
        "track_order"
      ]
    );
    assert.deepEqual(calls[0]?.args, {
      addressId: "address-1",
      query: "milk",
      offset: 10
    });
    assert.deepEqual(calls[1]?.args, {
      selectedAddressId: "address-1",
      items: [{ spinId: "spin-1", skuId: "sku-1", quantity: 2 }]
    });
    assert.deepEqual(calls[4]?.args, {
      addressId: "address-1",
      paymentMethod: "Cash"
    });
    assert.deepEqual(calls[5]?.args, {
      orderId: "order-1",
      lat: 12.9716,
      lng: 77.5946
    });
  });
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
