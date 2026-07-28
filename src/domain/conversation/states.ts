import type { CommerceDomain } from "../shared/domain.js";

export const SHARED_CONVERSATION_STATES = [
  "NEW_USER",
  "AUTH_REQUIRED",
  "AUTH_IN_PROGRESS",
  "READY",
  "ERROR_RECOVERY",
  "EXPIRED"
] as const;

export const FOOD_CONVERSATION_STATES = [
  "FOOD_AWAITING_ADDRESS",
  "FOOD_AWAITING_RESTAURANT",
  "FOOD_AWAITING_MENU_ITEM",
  "FOOD_AWAITING_VARIANT",
  "FOOD_CART_REVIEW",
  "FOOD_AWAITING_CONFIRMATION",
  "FOOD_ORDER_PROCESSING",
  "FOOD_TRACKING"
] as const;

export const INSTAMART_CONVERSATION_STATES = [
  "IM_AWAITING_ADDRESS",
  "IM_AWAITING_PRODUCT",
  "IM_AWAITING_VARIANT",
  "IM_CART_REVIEW",
  "IM_AWAITING_CONFIRMATION",
  "IM_CHECKOUT_PROCESSING",
  "IM_TRACKING"
] as const;

export const DINEOUT_CONVERSATION_STATES = [
  "DINEOUT_AWAITING_LOCATION",
  "DINEOUT_AWAITING_RESTAURANT",
  "DINEOUT_AWAITING_DATE",
  "DINEOUT_AWAITING_GUEST_COUNT",
  "DINEOUT_AWAITING_SLOT",
  "DINEOUT_AWAITING_CONFIRMATION",
  "DINEOUT_BOOKING_PROCESSING",
  "DINEOUT_BOOKING_CONFIRMED"
] as const;

export const CONVERSATION_STATES = [
  ...SHARED_CONVERSATION_STATES,
  ...FOOD_CONVERSATION_STATES,
  ...INSTAMART_CONVERSATION_STATES,
  ...DINEOUT_CONVERSATION_STATES
] as const;

export type SharedConversationState = (typeof SHARED_CONVERSATION_STATES)[number];
export type FoodConversationState = (typeof FOOD_CONVERSATION_STATES)[number];
export type InstamartConversationState = (typeof INSTAMART_CONVERSATION_STATES)[number];
export type DineoutConversationState = (typeof DINEOUT_CONVERSATION_STATES)[number];
export type ConversationState = (typeof CONVERSATION_STATES)[number];

export function isConversationState(value: string): value is ConversationState {
  return (CONVERSATION_STATES as readonly string[]).includes(value);
}

export function getStateDomain(state: ConversationState): CommerceDomain | undefined {
  if ((FOOD_CONVERSATION_STATES as readonly string[]).includes(state)) {
    return "food";
  }

  if ((INSTAMART_CONVERSATION_STATES as readonly string[]).includes(state)) {
    return "instamart";
  }

  if ((DINEOUT_CONVERSATION_STATES as readonly string[]).includes(state)) {
    return "dineout";
  }

  return undefined;
}

export function getEntryStateForDomain(domain: CommerceDomain): ConversationState {
  switch (domain) {
    case "food":
      return "FOOD_AWAITING_ADDRESS";
    case "instamart":
      return "IM_AWAITING_ADDRESS";
    case "dineout":
      return "DINEOUT_AWAITING_LOCATION";
  }
}
