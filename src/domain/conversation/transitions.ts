import type { DestructiveActionType } from "../confirmation/actions.js";
import { DomainError } from "../shared/errors.js";
import type { CommerceDomain } from "../shared/domain.js";
import type { PendingActionId } from "../users/identity.js";
import type { ConversationState } from "./states.js";

export interface TransitionAuthorization {
  confirmationId: PendingActionId;
  confirmed: boolean;
  domain: CommerceDomain;
  actionType: DestructiveActionType;
  expiresAt: Date;
}

export interface TransitionRequest {
  from: ConversationState;
  to: ConversationState;
  now: Date;
  authorization?: TransitionAuthorization;
}

export type TransitionRejectionReason =
  | "transition_not_allowed"
  | "confirmation_required"
  | "confirmation_not_accepted"
  | "confirmation_expired"
  | "confirmation_domain_mismatch"
  | "confirmation_action_mismatch";

export type TransitionValidationResult =
  { allowed: true } | { allowed: false; reason: TransitionRejectionReason; message: string };

const ALLOWED_NEXT_STATES = {
  NEW_USER: ["AUTH_REQUIRED", "READY", "EXPIRED"],
  AUTH_REQUIRED: ["AUTH_IN_PROGRESS", "READY", "EXPIRED"],
  AUTH_IN_PROGRESS: ["READY", "ERROR_RECOVERY", "EXPIRED"],
  READY: [
    "FOOD_AWAITING_ADDRESS",
    "IM_AWAITING_ADDRESS",
    "DINEOUT_AWAITING_LOCATION",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  ERROR_RECOVERY: ["READY", "EXPIRED"],
  EXPIRED: ["AUTH_REQUIRED", "READY"],

  FOOD_AWAITING_ADDRESS: ["FOOD_AWAITING_RESTAURANT", "ERROR_RECOVERY", "EXPIRED"],
  FOOD_AWAITING_RESTAURANT: ["FOOD_AWAITING_MENU_ITEM", "ERROR_RECOVERY", "EXPIRED"],
  FOOD_AWAITING_MENU_ITEM: [
    "FOOD_AWAITING_VARIANT",
    "FOOD_CART_REVIEW",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  FOOD_AWAITING_VARIANT: ["FOOD_CART_REVIEW", "ERROR_RECOVERY", "EXPIRED"],
  FOOD_CART_REVIEW: [
    "FOOD_AWAITING_MENU_ITEM",
    "FOOD_AWAITING_CONFIRMATION",
    "READY",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  FOOD_AWAITING_CONFIRMATION: [
    "FOOD_CART_REVIEW",
    "FOOD_ORDER_PROCESSING",
    "READY",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  FOOD_ORDER_PROCESSING: ["FOOD_TRACKING", "ERROR_RECOVERY", "EXPIRED"],
  FOOD_TRACKING: ["READY", "ERROR_RECOVERY", "EXPIRED"],

  IM_AWAITING_ADDRESS: ["IM_AWAITING_PRODUCT", "ERROR_RECOVERY", "EXPIRED"],
  IM_AWAITING_PRODUCT: ["IM_AWAITING_VARIANT", "IM_CART_REVIEW", "ERROR_RECOVERY", "EXPIRED"],
  IM_AWAITING_VARIANT: ["IM_CART_REVIEW", "ERROR_RECOVERY", "EXPIRED"],
  IM_CART_REVIEW: [
    "IM_AWAITING_PRODUCT",
    "IM_AWAITING_CONFIRMATION",
    "READY",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  IM_AWAITING_CONFIRMATION: [
    "IM_CART_REVIEW",
    "IM_CHECKOUT_PROCESSING",
    "READY",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  IM_CHECKOUT_PROCESSING: ["IM_TRACKING", "ERROR_RECOVERY", "EXPIRED"],
  IM_TRACKING: ["READY", "ERROR_RECOVERY", "EXPIRED"],

  DINEOUT_AWAITING_LOCATION: ["DINEOUT_AWAITING_RESTAURANT", "ERROR_RECOVERY", "EXPIRED"],
  DINEOUT_AWAITING_RESTAURANT: [
    "DINEOUT_AWAITING_DATE",
    "DINEOUT_AWAITING_SLOT",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  DINEOUT_AWAITING_DATE: [
    "DINEOUT_AWAITING_GUEST_COUNT",
    "DINEOUT_AWAITING_SLOT",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  DINEOUT_AWAITING_GUEST_COUNT: ["DINEOUT_AWAITING_SLOT", "ERROR_RECOVERY", "EXPIRED"],
  DINEOUT_AWAITING_SLOT: ["DINEOUT_AWAITING_CONFIRMATION", "ERROR_RECOVERY", "EXPIRED"],
  DINEOUT_AWAITING_CONFIRMATION: [
    "DINEOUT_AWAITING_SLOT",
    "DINEOUT_BOOKING_PROCESSING",
    "READY",
    "ERROR_RECOVERY",
    "EXPIRED"
  ],
  DINEOUT_BOOKING_PROCESSING: ["DINEOUT_BOOKING_CONFIRMED", "ERROR_RECOVERY", "EXPIRED"],
  DINEOUT_BOOKING_CONFIRMED: ["READY", "ERROR_RECOVERY", "EXPIRED"]
} satisfies Record<ConversationState, readonly ConversationState[]>;

const DESTRUCTIVE_TRANSITIONS = new Map<
  string,
  { readonly domain: CommerceDomain; readonly actionType: DestructiveActionType }
>([
  [
    "FOOD_AWAITING_CONFIRMATION->FOOD_ORDER_PROCESSING",
    { domain: "food", actionType: "place_food_order" }
  ],
  [
    "IM_AWAITING_CONFIRMATION->IM_CHECKOUT_PROCESSING",
    { domain: "instamart", actionType: "checkout" }
  ],
  [
    "DINEOUT_AWAITING_CONFIRMATION->DINEOUT_BOOKING_PROCESSING",
    { domain: "dineout", actionType: "book_table" }
  ]
]);

export function getAllowedNextStates(state: ConversationState): readonly ConversationState[] {
  return ALLOWED_NEXT_STATES[state];
}

export function validateTransition(request: TransitionRequest): TransitionValidationResult {
  if (request.from === request.to) {
    return { allowed: true };
  }

  if (!(ALLOWED_NEXT_STATES[request.from] as readonly ConversationState[]).includes(request.to)) {
    return {
      allowed: false,
      reason: "transition_not_allowed",
      message: `Cannot transition from ${request.from} to ${request.to}.`
    };
  }

  const destructiveTransition = DESTRUCTIVE_TRANSITIONS.get(`${request.from}->${request.to}`);

  if (!destructiveTransition) {
    return { allowed: true };
  }

  if (!request.authorization) {
    return {
      allowed: false,
      reason: "confirmation_required",
      message: `Transition from ${request.from} to ${request.to} requires explicit confirmation.`
    };
  }

  if (!request.authorization.confirmed) {
    return {
      allowed: false,
      reason: "confirmation_not_accepted",
      message: "Confirmation has not been accepted."
    };
  }

  if (request.authorization.expiresAt.getTime() <= request.now.getTime()) {
    return {
      allowed: false,
      reason: "confirmation_expired",
      message: "Confirmation has expired."
    };
  }

  if (request.authorization.domain !== destructiveTransition.domain) {
    return {
      allowed: false,
      reason: "confirmation_domain_mismatch",
      message: `Confirmation for ${request.authorization.domain} cannot authorize ${destructiveTransition.domain}.`
    };
  }

  if (request.authorization.actionType !== destructiveTransition.actionType) {
    return {
      allowed: false,
      reason: "confirmation_action_mismatch",
      message: `Confirmation for ${request.authorization.actionType} cannot authorize ${destructiveTransition.actionType}.`
    };
  }

  return { allowed: true };
}

export function assertTransitionAllowed(request: TransitionRequest): void {
  const validation = validateTransition(request);

  if (!validation.allowed) {
    throw new DomainError({
      code: "CONVERSATION_TRANSITION_REJECTED",
      category: "safety",
      message: validation.message,
      severity: "warn",
      correlationId: undefined
    });
  }
}
