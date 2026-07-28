import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createPendingActionId } from "../../../src/domain/users/identity.js";
import { validateTransition } from "../../../src/domain/conversation/transitions.js";

const now = new Date("2026-07-28T09:00:00.000Z");
const later = new Date("2026-07-28T09:05:00.000Z");

describe("validateTransition", () => {
  it("allows deterministic domain flow transitions", () => {
    assert.deepEqual(
      validateTransition({
        from: "READY",
        to: "FOOD_AWAITING_ADDRESS",
        now
      }),
      { allowed: true }
    );

    assert.deepEqual(
      validateTransition({
        from: "IM_CART_REVIEW",
        to: "IM_AWAITING_CONFIRMATION",
        now
      }),
      { allowed: true }
    );

    assert.deepEqual(
      validateTransition({
        from: "DINEOUT_BOOKING_CONFIRMED",
        to: "READY",
        now
      }),
      { allowed: true }
    );
  });

  it("rejects cross-domain jumps", () => {
    const result = validateTransition({
      from: "FOOD_CART_REVIEW",
      to: "IM_AWAITING_CONFIRMATION",
      now
    });

    assert.equal(result.allowed, false);
    assert.equal(result.allowed ? undefined : result.reason, "transition_not_allowed");
  });

  it("requires confirmation for non-idempotent transitions", () => {
    const result = validateTransition({
      from: "FOOD_AWAITING_CONFIRMATION",
      to: "FOOD_ORDER_PROCESSING",
      now
    });

    assert.equal(result.allowed, false);
    assert.equal(result.allowed ? undefined : result.reason, "confirmation_required");
  });

  it("rejects a confirmation for the wrong domain", () => {
    const result = validateTransition({
      from: "FOOD_AWAITING_CONFIRMATION",
      to: "FOOD_ORDER_PROCESSING",
      now,
      authorization: {
        confirmationId: createPendingActionId("confirmation-1"),
        confirmed: true,
        domain: "instamart",
        actionType: "checkout",
        expiresAt: later
      }
    });

    assert.equal(result.allowed, false);
    assert.equal(result.allowed ? undefined : result.reason, "confirmation_domain_mismatch");
  });

  it("allows a matching active confirmation", () => {
    assert.deepEqual(
      validateTransition({
        from: "FOOD_AWAITING_CONFIRMATION",
        to: "FOOD_ORDER_PROCESSING",
        now,
        authorization: {
          confirmationId: createPendingActionId("confirmation-2"),
          confirmed: true,
          domain: "food",
          actionType: "place_food_order",
          expiresAt: later
        }
      }),
      { allowed: true }
    );
  });
});
