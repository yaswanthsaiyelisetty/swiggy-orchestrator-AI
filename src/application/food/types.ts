import type { PendingActionId, SessionId, UserId } from "../../domain/users/identity.js";

export interface FoodMcpToolEnvelope<TData = unknown> {
  success: boolean;
  data?: TData;
  message?: string;
  error?: {
    message?: string;
  };
}

export interface FoodAddress {
  id: string;
  label: string | undefined;
  raw: unknown;
}

export interface FoodRestaurantSummary {
  id: string;
  name: string;
  availabilityStatus: string | undefined;
  raw: unknown;
}

export interface FoodCartItemInput {
  itemId: string;
  quantity: number;
  variations?: unknown | undefined;
  variants?: unknown | undefined;
  variantsV2?: unknown | undefined;
  addons?: unknown | undefined;
}

export interface FoodOrderConfirmationRequest {
  userId: UserId;
  sessionId: SessionId;
  actionId: PendingActionId;
  snapshotHash: string;
  cart: FoodMcpToolEnvelope;
  cartTotalInr: number;
  expiresAt: Date;
}

export type FoodOrderPlacementResult =
  | {
      status: "placed";
      order: FoodMcpToolEnvelope;
      tracking: FoodMcpToolEnvelope | undefined;
    }
  | {
      status: "uncertain";
      safeError: string;
      recoveryOrders: FoodMcpToolEnvelope | undefined;
    };
