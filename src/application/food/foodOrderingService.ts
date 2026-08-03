import { DomainError } from "../../domain/shared/errors.js";
import {
  FOOD_PAYMENT_METHOD,
  assertFoodCartTotalWithinCap,
  assertTrackingPollAllowed
} from "../../domain/food/policies.js";
import type { PendingActionId, SessionId, UserId } from "../../domain/users/identity.js";
import type { ConfirmationService } from "../conversation/confirmationService.js";
import { createFoodCartSnapshotHash, extractFoodCartTotalInr } from "./cartSnapshot.js";
import type {
  FoodCartItemInput,
  FoodMcpToolEnvelope,
  FoodOrderConfirmationRequest,
  FoodOrderPlacementResult,
  FoodRestaurantSummary
} from "./types.js";
import type { FoodMcpGateway } from "./foodMcpGateway.js";

export interface FoodOrderingServiceOptions {
  gateway: FoodMcpGateway;
  confirmationService: ConfirmationService;
  confirmationTtlSeconds?: number;
  now?: () => Date;
}

export interface FoodAccessInput {
  accessToken: string;
  correlationId?: string | undefined;
}

export interface SearchOpenFoodRestaurantsInput extends FoodAccessInput {
  addressId: string;
  query: string;
  offset?: number | undefined;
}

export interface SearchFoodMenuForSelectionInput extends FoodAccessInput {
  addressId: string;
  query: string;
  restaurantIdOfAddedItem?: string | undefined;
  vegOnly?: boolean | undefined;
  offset?: number | undefined;
}

export interface GetFoodRestaurantMenuForSelectionInput extends FoodAccessInput {
  addressId: string;
  restaurantId: string;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface AddFoodItemsAndReviewCartInput extends FoodAccessInput {
  addressId: string;
  restaurantId: string;
  restaurantName?: string | undefined;
  cartItems: readonly FoodCartItemInput[];
  currentRestaurantId?: string | undefined;
  acknowledgeRestaurantSwitch?: boolean | undefined;
}

export interface ApplyFoodCouponAndReviewCartInput extends FoodAccessInput {
  addressId: string;
  code: string;
}

export interface PrepareFoodOrderConfirmationInput extends FoodAccessInput {
  userId: UserId;
  sessionId: SessionId;
  addressId: string;
}

export interface PlaceConfirmedFoodOrderInput extends FoodAccessInput {
  userId: UserId;
  sessionId: SessionId;
  actionId: PendingActionId;
  addressId: string;
  snapshotHash: string;
}

export interface TrackFoodOrderStatusInput extends FoodAccessInput {
  userId: UserId;
  orderId?: string | undefined;
}

const DEFAULT_CONFIRMATION_TTL_SECONDS = 300;

export class FoodOrderingService {
  private readonly gateway: FoodMcpGateway;
  private readonly confirmationService: ConfirmationService;
  private readonly confirmationTtlSeconds: number;
  private readonly now: () => Date;
  private readonly trackingPolls = new Map<string, Date>();

  public constructor(options: FoodOrderingServiceOptions) {
    this.gateway = options.gateway;
    this.confirmationService = options.confirmationService;
    this.confirmationTtlSeconds =
      options.confirmationTtlSeconds ?? DEFAULT_CONFIRMATION_TTL_SECONDS;
    this.now = options.now ?? (() => new Date());
  }

  public async listAddresses(input: FoodAccessInput): Promise<FoodMcpToolEnvelope> {
    return this.gateway.getAddresses(input);
  }

  public async searchOpenRestaurants(input: SearchOpenFoodRestaurantsInput): Promise<{
    raw: FoodMcpToolEnvelope;
    openRestaurants: readonly FoodRestaurantSummary[];
  }> {
    const raw = await this.gateway.searchRestaurants(input);

    return {
      raw,
      openRestaurants: extractOpenRestaurants(raw.data)
    };
  }

  public async searchMenuForSelection(
    input: SearchFoodMenuForSelectionInput
  ): Promise<FoodMcpToolEnvelope> {
    return this.gateway.searchMenu(input);
  }

  public async getRestaurantMenuForSelection(
    input: GetFoodRestaurantMenuForSelectionInput
  ): Promise<FoodMcpToolEnvelope> {
    return this.gateway.getRestaurantMenu(input);
  }

