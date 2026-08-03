import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PendingActionConfirmationService } from "../../../src/application/conversation/confirmationService.js";
import {
  FoodOrderingService,
  createFoodCartSnapshotHash,
  type FoodMcpGateway,
  type FoodMcpToolEnvelope
} from "../../../src/application/food/index.js";
import { DomainError } from "../../../src/domain/shared/errors.js";
import {
  createPendingActionId,
  createSessionId,
  createUserId
} from "../../../src/domain/users/identity.js";
import { InMemoryPendingActionStore } from "../../../src/infrastructure/persistence/memory/inMemoryPendingActionStore.js";
import { FixedClock } from "../../support/fixedClock.js";

describe("FoodOrderingService", () => {
  it("filters restaurant search results to OPEN restaurants", async () => {
    const gateway = new FakeFoodGateway();
    const service = createService(gateway);

    const result = await service.searchOpenRestaurants({
      accessToken: "token",
      addressId: "address-1",
      query: "biryani"
    });

    assert.deepEqual(
      result.openRestaurants.map((restaurant) => restaurant.name),
      ["Open Biryani House"]
    );
    assert.equal(gateway.calls[0]?.tool, "searchRestaurants");
  });

  it("updates Food cart and refreshes the authoritative cart", async () => {
    const gateway = new FakeFoodGateway();
    const service = createService(gateway);

    const result = await service.addItemsAndReviewCart({
      accessToken: "token",
      addressId: "address-1",
      restaurantId: "restaurant-1",
      restaurantName: "Open Biryani House",
      cartItems: [{ itemId: "item-1", quantity: 1 }]
    });

    assert.equal(result.update.success, true);
    assert.equal((result.cart.data as { bill?: { grandTotal?: number } }).bill?.grandTotal, 299);
    assert.deepEqual(
      gateway.calls.map((call) => call.tool),
      ["updateCart", "getCart"]
    );
  });

  it("fetches full restaurant menus for selection", async () => {
    const gateway = new FakeFoodGateway();
    const service = createService(gateway);

    const menu = await service.getRestaurantMenuForSelection({
      accessToken: "token",
      addressId: "address-1",
      restaurantId: "restaurant-1",
      page: 0,
      pageSize: 20
    });

    assert.equal(menu.success, true);
    assert.equal(gateway.calls[0]?.tool, "getRestaurantMenu");
  });

  it("applies Food coupons and refreshes the authoritative cart", async () => {
    const gateway = new FakeFoodGateway();
    const service = createService(gateway);

    const result = await service.applyCouponAndReviewCart({
      accessToken: "token",
      addressId: "address-1",
      code: "SAVE50"
    });

    assert.equal(result.coupon.success, true);
    assert.deepEqual(
      gateway.calls.map((call) => call.tool),
      ["applyCoupon", "getCart"]
    );
  });

  it("requires acknowledgement before switching restaurants", async () => {
    const service = createService(new FakeFoodGateway());

    await assert.rejects(
      () =>
        service.addItemsAndReviewCart({
          accessToken: "token",
          addressId: "address-1",
          restaurantId: "restaurant-2",
          currentRestaurantId: "restaurant-1",
          cartItems: [{ itemId: "item-1", quantity: 1 }]
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "FOOD_RESTAURANT_SWITCH_REQUIRES_ACK"
    );
  });

  it("prepares confirmation only when the Food cart total is within the cap", async () => {
    const gateway = new FakeFoodGateway();
    const service = createService(gateway, "confirmation-1");

    const confirmation = await service.prepareOrderConfirmation({
      accessToken: "token",
      userId: createUserId("user-1"),
      sessionId: createSessionId("session-1"),
      addressId: "address-1"
    });

    assert.equal(confirmation.actionId, "confirmation-1");
    assert.equal(confirmation.cartTotalInr, 299);
    assert.equal(confirmation.snapshotHash, createFoodCartSnapshotHash(gateway.cart.data));
  });

  it("blocks Food order confirmation for over-cap carts", async () => {
    const gateway = new FakeFoodGateway();
    gateway.cart = envelope({ bill: { grandTotal: 1_001 } });
    const service = createService(gateway);

    await assert.rejects(
      () =>
        service.prepareOrderConfirmation({
          accessToken: "token",
          userId: createUserId("user-1"),
          sessionId: createSessionId("session-1"),
          addressId: "address-1"
        }),
      (error: unknown) => error instanceof DomainError && error.code === "FOOD_CART_LIMIT_EXCEEDED"
    );
  });

  it("places confirmed COD orders and starts tracking", async () => {
    const gateway = new FakeFoodGateway();
    const service = createService(gateway, "confirmation-1");
    const confirmation = await service.prepareOrderConfirmation({
      accessToken: "token",
      userId: createUserId("user-1"),
      sessionId: createSessionId("session-1"),
      addressId: "address-1"
    });

    const placed = await service.placeConfirmedOrder({
      accessToken: "token",
      userId: confirmation.userId,
      sessionId: confirmation.sessionId,
      actionId: confirmation.actionId,
      addressId: "address-1",
      snapshotHash: confirmation.snapshotHash
    });

    assert.equal(placed.status, "placed");
    assert.deepEqual(
      gateway.calls.map((call) => call.tool),
      ["getCart", "getCart", "placeOrder", "trackOrder"]
    );
    assert.equal(gateway.placeOrderInputs[0]?.paymentMethod, "COD");

    await assert.rejects(
      () =>
        service.placeConfirmedOrder({
          accessToken: "token",
          userId: confirmation.userId,
          sessionId: confirmation.sessionId,
          actionId: confirmation.actionId,
          addressId: "address-1",
          snapshotHash: confirmation.snapshotHash
        }),
      (error: unknown) => error instanceof DomainError && error.code === "CONFIRMATION_REJECTED"
    );
  });

  it("checks recent orders instead of blind retrying uncertain placement", async () => {
    const gateway = new FakeFoodGateway();
    gateway.placeOrderError = new DomainError({
      code: "SWIGGY_MCP_HTTP_ERROR",
      category: "external_service",
      message: "upstream failed",
      severity: "warn",
      correlationId: undefined
    });
    const service = createService(gateway, "confirmation-1");
    const confirmation = await service.prepareOrderConfirmation({
      accessToken: "token",
      userId: createUserId("user-1"),
      sessionId: createSessionId("session-1"),
      addressId: "address-1"
    });

    const result = await service.placeConfirmedOrder({
      accessToken: "token",
      userId: confirmation.userId,
      sessionId: confirmation.sessionId,
      actionId: confirmation.actionId,
      addressId: "address-1",
      snapshotHash: confirmation.snapshotHash
    });

    assert.equal(result.status, "uncertain");
    assert.deepEqual(
      gateway.calls.map((call) => call.tool),
      ["getCart", "getCart", "placeOrder", "getOrders"]
    );
  });

  it("throttles Food tracking calls", async () => {
    const clock = new FixedClock(new Date("2026-08-03T10:00:00.000Z"));
    const gateway = new FakeFoodGateway();
    const service = createService(gateway, "confirmation-1", clock);

    await service.trackOrderStatus({
      accessToken: "token",
      userId: createUserId("user-1"),
      orderId: "order-1"
    });

    await assert.rejects(
      () =>
        service.trackOrderStatus({
          accessToken: "token",
          userId: createUserId("user-1"),
          orderId: "order-1"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "FOOD_TRACKING_POLL_TOO_FAST"
    );
  });
});

interface FakeCall {
  tool: string;
  input: unknown;
}

class FakeFoodGateway implements FoodMcpGateway {
  public calls: FakeCall[] = [];
  public placeOrderInputs: { paymentMethod: string }[] = [];
  public cart: FoodMcpToolEnvelope<{ bill: { grandTotal: number } }> = envelope({
    bill: { grandTotal: 299 }
  });
  public placeOrderError: Error | undefined;

  public async getAddresses(): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getAddresses", input: {} });
    return envelope({ addresses: [{ id: "address-1" }] });
  }

  public async searchRestaurants(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "searchRestaurants", input });
    return envelope({
      restaurants: [
        {
          id: "restaurant-1",
          name: "Open Biryani House",
          availabilityStatus: "OPEN"
        },
        {
          id: "restaurant-2",
          name: "Closed Biryani House",
          availabilityStatus: "CLOSED"
        }
      ]
    });
  }

  public async searchMenu(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "searchMenu", input });
    return envelope({ items: [] });
  }

  public async getRestaurantMenu(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getRestaurantMenu", input });
    return envelope({ menu: [] });
  }

  public async updateCart(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "updateCart", input });
    return envelope({ updated: true });
  }

  public async getCart(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getCart", input });
    return this.cart;
  }

  public async fetchCoupons(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "fetchCoupons", input });
    return envelope({ coupons: [] });
  }

  public async applyCoupon(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "applyCoupon", input });
    return envelope({ applied: true });
  }

  public async placeOrder(input: { paymentMethod: string }): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "placeOrder", input });
    this.placeOrderInputs.push(input);

    if (this.placeOrderError) {
      throw this.placeOrderError;
    }

    return envelope({ orderId: "order-1" });
  }

  public async getOrders(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "getOrders", input });
    return envelope({ orders: [] });
  }

  public async trackOrder(input: unknown): Promise<FoodMcpToolEnvelope> {
    this.calls.push({ tool: "trackOrder", input });
    return envelope({ status: "confirmed" });
  }
}

function createService(
  gateway: FakeFoodGateway,
  confirmationId = "confirmation-1",
  clock = new FixedClock(new Date("2026-08-03T10:00:00.000Z"))
): FoodOrderingService {
  return new FoodOrderingService({
    gateway,
    confirmationService: new PendingActionConfirmationService(
      new InMemoryPendingActionStore(),
      clock,
      () => confirmationId
    ),
    now: () => clock.now()
  });
}

function envelope<TData>(data: TData): FoodMcpToolEnvelope<TData> {
  return {
    success: true,
    data
  };
}
