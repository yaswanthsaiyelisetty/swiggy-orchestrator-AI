import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getSwiggyMcpTool,
  isAllowedSwiggyMcpTool,
  listSwiggyMcpTools
} from "../../../src/index.js";

describe("Swiggy MCP tool registry", () => {
  it("matches the current per-domain allowlist sizes", () => {
    assert.equal(listSwiggyMcpTools("food").length, 14);
    assert.equal(listSwiggyMcpTools("instamart").length, 16);
    assert.equal(listSwiggyMcpTools("dineout").length, 8);
  });

  it("keeps tool names bound to the correct domain", () => {
    assert.equal(isAllowedSwiggyMcpTool("food", "search_restaurants"), true);
    assert.equal(isAllowedSwiggyMcpTool("food", "checkout"), false);
    assert.equal(isAllowedSwiggyMcpTool("instamart", "get_payment_options"), true);
    assert.equal(isAllowedSwiggyMcpTool("dineout", "book_table"), true);
  });

  it("marks destructive tools as confirmation-bound", () => {
    assert.equal(getSwiggyMcpTool("food", "place_food_order")?.requiresConfirmation, true);
    assert.equal(getSwiggyMcpTool("instamart", "checkout")?.requiresConfirmation, true);
    assert.equal(getSwiggyMcpTool("dineout", "book_table")?.retryClass, "non_idempotent");
  });
});