  public async addItemsAndReviewCart(input: AddFoodItemsAndReviewCartInput): Promise<{
    update: FoodMcpToolEnvelope;
    cart: FoodMcpToolEnvelope;
  }> {
    if (
      input.currentRestaurantId &&
      input.currentRestaurantId !== input.restaurantId &&
      !input.acknowledgeRestaurantSwitch
    ) {
      throw new DomainError({
        code: "FOOD_RESTAURANT_SWITCH_REQUIRES_ACK",
        category: "safety",
        message:
          "Food carts are tied to one restaurant. Ask the user before switching restaurants.",
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    const update = await this.gateway.updateCart(input);
    const cartInput = {
      accessToken: input.accessToken,
      addressId: input.addressId,
      correlationId: input.correlationId
    };

    if (input.restaurantName) {
      Object.assign(cartInput, { restaurantName: input.restaurantName });
    }

    return {
      update,
      cart: await this.gateway.getCart(cartInput)
    };
  }

  public async fetchCoupons(input: FoodAccessInput): Promise<FoodMcpToolEnvelope> {
    return this.gateway.fetchCoupons(input);
  }

  public async applyCouponAndReviewCart(input: ApplyFoodCouponAndReviewCartInput): Promise<{
    coupon: FoodMcpToolEnvelope;
    cart: FoodMcpToolEnvelope;
  }> {
    return {
      coupon: await this.gateway.applyCoupon(input),
      cart: await this.gateway.getCart({
        accessToken: input.accessToken,
        addressId: input.addressId,
        correlationId: input.correlationId
      })
    };
  }

  public async prepareOrderConfirmation(
    input: PrepareFoodOrderConfirmationInput
  ): Promise<FoodOrderConfirmationRequest> {
    const cart = await this.gateway.getCart({
      accessToken: input.accessToken,
      addressId: input.addressId,
      correlationId: input.correlationId
    });
    const cartTotalInr = extractFoodCartTotalInr(cart.data);

    assertFoodCartTotalWithinCap(cartTotalInr);

    const snapshotHash = createFoodCartSnapshotHash(cart.data);
    const pendingAction = await this.confirmationService.requestConfirmation({
      userId: input.userId,
      sessionId: input.sessionId,
      domain: "food",
      actionType: "place_food_order",
      snapshotHash,
      payload: {
        cartTotalInr,
        paymentMethod: FOOD_PAYMENT_METHOD
      },
      ttlSeconds: this.confirmationTtlSeconds
    });

    return {
      userId: input.userId,
      sessionId: input.sessionId,
      actionId: pendingAction.id,
      snapshotHash,
      cart,
      cartTotalInr: cartTotalInr ?? 0,
      expiresAt: pendingAction.expiresAt
    };
  }

  public async placeConfirmedOrder(
    input: PlaceConfirmedFoodOrderInput
  ): Promise<FoodOrderPlacementResult> {
    const cart = await this.gateway.getCart({
      accessToken: input.accessToken,
      addressId: input.addressId,
      correlationId: input.correlationId
    });
    const cartTotalInr = extractFoodCartTotalInr(cart.data);
    const snapshotHash = createFoodCartSnapshotHash(cart.data);

    assertFoodCartTotalWithinCap(cartTotalInr);

    if (snapshotHash !== input.snapshotHash) {
      throw new DomainError({
        code: "FOOD_CART_SNAPSHOT_CHANGED",
        category: "safety",
        message: "Food cart changed after confirmation. Ask the user to review and confirm again.",
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    await this.confirmationService.consumeConfirmation({
      actionId: input.actionId,
      userId: input.userId,
      sessionId: input.sessionId,
      domain: "food",
      actionType: "place_food_order",
      snapshotHash
    });

    try {
      const order = await this.gateway.placeOrder({
        accessToken: input.accessToken,
        paymentMethod: FOOD_PAYMENT_METHOD,
        confirmationAccepted: true,
        correlationId: input.correlationId
      });
      const orderId = extractOrderId(order.data);
      const tracking = orderId
        ? await this.gateway.trackOrder({
            accessToken: input.accessToken,
            orderId,
            correlationId: input.correlationId
          })
        : undefined;

      return {
        status: "placed",
        order,
        tracking
      };
    } catch (error) {
      if (error instanceof DomainError && error.category === "external_service") {
        return {
          status: "uncertain",
          safeError:
            "Food order placement failed after confirmation. Checked recent Food orders before any retry.",
          recoveryOrders: await this.gateway.getOrders({
            accessToken: input.accessToken,
            correlationId: input.correlationId
          })
        };
      }

      throw error;
    }
  }

  public async trackOrderStatus(input: TrackFoodOrderStatusInput): Promise<FoodMcpToolEnvelope> {
    const pollKey = `${input.userId}:${input.orderId ?? "active"}`;
    const now = this.now();

    assertTrackingPollAllowed(this.trackingPolls.get(pollKey), now);
    this.trackingPolls.set(pollKey, now);

    return this.gateway.trackOrder({
      accessToken: input.accessToken,
      orderId: input.orderId,
      correlationId: input.correlationId
    });
  }
}

export function extractOpenRestaurants(data: unknown): readonly FoodRestaurantSummary[] {
  return extractObjects(data)
    .map((item) => toRestaurantSummary(item))
    .filter((item): item is FoodRestaurantSummary => Boolean(item))
    .filter((item) => item.availabilityStatus === "OPEN");
}

function extractObjects(value: unknown): readonly Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => extractObjects(item));
  }

  if (!value || typeof value !== "object") {
    return [];
  }

  const record = value as Record<string, unknown>;
  const direct = hasString(record, "id") || hasString(record, "restaurantId") ? [record] : [];

  return [
    ...direct,
    ...Object.values(record).flatMap((item) =>
      Array.isArray(item) || (item && typeof item === "object") ? extractObjects(item) : []
    )
  ];
}

function toRestaurantSummary(record: Record<string, unknown>): FoodRestaurantSummary | undefined {
  const id = readString(record.id ?? record.restaurantId);
  const name = readString(record.name ?? record.restaurantName);

  if (!id || !name) {
    return undefined;
  }

  return {
    id,
    name,
    availabilityStatus: readString(record.availabilityStatus),
    raw: record
  };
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

function hasString(record: Record<string, unknown>, key: string): boolean {
  return typeof record[key] === "string" && record[key].length > 0;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
