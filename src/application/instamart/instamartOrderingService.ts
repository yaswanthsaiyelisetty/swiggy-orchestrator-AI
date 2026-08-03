import {
  INSTAMART_PAYMENT_METHOD,
  assertInstamartCartTotalCheckoutable,
  assertInstamartCashPaymentAvailable,
  assertInstamartTrackingPollAllowed
} from "../../domain/instamart/policies.js";
import { DomainError } from "../../domain/shared/errors.js";
import type { PendingActionId, SessionId, UserId } from "../../domain/users/identity.js";
import type { ConfirmationService } from "../conversation/confirmationService.js";
import {
  createInstamartCartSnapshotHash,
  extractInstamartCartTotalInr,
  extractInstamartPaymentMethodLabels,
  instamartCashPaymentAvailable
} from "./cartSnapshot.js";
import type {
  ApplyInstamartCouponInput,
  CreateInstamartAddressInput,
  InstamartGatewayInput,
  InstamartMcpGateway,
  ListInstamartCouponsInput,
  ListInstamartGoToItemsInput,
  ListInstamartOrdersInput,
  SearchInstamartProductsInput,
  TrackInstamartOrderInput
} from "./instamartMcpGateway.js";
import type {
  InstamartCartItemInput,
  InstamartCheckoutConfirmationRequest,
  InstamartCheckoutResult,
  InstamartMcpToolEnvelope
} from "./types.js";

export interface InstamartOrderingServiceOptions {
  gateway: InstamartMcpGateway;
  confirmationService: ConfirmationService;
  confirmationTtlSeconds?: number;
  now?: () => Date;
}

export interface DeleteInstamartAddressWithConsentInput extends InstamartGatewayInput {
  addressId: string;
  acknowledgeDeleteAddress?: boolean | undefined;
}

export interface UpdateInstamartCartAndReviewInput extends InstamartGatewayInput {
  selectedAddressId: string;
  items: readonly InstamartCartItemInput[];
  currentAddressId?: string | undefined;
  acknowledgeAddressSwitch?: boolean | undefined;
}

export interface ClearInstamartCartAndReviewInput extends InstamartGatewayInput {
  acknowledgeClearCart?: boolean | undefined;
}

export interface PrepareInstamartCheckoutConfirmationInput extends InstamartGatewayInput {
  userId: UserId;
  sessionId: SessionId;
  addressId: string;
}

export interface PlaceConfirmedInstamartCheckoutInput extends InstamartGatewayInput {
  userId: UserId;
  sessionId: SessionId;
  actionId: PendingActionId;
  addressId: string;
  snapshotHash: string;
  lat?: number | undefined;
  lng?: number | undefined;
}

const DEFAULT_CONFIRMATION_TTL_SECONDS = 300;

export class InstamartOrderingService {
  private readonly gateway: InstamartMcpGateway;
  private readonly confirmationService: ConfirmationService;
  private readonly confirmationTtlSeconds: number;
  private readonly now: () => Date;
  private readonly trackingPolls = new Map<string, Date>();

  public constructor(options: InstamartOrderingServiceOptions) {
    this.gateway = options.gateway;
    this.confirmationService = options.confirmationService;
    this.confirmationTtlSeconds =
      options.confirmationTtlSeconds ?? DEFAULT_CONFIRMATION_TTL_SECONDS;
    this.now = options.now ?? (() => new Date());
  }

  public async listAddresses(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    return this.gateway.getAddresses(input);
  }

  public async createAddress(
    input: CreateInstamartAddressInput
  ): Promise<InstamartMcpToolEnvelope> {
    return this.gateway.createAddress(input);
  }

