import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getEntryStateForDomain,
  getStateDomain,
  isConversationState
} from "../../../src/domain/conversation/states.js";

describe("conversation states", () => {
  it("recognizes shared and domain states", () => {
    assert.equal(isConversationState("READY"), true);
    assert.equal(isConversationState("FOOD_CART_REVIEW"), true);
    assert.equal(isConversationState("IM_CART_REVIEW"), true);
    assert.equal(isConversationState("DINEOUT_AWAITING_SLOT"), true);
    assert.equal(isConversationState("UNKNOWN"), false);
  });

  it("maps states to active domains", () => {
    assert.equal(getStateDomain("READY"), undefined);
    assert.equal(getStateDomain("FOOD_AWAITING_RESTAURANT"), "food");
    assert.equal(getStateDomain("IM_AWAITING_PRODUCT"), "instamart");
    assert.equal(getStateDomain("DINEOUT_AWAITING_RESTAURANT"), "dineout");
  });

  it("returns the first state for each domain", () => {
    assert.equal(getEntryStateForDomain("food"), "FOOD_AWAITING_ADDRESS");
    assert.equal(getEntryStateForDomain("instamart"), "IM_AWAITING_ADDRESS");
    assert.equal(getEntryStateForDomain("dineout"), "DINEOUT_AWAITING_LOCATION");
  });
});
