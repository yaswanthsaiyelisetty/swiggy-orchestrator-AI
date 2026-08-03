import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PendingActionConfirmationService } from "../../../src/application/conversation/confirmationService.js";
import {
  InstamartOrderingService,
  createInstamartCartSnapshotHash,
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
import { DomainError } from "../../../src/domain/shared/errors.js";
import { createSessionId, createUserId } from "../../../src/domain/users/identity.js";
import { InMemoryPendingActionStore } from "../../../src/infrastructure/persistence/memory/inMemoryPendingActionStore.js";
import { FixedClock } from "../../support/fixedClock.js";

describe("InstamartOrderingService", () => {
  it("updates Instamart cart and refreshes the authoritative cart", async () => {
    const gateway = new FakeInstamartGateway();
    const service = createService(gateway);

    const result = await service.updateCartAndReview({
      accessToken: "token",
      selectedAddressId: "address-1",
      items: [{ spinId: "spin-1", quantity: 2 }]
    });

    assert.equal(result.update.success, true);
    assert.equal((result.cart.data as { bill?: { grandTotal?: number } }).bill?.grandTotal, 249);
    assert.deepEqual(
      gateway.calls.map((call) => call.tool),
      ["updateCart", "getCart"]
    );
  });

  it("requires acknowledgement before switching Instamart addresses or clearing cart", async () => {
    const service = createService(new FakeInstamartGateway());

    await assert.rejects(
      () =>
        service.updateCartAndReview({
          accessToken: "token",
          selectedAddressId: "address-2",
          currentAddressId: "address-1",
          items: [{ spinId: "spin-1", quantity: 1 }]
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_ADDRESS_SWITCH_REQUIRES_ACK"
    );

    await assert.rejects(
      () =>
        service.clearCartAndReview({
          accessToken: "token"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_CLEAR_CART_REQUIRES_ACK"
    );
  });

  it("applies Instamart coupons and refreshes the authoritative cart", async () => {
    const gateway = new FakeInstamartGateway();
    const service = createService(gateway);

    const result = await service.applyCouponAndReviewCart({
      accessToken: "token",
      addressId: "address-1",
      couponCode: "SAVE100"
    });

    assert.equal(result.coupon.success, true);
    assert.deepEqual(
      gateway.calls.map((call) => call.tool),
      ["applyCoupon", "getCart"]
    );
  });

  it("prepares checkout confirmation only when cart and Cash payment are valid", async () => {
    const gateway = new FakeInstamartGateway();
    const service = createService(gateway, "confirmation-1");

    const confirmation = await service.prepareCheckoutConfirmation({
      accessToken: "token",
      userId: createUserId("user-1"),
      sessionId: createSessionId("session-1"),
      addressId: "address-1"
    });

    assert.equal(confirmation.actionId, "confirmation-1");
    assert.equal(confirmation.cartTotalInr, 249);
    assert.equal(confirmation.paymentMethod, "Cash");
    assert.equal(confirmation.snapshotHash, createInstamartCartSnapshotHash(gateway.cart.data));
    assert.deepEqual(confirmation.availablePaymentMethods, ["Cash", "Cash on Delivery"]);
  });

  it("blocks checkout confirmation for minimum, cap, and payment violations", async () => {
    const underMinimum = new FakeInstamartGateway();
    underMinimum.cart = envelope({ bill: { grandTotal: 98 } });
    const overCap = new FakeInstamartGateway();
    overCap.cart = envelope({ bill: { grandTotal: 1_001 } });
    const noCash = new FakeInstamartGateway();
    noCash.paymentOptions = envelope({ allMethods: [{ label: "UPI" }] });

    await assert.rejects(
      () =>
        createService(underMinimum).prepareCheckoutConfirmation({
          accessToken: "token",
          userId: createUserId("user-1"),
          sessionId: createSessionId("session-1"),
          addressId: "address-1"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_MIN_ORDER_NOT_MET"
    );
    await assert.rejects(
      () =>
        createService(overCap).prepareCheckoutConfirmation({
          accessToken: "token",
          userId: createUserId("user-1"),
          sessionId: createSessionId("session-1"),
          addressId: "address-1"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_CART_LIMIT_EXCEEDED"
    );
    await assert.rejects(
      () =>
        createService(noCash).prepareCheckoutConfirmation({
          accessToken: "token",
          userId: createUserId("user-1"),
          sessionId: createSessionId("session-1"),
          addressId: "address-1"
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_CASH_PAYMENT_UNAVAILABLE"
    );
  });

  it("places confirmed Cash checkout and starts tracking when coordinates are provided", async () => {
    const gateway = new FakeInstamartGateway();
    const service = createService(gateway, "confirmation-1");
    const confirmation = await service.prepareCheckoutConfirmation({
      accessToken: "token",
      userId: createUserId("user-1"),
      sessionId: createSessionId("session-1"),
      addressId: "address-1"
    });

    const placed = await service.placeConfirmedCheckout({
      accessToken: "token",
      userId: confirmation.userId,
      sessionId: confirmation.sessionId,
      actionId: confirmation.actionId,
      addressId: "address-1",
      snapshotHash: confirmation.snapshotHash,
      lat: 12.9716,
      lng: 77.5946
    });

    assert.equal(placed.status, "placed");
    assert.deepEqual(
      gateway.calls.map((call) => call.tool),
      ["getCart", "getPaymentOptions", "getCart", "getPaymentOptions", "checkout", "trackOrder"]
    );
    assert.equal(gateway.checkoutInputs[0]?.paymentMethod, "Cash");

    await assert.rejects(
      () =>
        service.placeConfirmedCheckout({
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

  it("checks recent orders instead of blind retrying uncertain checkout", async () => {
    const gateway = new FakeInstamartGateway();
    gateway.checkoutError = new DomainError({
      code: "SWIGGY_MCP_HTTP_ERROR",
      category: "external_service",
      message: "upstream failed",
      severity: "warn",
      correlationId: undefined
    });
    const service = createService(gateway, "confirmation-1");
    const confirmation = await service.prepareCheckoutConfirmation({
      accessToken: "token",
      userId: createUserId("user-1"),
      sessionId: createSessionId("session-1"),
      addressId: "address-1"
    });

    const result = await service.placeConfirmedCheckout({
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
      ["getCart", "getPaymentOptions", "getCart", "getPaymentOptions", "checkout", "getOrders"]
    );
  });

  it("throttles Instamart tracking calls", async () => {
    const clock = new FixedClock(new Date("2026-08-03T10:00:00.000Z"));
    const gateway = new FakeInstamartGateway();
    const service = createService(gateway, "confirmation-1", clock);

    await service.trackOrderStatus({
      accessToken: "token",
      userId: createUserId("user-1"),
      orderId: "order-1",
      lat: 12.9716,
      lng: 77.5946
    });

    await assert.rejects(
      () =>
        service.trackOrderStatus({
          accessToken: "token",
          userId: createUserId("user-1"),
          orderId: "order-1",
          lat: 12.9716,
          lng: 77.5946
        }),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_TRACKING_POLL_TOO_FAST"
    );
  });
});

interface FakeCall {
  tool: string;
  input: unknown;
}

class FakeInstamartGateway implements InstamartMcpGateway {
  public calls: FakeCall[] = [];
  public checkoutInputs: CheckoutInstamartInput[] = [];
  public cart: InstamartMcpToolEnvelope<{ bill: { grandTotal: number } }> = envelope({
    bill: { grandTotal: 249 }
  });
  public paymentOptions: InstamartMcpToolEnvelope = envelope({
    cod: { paymentMethod: "Cash", label: "Cash on Delivery" }
  });
  public checkoutError: Error | undefined;

  public async getAddresses(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "getAddresses", input });
    return envelope({ addresses: [{ id: "address-1" }] });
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
    return envelope({ products: [] });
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
    return this.cart;
  }

  public async clearCart(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "clearCart", input });
    return envelope({ cleared: true });
  }

  public async listCoupons(input: ListInstamartCouponsInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "listCoupons", input });
    return envelope({ availableCoupons: [] });
  }

  public async applyCoupon(input: unknown): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "applyCoupon", input });
    return envelope({ applied: true });
  }

  public async getPaymentOptions(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "getPaymentOptions", input });
    return this.paymentOptions;
  }

  public async checkout(input: CheckoutInstamartInput): Promise<InstamartMcpToolEnvelope> {
    this.calls.push({ tool: "checkout", input });
    this.checkoutInputs.push(input);

    if (this.checkoutError) {
      throw this.checkoutError;
    }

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

function createService(
  gateway: FakeInstamartGateway,
  confirmationId = "confirmation-1",
  clock = new FixedClock(new Date("2026-08-03T10:00:00.000Z"))
): InstamartOrderingService {
  return new InstamartOrderingService({
    gateway,
    confirmationService: new PendingActionConfirmationService(
      new InMemoryPendingActionStore(),
      clock,
      () => confirmationId
    ),
    now: () => clock.now()
  });
}

function envelope<TData>(data: TData): InstamartMcpToolEnvelope<TData> {
  return {
    success: true,
    data
  };
}