  public async deleteAddressWithConsent(
    input: DeleteInstamartAddressWithConsentInput
  ): Promise<InstamartMcpToolEnvelope> {
    if (!input.acknowledgeDeleteAddress) {
      throw new DomainError({
        code: "INSTAMART_DELETE_ADDRESS_REQUIRES_ACK",
        category: "safety",
        message: "Deleting a saved address is permanent. Ask the user to confirm first.",
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    return this.gateway.deleteAddress(input);
  }

  public async searchProducts(
    input: SearchInstamartProductsInput
  ): Promise<InstamartMcpToolEnvelope> {
    return this.gateway.searchProducts(input);
  }

  public async listGoToItems(
    input: ListInstamartGoToItemsInput
  ): Promise<InstamartMcpToolEnvelope> {
    return this.gateway.listGoToItems(input);
  }

  public async updateCartAndReview(input: UpdateInstamartCartAndReviewInput): Promise<{
    update: InstamartMcpToolEnvelope;
    cart: InstamartMcpToolEnvelope;
  }> {
    if (
      input.currentAddressId &&
      input.currentAddressId !== input.selectedAddressId &&
      !input.acknowledgeAddressSwitch
    ) {
      throw new DomainError({
        code: "INSTAMART_ADDRESS_SWITCH_REQUIRES_ACK",
        category: "safety",
        message: "Instamart carts are address-sensitive. Ask the user before switching addresses.",
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    return {
      update: await this.gateway.updateCart(input),
      cart: await this.gateway.getCart(input)
    };
  }

  public async clearCartAndReview(input: ClearInstamartCartAndReviewInput): Promise<{
    clear: InstamartMcpToolEnvelope;
    cart: InstamartMcpToolEnvelope;
  }> {
    if (!input.acknowledgeClearCart) {
      throw new DomainError({
        code: "INSTAMART_CLEAR_CART_REQUIRES_ACK",
        category: "safety",
        message: "Clearing the Instamart cart removes all items. Ask the user to confirm first.",
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    return {
      clear: await this.gateway.clearCart(input),
      cart: await this.gateway.getCart(input)
    };
  }

  public async listCoupons(input: ListInstamartCouponsInput): Promise<InstamartMcpToolEnvelope> {
    return this.gateway.listCoupons(input);
  }

  public async applyCouponAndReviewCart(input: ApplyInstamartCouponInput): Promise<{
    coupon: InstamartMcpToolEnvelope;
    cart: InstamartMcpToolEnvelope;
  }> {
    return {
      coupon: await this.gateway.applyCoupon(input),
      cart: await this.gateway.getCart(input)
    };
  }

  public async getPaymentOptions(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    return this.gateway.getPaymentOptions(input);
  }

  public async prepareCheckoutConfirmation(
    input: PrepareInstamartCheckoutConfirmationInput
  ): Promise<InstamartCheckoutConfirmationRequest> {
    const cart = await this.gateway.getCart(input);
    const cartTotalInr = extractInstamartCartTotalInr(cart.data);

    assertInstamartCartTotalCheckoutable(cartTotalInr, input.correlationId);

    const paymentOptions = await this.gateway.getPaymentOptions(input);
    const availablePaymentMethods = extractInstamartPaymentMethodLabels(paymentOptions.data);

    assertInstamartCashPaymentAvailable(
      instamartCashPaymentAvailable(paymentOptions.data),
      input.correlationId
    );

    const snapshotHash = createInstamartCartSnapshotHash(cart.data);
    const pendingAction = await this.confirmationService.requestConfirmation({
      userId: input.userId,
      sessionId: input.sessionId,
      domain: "instamart",
      actionType: "checkout",
      snapshotHash,
      payload: {
        addressId: input.addressId,
        cartTotalInr,
        paymentMethod: INSTAMART_PAYMENT_METHOD,
        availablePaymentMethods
      },
      ttlSeconds: this.confirmationTtlSeconds
    });

    return {
      userId: input.userId,
      sessionId: input.sessionId,
      actionId: pendingAction.id,
      snapshotHash,
      cart,
      paymentOptions,
      availablePaymentMethods,
      cartTotalInr,
      paymentMethod: INSTAMART_PAYMENT_METHOD,
      expiresAt: pendingAction.expiresAt
    };
  }

  public async placeConfirmedCheckout(
    input: PlaceConfirmedInstamartCheckoutInput
  ): Promise<InstamartCheckoutResult> {
    const cart = await this.gateway.getCart(input);
    const cartTotalInr = extractInstamartCartTotalInr(cart.data);
    const snapshotHash = createInstamartCartSnapshotHash(cart.data);

    assertInstamartCartTotalCheckoutable(cartTotalInr, input.correlationId);

    if (snapshotHash !== input.snapshotHash) {
      throw new DomainError({
        code: "INSTAMART_CART_SNAPSHOT_CHANGED",
        category: "safety",
        message:
          "Instamart cart changed after confirmation. Ask the user to review and confirm again.",
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    const paymentOptions = await this.gateway.getPaymentOptions(input);

    assertInstamartCashPaymentAvailable(
      instamartCashPaymentAvailable(paymentOptions.data),
      input.correlationId
    );

    await this.confirmationService.consumeConfirmation({
      actionId: input.actionId,
      userId: input.userId,
      sessionId: input.sessionId,
      domain: "instamart",
      actionType: "checkout",
      snapshotHash
    });

    try {
      const checkout = await this.gateway.checkout({
        accessToken: input.accessToken,
        addressId: input.addressId,
        paymentMethod: INSTAMART_PAYMENT_METHOD,
        confirmationAccepted: true,
        correlationId: input.correlationId
      });
      const orderId = extractOrderId(checkout.data);
      const tracking =
        orderId && input.lat !== undefined && input.lng !== undefined
          ? await this.gateway.trackOrder({
              accessToken: input.accessToken,
              orderId,
              lat: input.lat,
              lng: input.lng,
              correlationId: input.correlationId
            })
          : undefined;

      return {
        status: "placed",
        checkout,
        tracking
      };
    } catch (error) {
      if (error instanceof DomainError && error.category === "external_service") {
        return {
          status: "uncertain",
          safeError:
            "Instamart checkout failed after confirmation. Checked recent Instamart orders before any retry.",
          recoveryOrders: await this.gateway.getOrders({
            accessToken: input.accessToken,
            count: 5,
            correlationId: input.correlationId
          })
        };
      }

      throw error;
    }
  }

  public async listOrders(input: ListInstamartOrdersInput): Promise<InstamartMcpToolEnvelope> {
    return this.gateway.getOrders(input);
  }

  public async trackOrderStatus(
    input: TrackInstamartOrderInput & { userId: UserId }
  ): Promise<InstamartMcpToolEnvelope> {
    const pollKey = `${input.userId}:${input.orderId}`;
    const now = this.now();

    assertInstamartTrackingPollAllowed(this.trackingPolls.get(pollKey), now, input.correlationId);
    this.trackingPolls.set(pollKey, now);

    return this.gateway.trackOrder(input);
  }
}

function extractOrderId(data: unknown): string | undefined {
  if (!data || typeof data !== "object") {
    return undefined;
  }

  const record = data as Record<string, unknown>;
  const direct = readString(record.orderId ?? record.id);

  if (direct) {
    return direct;
  }

  for (const value of Object.values(record)) {
    const nested = extractOrderId(value);

    if (nested) {
      return nested;
    }
  }

  return undefined;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
