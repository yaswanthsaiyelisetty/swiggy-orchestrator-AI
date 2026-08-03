import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { SwiggyOAuthService } from "../../../src/application/authentication/index.js";
import { PendingActionConfirmationService } from "../../../src/application/conversation/confirmationService.js";
import { MessageDeduplicator } from "../../../src/application/conversation/messageDeduplicator.js";
import {
  InstamartOrderingService,
  type CheckoutInstamartInput,
  type CreateInstamartAddressInput,
  type DeleteInstamartAddressInput,
  type InstamartGatewayInput,
  type InstamartMcpGateway,
  type InstamartMcpToolEnvelope,
  type ListInstamartCouponsInput,
  type ListInstamartGoToItemsInput,
  type ListInstamartOrdersInput,
  type SearchInstamartProductsInput,
  type TrackInstamartOrderInput,
  type UpdateInstamartCartInput
} from "../../../src/application/instamart/index.js";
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

describe("Instamart HTTP routes", () => {
  let server: Server;
  let baseUrl: string;
  let gateway: InstamartHttpTestGateway;

  before(async () => {
    const app = await createInstamartTestApp();

    gateway = app.gateway;
    server = app.httpApp.listen(0);
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(() => {
    server.close();
  });

  it("requires a connected Swiggy account before Instamart actions", async () => {
    const response = await postJson(`${baseUrl}/instamart/addresses`, {
      userId: "missing-user"
    });
    const body = (await response.json()) as { error?: { code?: string; message?: string } };

    assert.equal(response.status, 401);
    assert.equal(body.error?.code, "SWIGGY_OAUTH_TOKEN_MISSING");
    assert.equal(
      body.error?.message,
      "User must connect their Swiggy account before Swiggy commerce actions."
    );
  });

  it("searches products and refreshes the cart after replacement updates", async () => {
    const searchResponse = await postJson(`${baseUrl}/instamart/products/search`, {
      userId: "user-1",
      addressId: "address-1",
      query: "milk"
    });
    const search = (await searchResponse.json()) as {
      result?: { data?: { products?: Array<{ name: string }> } };
    };

    assert.equal(searchResponse.status, 200);
    assert.equal(search.result?.data?.products?.[0]?.name, "Toned Milk");

    const cartResponse = await postJson(`${baseUrl}/instamart/cart/items`, {
      userId: "user-1",
      selectedAddressId: "address-1",
      items: [{ spinId: "spin-1", quantity: 2 }]
    });
    const cart = (await cartResponse.json()) as {
      cart?: { data?: { bill?: { grandTotal?: number } } };
    };

    assert.equal(cartResponse.status, 200);
    assert.equal(cart.cart?.data?.bill?.grandTotal, 249);
    assert.deepEqual(gateway.calls.map((call) => call.tool).slice(-2), ["updateCart", "getCart"]);
  });

  it("blocks clear-cart without explicit acknowledgement", async () => {
    const response = await postJson(`${baseUrl}/instamart/cart/clear`, {
      userId: "user-1"
    });
    const body = (await response.json()) as { error?: { code?: string } };

    assert.equal(response.status, 403);
    assert.equal(body.error?.code, "INSTAMART_CLEAR_CART_REQUIRES_ACK");
  });

  it("confirms and places a Cash Instamart checkout once", async () => {
    const couponsResponse = await postJson(`${baseUrl}/instamart/coupons`, {
      userId: "user-1",
      addressId: "address-1"
    });
    const coupons = (await couponsResponse.json()) as {
      result?: { data?: { availableCoupons?: Array<{ couponCode: string }> } };
    };

    assert.equal(couponsResponse.status, 200);
    assert.equal(coupons.result?.data?.availableCoupons?.[0]?.couponCode, "SAVE100");

    const applyResponse = await postJson(`${baseUrl}/instamart/coupons/apply`, {
      userId: "user-1",
      addressId: "address-1",
      couponCode: "SAVE100"
    });
    const applied = (await applyResponse.json()) as {
      coupon?: { success?: boolean };
      cart?: { data?: { bill?: { grandTotal?: number } } };
    };

    assert.equal(applyResponse.status, 200);
    assert.equal(applied.coupon?.success, true);
    assert.equal(applied.cart?.data?.bill?.grandTotal, 249);

    const paymentResponse = await postJson(`${baseUrl}/instamart/payment/options`, {
      userId: "user-1"
    });
    const payment = (await paymentResponse.json()) as {
      result?: { data?: { cod?: { paymentMethod?: string } } };
    };

    assert.equal(paymentResponse.status, 200);
    assert.equal(payment.result?.data?.cod?.paymentMethod, "Cash");

    const confirmResponse = await postJson(`${baseUrl}/instamart/checkout/confirm`, {
      userId: "user-1",
      sessionId: "session-1",
      addressId: "address-1"
    });
    const confirmation = (await confirmResponse.json()) as {
      actionId?: string;
      snapshotHash?: string;
      cartTotalInr?: number;
      paymentMethod?: string;
    };

    assert.equal(confirmResponse.status, 200);
    assert.equal(confirmation.actionId, "instamart-confirmation-1");
    assert.equal(confirmation.cartTotalInr, 249);
    assert.equal(confirmation.paymentMethod, "Cash");
    assert.ok(confirmation.snapshotHash);

    const placeResponse = await postJson(`${baseUrl}/instamart/checkout/place`, {
      userId: "user-1",
      sessionId: "session-1",
      actionId: confirmation.actionId,
      addressId: "address-1",
      snapshotHash: confirmation.snapshotHash,
      lat: 12.9716,
      lng: 77.5946
    });
    const placed = (await placeResponse.json()) as { status?: string };

    assert.equal(placeResponse.status, 200);
    assert.equal(placed.status, "placed");
    assert.deepEqual(gateway.calls.map((call) => call.tool).slice(-4), [
      "getCart",
      "getPaymentOptions",
      "checkout",
      "trackOrder"
    ]);
    assert.equal(gateway.checkoutPaymentMethods.at(-1), "Cash");
  });
});

class InstamartHttpTestGateway implements InstamartMcpGateway {
  public readonly calls: Array<{ tool: string; input: unknown }> = [];
  public readonly checkoutPaymentMethods: string[] = [];

  public async getAddresses(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "getAddresses", input });
    return envelope({ addresses: [{ id: "address-1", label: "Home" }] });
  }

  public async createAddress(
    input: CreateInstamartAddressInput
  ): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "createAddress", input });
    return envelope({ addressId: "address-2" });
  }

  public async deleteAddress(
    input: DeleteInstamartAddressInput
  ): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "deleteAddress", input });
    return envelope({ deleted: true });
  }

  public async searchProducts(
    input: SearchInstamartProductsInput
  ): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "searchProducts", input });
    return envelope({
      products: [
        {
          id: "product-1",
          name: "Toned Milk",
          variations: [{ spinId: "spin-1", quantityDescription: "1 L" }]
        }
      ]
    });
  }

  public async listGoToItems(
    input: ListInstamartGoToItemsInput
  ): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "listGoToItems", input });
    return envelope({ products: [] });
  }

  public async updateCart(input: UpdateInstamartCartInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "updateCart", input });
    return envelope({ updated: true });
  }

  public async getCart(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "getCart", input });
    return envelope({
      bill: { grandTotal: 249 },
      items: [{ spinId: "spin-1", quantity: 2 }]
    });
  }

  public async clearCart(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "clearCart", input });
    return envelope({ cleared: true });
  }

  public async listCoupons(input: ListInstamartCouponsInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "listCoupons", input });
    return envelope({ availableCoupons: [{ couponCode: "SAVE100" }] });
  }

  public async applyCoupon(input: unknown): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "applyCoupon", input });
    return envelope({ applied: true });
  }

  public async getPaymentOptions(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "getPaymentOptions", input });
    return envelope({
      cod: { paymentMethod: "Cash", label: "Cash on Delivery" },
      allMethods: [{ id: "Cash", label: "Cash on Delivery" }]
    });
  }

  public async checkout(input: CheckoutInstamartInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "checkout", input });
    this.checkoutPaymentMethods.push(input.paymentMethod);
    return envelope({ orderId: "order-1" });
  }

  public async getOrders(input: ListInstamartOrdersInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "getOrders", input });
    return envelope({ orders: [] });
  }

  public async trackOrder(input: TrackInstamartOrderInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "trackOrder", input });
    return envelope({ orderId: "order-1", status: "confirmed" });
  }
}

async function createInstamartTestApp(): Promise<{
  httpApp: ReturnType<typeof createHttpApp>;
  gateway: InstamartHttpTestGateway;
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
  const gateway = new InstamartHttpTestGateway();
  const instamartOrderingService = new InstamartOrderingService({
    gateway,
    confirmationService: new PendingActionConfirmationService(
      new InMemoryPendingActionStore(),
      clock,
      () => "instamart-confirmation-1"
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
      instamartOrderingService,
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

function envelope<TData>(data: TData): InstamartMcpToolEnvelope<TData> {
  return {
    success: true,
    data
  };
}
