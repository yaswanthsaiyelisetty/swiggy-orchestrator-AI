import type { PendingActionId, SessionId, UserId } from "../../domain/users/identity.js";

export interface InstamartMcpToolEnvelope<TData = unknown> {
  success: boolean;
  data?: TData | undefined;
  message?: string | undefined;
  error?: unknown | undefined;
  _meta?: unknown | undefined;
}

export interface InstamartCartItemInput {
  spinId: string;
  quantity: number;
  skuId?: string | undefined;
  raw?: unknown | undefined;
}

export type InstamartAddressCategory = "HOME" | "WORK" | "OFFICE" | "FRIENDS_AND_FAMILY" | "OTHER";

export interface InstamartCreateAddressInputShape {
  fullAddress: string;
  addressLine: string;
  addressLine2: string;
  locality?: string | undefined;
  city: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  addressCategory: InstamartAddressCategory;
  addressTag?: string | undefined;
  userName: string;
  userPhone: string;
  receiverName?: string | undefined;
  receiverPhone?: string | undefined;
}

export interface InstamartCheckoutConfirmationRequest {
  userId: UserId;
  sessionId: SessionId;
  actionId: PendingActionId;
  snapshotHash: string;
  cart: InstamartMcpToolEnvelope;
  paymentOptions: InstamartMcpToolEnvelope;
  availablePaymentMethods: readonly string[];
  cartTotalInr: number;
  paymentMethod: "Cash";
  expiresAt: Date;
}

export type InstamartCheckoutResult =
  | {
      status: "placed";
      checkout: InstamartMcpToolEnvelope;
      tracking?: InstamartMcpToolEnvelope | undefined;
    }
  | {
      status: "uncertain";
      safeError: string;
      recoveryOrders: InstamartMcpToolEnvelope;
    };
