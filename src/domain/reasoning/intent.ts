export const REASONING_DOMAINS = [
  "FOOD",
  "INSTAMART",
  "DINEOUT",
  "MULTI_DOMAIN",
  "UNKNOWN"
] as const;

export type ReasoningDomain = (typeof REASONING_DOMAINS)[number];

export const REASONING_ACTIONS = [
  "SEARCH_OPTIONS",
  "SELECT_OPTION",
  "ADD_ITEM",
  "REVIEW_CART",
  "REQUEST_CONFIRMATION",
  "TRACK_ORDER",
  "BOOK_TABLE",
  "CLARIFY",
  "UNSUPPORTED"
] as const;

export type ReasoningAction = (typeof REASONING_ACTIONS)[number];

export const REASONING_SORT_PREFERENCES = [
  "cheapest",
  "fastest",
  "rating",
  "distance",
  "unknown"
] as const;

export type ReasoningSortPreference = (typeof REASONING_SORT_PREFERENCES)[number];

export const DISALLOWED_RAW_TOOL_ACTIONS = [
  "place_food_order",
  "checkout",
  "book_table",
  "search_restaurants",
  "search_food",
  "search_instamart",
  "search_dineout",
  "reserve_table",
  "execute_payment",
  "call_mcp_tool"
] as const;

export type DisallowedRawToolAction = (typeof DISALLOWED_RAW_TOOL_ACTIONS)[number];

export function isDisallowedRawToolAction(value: string): value is DisallowedRawToolAction {
  return DISALLOWED_RAW_TOOL_ACTIONS.includes(value as DisallowedRawToolAction);
}
