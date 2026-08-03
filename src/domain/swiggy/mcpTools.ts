import type { CommerceDomain } from "../shared/domain.js";

export const SWIGGY_MCP_RETRY_CLASSES = ["safe_read", "safe_mutation", "non_idempotent"] as const;

export type SwiggyMcpRetryClass = (typeof SWIGGY_MCP_RETRY_CLASSES)[number];

export interface SwiggyMcpToolSpec {
  name: string;
  domain: CommerceDomain;
  retryClass: SwiggyMcpRetryClass;
  requiresExplicitConsent: boolean;
  requiresConfirmation: boolean;
}

export const SWIGGY_MCP_TOOL_REGISTRY = {
  food: [
    tool("food", "get_addresses", "safe_read"),
    tool("food", "get_restaurant_menu", "safe_read"),
    tool("food", "search_menu", "safe_read"),
    tool("food", "search_restaurants", "safe_read"),
    tool("food", "apply_food_coupon", "safe_mutation"),
    tool("food", "fetch_food_coupons", "safe_read"),
    tool("food", "flush_food_cart", "safe_mutation", { requiresExplicitConsent: true }),
    tool("food", "get_food_cart", "safe_read"),
    tool("food", "update_food_cart", "safe_mutation"),
    tool("food", "place_food_order", "non_idempotent", { requiresConfirmation: true }),
    tool("food", "get_food_order_details", "safe_read"),
    tool("food", "get_food_orders", "safe_read"),
    tool("food", "track_food_order", "safe_read"),
    tool("food", "report_error", "safe_mutation", { requiresExplicitConsent: true })
  ],
  instamart: [
    tool("instamart", "create_address", "safe_mutation", { requiresExplicitConsent: true }),
    tool("instamart", "delete_address", "safe_mutation", { requiresExplicitConsent: true }),
    tool("instamart", "get_addresses", "safe_read"),
    tool("instamart", "search_products", "safe_read"),
    tool("instamart", "your_go_to_items", "safe_read"),
    tool("instamart", "apply_coupon", "safe_mutation"),
    tool("instamart", "clear_cart", "safe_mutation", { requiresExplicitConsent: true }),
    tool("instamart", "get_cart", "safe_read"),
    tool("instamart", "list_coupons", "safe_read"),
    tool("instamart", "update_cart", "safe_mutation"),
    tool("instamart", "checkout", "non_idempotent", { requiresConfirmation: true }),
    tool("instamart", "get_payment_options", "safe_read"),
    tool("instamart", "get_order_details", "safe_read"),
    tool("instamart", "get_orders", "safe_read"),
    tool("instamart", "track_order", "safe_read"),
    tool("instamart", "report_error", "safe_mutation", { requiresExplicitConsent: true })
  ],
  dineout: [
    tool("dineout", "get_restaurant_details", "safe_read"),
    tool("dineout", "get_saved_locations", "safe_read"),
    tool("dineout", "search_restaurants_dineout", "safe_read"),
    tool("dineout", "book_table", "non_idempotent", { requiresConfirmation: true }),
    tool("dineout", "create_cart", "safe_mutation"),
    tool("dineout", "get_available_slots", "safe_read"),
    tool("dineout", "get_booking_status", "safe_read"),
    tool("dineout", "report_error", "safe_mutation", { requiresExplicitConsent: true })
  ]
} as const satisfies Record<CommerceDomain, readonly SwiggyMcpToolSpec[]>;

export function listSwiggyMcpTools(domain: CommerceDomain): readonly SwiggyMcpToolSpec[] {
  return SWIGGY_MCP_TOOL_REGISTRY[domain];
}

export function listAllSwiggyMcpTools(): readonly SwiggyMcpToolSpec[] {
  return [
    ...SWIGGY_MCP_TOOL_REGISTRY.food,
    ...SWIGGY_MCP_TOOL_REGISTRY.instamart,
    ...SWIGGY_MCP_TOOL_REGISTRY.dineout
  ];
}

export function getSwiggyMcpTool(
  domain: CommerceDomain,
  toolName: string
): SwiggyMcpToolSpec | undefined {
  return SWIGGY_MCP_TOOL_REGISTRY[domain].find((candidate) => candidate.name === toolName);
}

export function isAllowedSwiggyMcpTool(domain: CommerceDomain, toolName: string): boolean {
  return Boolean(getSwiggyMcpTool(domain, toolName));
}

function tool(
  domain: CommerceDomain,
  name: string,
  retryClass: SwiggyMcpRetryClass,
  options: Partial<Pick<SwiggyMcpToolSpec, "requiresExplicitConsent" | "requiresConfirmation">> = {}
): SwiggyMcpToolSpec {
  return {
    domain,
    name,
    retryClass,
    requiresExplicitConsent: options.requiresExplicitConsent ?? false,
    requiresConfirmation: options.requiresConfirmation ?? false
  };
}
