import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assertInstamartCartTotalCheckoutable,
  assertInstamartCashPaymentAvailable,
  assertInstamartTrackingPollAllowed
} from "../../../src/domain/instamart/policies.js";
import { DomainError } from "../../../src/domain/shared/errors.js";

describe("Instamart policies", () => {
  it("allows checkoutable cart totals inside the documented bounds", () => {
    assert.doesNotThrow(() => assertInstamartCartTotalCheckoutable(99));
    assert.doesNotThrow(() => assertInstamartCartTotalCheckoutable(1_000));
  });

  it("blocks unknown, under-minimum, and over-cap cart totals", () => {
    for (const [total, code] of [
      [undefined, "INSTAMART_CART_TOTAL_UNAVAILABLE"],
      [98, "INSTAMART_MIN_ORDER_NOT_MET"],
      [1_001, "INSTAMART_CART_LIMIT_EXCEEDED"]
    ] as const) {
      assert.throws(
        () => assertInstamartCartTotalCheckoutable(total),
        (error: unknown) => error instanceof DomainError && error.code === code
      );
    }
  });

  it("requires Cash payment availability for the Phase 7 checkout path", () => {
    assert.doesNotThrow(() => assertInstamartCashPaymentAvailable(true));

    assert.throws(
      () => assertInstamartCashPaymentAvailable(false),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_CASH_PAYMENT_UNAVAILABLE"
    );
  });

  it("throttles tracking polls under ten seconds", () => {
    assert.doesNotThrow(() =>
      assertInstamartTrackingPollAllowed(
        new Date("2026-08-03T10:00:00.000Z"),
        new Date("2026-08-03T10:00:10.000Z")
      )
    );

    assert.throws(
      () =>
        assertInstamartTrackingPollAllowed(
          new Date("2026-08-03T10:00:00.000Z"),
          new Date("2026-08-03T10:00:09.999Z")
        ),
      (error: unknown) =>
        error instanceof DomainError && error.code === "INSTAMART_TRACKING_POLL_TOO_FAST"
    );
  });
});
