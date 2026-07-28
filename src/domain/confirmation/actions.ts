import type { CommerceDomain } from "../shared/domain.js";

export const DESTRUCTIVE_ACTIONS = ["place_food_order", "checkout", "book_table"] as const;

export type DestructiveActionType = (typeof DESTRUCTIVE_ACTIONS)[number];

export const DESTRUCTIVE_ACTION_DOMAIN: Readonly<Record<DestructiveActionType, CommerceDomain>> = {
  place_food_order: "food",
  checkout: "instamart",
  book_table: "dineout"
} as const;

export function getDomainForDestructiveAction(actionType: DestructiveActionType): CommerceDomain {
  return DESTRUCTIVE_ACTION_DOMAIN[actionType];
}
