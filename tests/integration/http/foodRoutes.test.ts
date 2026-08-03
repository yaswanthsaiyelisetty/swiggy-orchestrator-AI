import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { SwiggyOAuthService } from "../../../src/application/authentication/index.js";
import { PendingActionConfirmationService } from "../../../src/application/conversation/confirmationService.js";
import { MessageDeduplicator } from "../../../src/application/conversation/messageDeduplicator.js";
import {
  FoodOrderingService,
  type FoodMcpGateway,
  type FoodMcpToolEnvelope
} from "../../../src/application/food/index.js";
import { WhatsAppWebhookHandler } from "../../../src/application/whatsapp/index.js";
import { loadConfig } from "../../../src/config/environment.js";
import { createLogger } from "../../../src/infrastructure/observability/logger.js";
import { InMemoryMessageDedupStore } from "../../../src/infrastructure/persistence/memory/inMemoryConversationStores.js";
import {
  InMemoryOAuthStateStore,
  InMemorySwiggyTokenStore
} from "../../../src/infrastructure/persistence/memory/inMemoryOAuthStores.js";
import { InMemoryPendingActionStore } from "../../../src/infrastructure/persistence/memory/inMemoryPendingActionStore.js";
import { LocalOnlyTokenCipher } from "../../../src/infrastructure/security/tokenCipher.js";
import { NoopWhatsAppOutboundClient } from "../../../src/infrastructure/whatsapp/noopWhatsAppOutboundClient.js";
import { createHttpApp } from "../../../src/transport/http/createHttpApp.js";
import { FixedClock } from "../../support/fixedClock.js";

describe("Food HTTP routes", () => {
  let server: Server;
  let baseUrl: string;
  let gateway: FoodHttpTestGateway;

  before(async () => {
    const app = await createFoodTestApp();

    gateway = app.gateway;
    server = app.httpApp.listen(0);
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(() => {
    server.close();
  });

  it("requires a connected Swiggy account before Food actions", async () => {
    const response = await postJson(`${baseUrl}/food/addresses`, { userId: "missing-user" });
    const body = (await response.json()) as { error?: { code?: string; message?: string } };

    assert.equal(response.status, 401);
    assert.equal(body.error?.code, "SWIGGY_OAUTH_TOKEN_MISSING");
    assert.equal(
      body.error?.message,
      "User must connect their Swiggy account before Swiggy commerce actions."
    );
  });

  it("returns only OPEN restaurants from Food search", async () => {
    const response = await postJson(`${baseUrl}/food/restaurants/search`, {
      userId: "user-1",
      addressId: "address-1",
      query: "biryani"
    });
    const body = (await response.json()) as {
      openRestaurants?: Array<{ id: string; name: string; availabilityStatus: string }>;
    };

    assert.equal(response.status, 200);
    assert.deepEqual(
      body.openRestaurants?.map((restaurant) => restaurant.name),
      ["Open Biryani House"]
    );
    assert.equal(gateway.calls.at(-1)?.tool, "searchRestaurants");
  });

  it("fetches a restaurant menu through the Food route", async () => {
    const response = await postJson(`${baseUrl}/food/menu/restaurant`, {
      userId: "user-1",
      addressId: "address-1",
      restaurantId: "restaurant-1",
      page: 0,
      pageSize: 20
    });
    const body = (await response.json()) as {
      result?: { data?: { items?: Array<{ itemId: string }> } };
    };

    assert.equal(response.status, 200);
    assert.equal(body.result?.data?.items?.[0]?.itemId, "item-1");
    assert.equal(gateway.calls.at(-1)?.tool, "getRestaurantMenu");
  });

  it("confirms and places a COD Food order once", async () => {
    const couponsResponse = await postJson(`${baseUrl}/food/coupons`, {
      userId: "user-1"
    });
    const coupons = (await couponsResponse.json()) as {
      result?: { data?: { coupons?: Array<{ code: string }> } };
    };

    assert.equal(couponsResponse.status, 200);
    assert.equal(coupons.result?.data?.coupons?.[0]?.code, "SAVE50");

    const applyResponse = await postJson(`${baseUrl}/food/coupons/apply`, {
      userId: "user-1",
      addressId: "address-1",
      code: "SAVE50"
    });
    const applied = (await applyResponse.json()) as {
      coupon?: { success?: boolean };
      cart?: { data?: { bill?: { grandTotal?: number } } };
    };

    assert.equal(applyResponse.status, 200);
    assert.equal(applied.coupon?.success, true);
    assert.equal(applied.cart?.data?.bill?.grandTotal, 299);

    const confirmResponse = await postJson(`${baseUrl}/food/order/confirm`, {
      userId: "user-1",
      sessionId: "session-1",
      addressId: "address-1"
    });
    const confirmation = (await confirmResponse.json()) as {
      actionId?: string;
      snapshotHash?: string;
      cartTotalInr?: number;
    };

    assert.equal(confirmResponse.status, 200);
    assert.equal(confirmation.actionId, "food-confirmation-1");
    assert.equal(confirmation.cartTotalInr, 299);
    assert.ok(confirmation.snapshotHash);

    const placeResponse = await postJson(`${baseUrl}/food/order/place`, {
      userId: "user-1",
      sessionId: "session-1",
      actionId: confirmation.actionId,
      addressId: "address-1",
      snapshotHash: confirmation.snapshotHash
    });
    const placed = (await placeResponse.json()) as { status?: string };

    assert.equal(placeResponse.status, 200);
    assert.equal(placed.status, "placed");
    assert.deepEqual(gateway.calls.map((call) => call.tool).slice(-3), [
      "getCart",
      "placeOrder",
      "trackOrder"
    ]);
    assert.equal(gateway.placeOrderPaymentMethods.at(-1), "COD");
  });
});

class FoodHttpTestGateway implements FoodMcpGateway {
  public readonly calls: Array<{ tool: string; input: unknown }> = [];
  public readonly placeOrderPaymentMethods: string[] = [];

  public async getAddresses(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getAddresses", input });
    return envelope({ addresses: [{ id: "address-1", label: "Home" }] });
  }

  public async searchRestaurants(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "searchRestaurants", input });
    return envelope({
      restaurants: [
        { id: "restaurant-1", name: "Open Biryani House", availabilityStatus: "OPEN" },
        { id: "restaurant-2", name: "Closed Biryani House", availabilityStatus: "CLOSED" }
      ]
    });
  }

  public async searchMenu(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "searchMenu", input });
    return envelope({ items: [] });
  }

  public async getRestaurantMenu(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getRestaurantMenu", input });
    return envelope({ items: [{ itemId: "item-1", name: "Chicken Dum Biryani" }] });
  }

  public async updateCart(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "updateCart", input });
    return envelope({ updated: true });
  }

  public async getCart(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getCart", input });
    return envelope({ bill: { grandTotal: 299 }, items: [{ itemId: "item-1", quantity: 1 }] });
  }

  public async fetchCoupons(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "fetchCoupons", input });
    return envelope({ coupons: [{ code: "SAVE50" }] });
  }

  public async applyCoupon(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "applyCoupon", input });
    return envelope({ applied: true });
  }

  public async placeOrder(input: { paymentMethod: "COD" }): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "placeOrder", input });
    this.placeOrderPaymentMethods.push(input.paymentMethod);
    return envelope({ orderId: "order-1" });
  }

  public async getOrders(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getOrders", input });
    return envelope({ orders: [] });
  }

  public async trackOrder(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "trackOrder", input });
    return envelope({ orderId: "order-1", status: "confirmed" });
  }
}

