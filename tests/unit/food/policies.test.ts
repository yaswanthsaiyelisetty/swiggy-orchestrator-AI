import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  FOOD_CART_TOTAL_CAP_INR,
  assertFoodCartTotalWithinCap,
  assertTrackingPollAllowed
} from "../../../src/domain/food/policies.js";
import { DomainError } from "../../../src/domain/shared/errors.js";

describe("Food policies", () => {
  it("allows carts at or under the INR cap", () => {
    assert.doesNotThrow(() => assertFoodCartTotalWithinCap(FOOD_CART_TOTAL_CAP_INR));
  });

  it("blocks unknown or over-limit cart totals", () => {
    assert.throws(
      () => assertFoodCartTotalWithinCap(undefined),
      (error: unknown) =>
        error instanceof DomainError && error.code === "FOOD_CART_TOTAL_UNAVAILABLE"
    );
    assert.throws(
      () => assertFoodCartTotalWithinCap(FOOD_CART_TOTAL_CAP_INR + 1),
      (error: unknown) => error instanceof DomainError && error.code === "FOOD_CART_LIMIT_EXCEEDED"
    );
  });

  it("throttles tracking polls under ten seconds", () => {
    assert.doesNotThrow(() =>
      assertTrackingPollAllowed(
        new Date("2026-08-03T10:00:00.000Z"),
        new Date("2026-08-03T10:00:10.000Z")
      )
    );
    assert.throws(
      () =>
        assertTrackingPollAllowed(
          new Date("2026-08-03T10:00:00.000Z"),
          new Date("2026-08-03T10:00:09.000Z")
        ),
      (error: unknown) =>
        error instanceof DomainError && error.code === "FOOD_TRACKING_POLL_TOO_FAST"
    );
  });
});