async function createFoodTestApp(): Promise<{
  httpApp: ReturnType<typeof createHttpApp>;
  gateway: FoodHttpTestGateway;
}> {
  const config = loadConfig({
    APP_ENV: "test",
    LOG_LEVEL: "silent",
    SWIGGY_OAUTH_REDIRECT_URI: "http://localhost:3000/oauth/swiggy/callback"
  });
  const clock = new FixedClock(new Date("2026-08-03T10:00:00.000Z"));
  const tokenStore = new InMemorySwiggyTokenStore(new LocalOnlyTokenCipher());

  await tokenStore.save({
    userId: "user-1",
    accessToken: "access-token",
    tokenType: "Bearer",
    scope: "mcp:tools",
    issuedAt: clock.now(),
    expiresAt: new Date(clock.now().getTime() + 3_600_000)
  });

  const swiggyOAuthService = new SwiggyOAuthService({
    redirectUri: config.swiggy.oauthRedirectUri,
    scope: config.swiggy.oauthScopes,
    stateTtlSeconds: config.swiggy.oauthStateTtlSeconds,
    oauthClient: {
      async resolveClientId() {
        return "test-client-id";
      },
      buildAuthorizationUrl() {
        return "https://mcp.swiggy.com/auth/authorize";
      },
      async exchangeAuthorizationCode() {
        return {
          accessToken: "access-token",
          tokenType: "Bearer" as const,
          expiresInSeconds: 432_000,
          scope: "mcp:tools"
        };
      },
      async revokeToken() {
        return { providerAccepted: true, statusCode: 200 };
      }
    },
    stateStore: new InMemoryOAuthStateStore(),
    tokenStore,
    now: () => clock.now()
  });
  const gateway = new FoodHttpTestGateway();
  const foodOrderingService = new FoodOrderingService({
    gateway,
    confirmationService: new PendingActionConfirmationService(
      new InMemoryPendingActionStore(),
      clock,
      () => "food-confirmation-1"
    ),
    now: () => clock.now()
  });
  const whatsappWebhookHandler = new WhatsAppWebhookHandler({
    deduplicator: new MessageDeduplicator({
      store: new InMemoryMessageDedupStore(),
      ttlSeconds: 86_400
    }),
    outboundClient: new NoopWhatsAppOutboundClient()
  });

  return {
    httpApp: createHttpApp({
      config,
      logger: createLogger(config),
      foodOrderingService,
      swiggyOAuthService,
      whatsappWebhookHandler
    }),
    gateway
  };
}

async function postJson(url: string, body: unknown): Promise<Response> {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

function envelope<TData>(data: TData): FoodMcpToolEnvelope<TData> {
  return {
    success: true,
    data
  };
}
