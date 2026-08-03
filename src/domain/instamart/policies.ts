import { DomainError } from "../shared/errors.js";

export const INSTAMART_CART_TOTAL_CAP_INR = 1_000;
export const INSTAMART_MIN_ORDER_TOTAL_INR = 99;
export const INSTAMART_PAYMENT_METHOD = "Cash";
export const INSTAMART_TRACKING_MIN_POLL_SECONDS = 10;

export function assertInstamartCartTotalCheckoutable(
  totalInr: number | undefined,
  correlationId?: string
): asserts totalInr is number {
  if (totalInr === undefined) {
    throw new DomainError({
      code: "INSTAMART_CART_TOTAL_UNAVAILABLE",
      category: "safety",
      message: "Instamart cart total is unavailable. Refresh the cart before checkout.",
      severity: "warn",
      correlationId
    });
  }

  if (totalInr < INSTAMART_MIN_ORDER_TOTAL_INR) {
    throw new DomainError({
      code: "INSTAMART_MIN_ORDER_NOT_MET",
      category: "commerce_domain",
      message: `Instamart checkout requires a cart total of at least INR ${INSTAMART_MIN_ORDER_TOTAL_INR}.`,
      severity: "warn",
      correlationId
    });
  }

  if (totalInr > INSTAMART_CART_TOTAL_CAP_INR) {
    throw new DomainError({
      code: "INSTAMART_CART_LIMIT_EXCEEDED",
      category: "safety",
      message: `Instamart checkout is blocked above INR ${INSTAMART_CART_TOTAL_CAP_INR}. Ask the user to use the Swiggy Instamart app for larger orders.`,
      severity: "warn",
      correlationId
    });
  }
}

export function assertInstamartCashPaymentAvailable(
  available: boolean,
  correlationId?: string
): void {
  if (!available) {
    throw new DomainError({
      code: "INSTAMART_CASH_PAYMENT_UNAVAILABLE",
      category: "safety",
      message:
        "Cash payment is not available for this Instamart cart. Ask the user to choose a supported payment flow.",
      severity: "warn",
      correlationId
    });
  }
}

export function assertInstamartTrackingPollAllowed(
  previousPollAt: Date | undefined,
  now: Date,
  correlationId?: string
): void {
  if (!previousPollAt) {
    return;
  }

  const elapsedSeconds = (now.getTime() - previousPollAt.getTime()) / 1000;

  if (elapsedSeconds < INSTAMART_TRACKING_MIN_POLL_SECONDS) {
    throw new DomainError({
      code: "INSTAMART_TRACKING_POLL_TOO_FAST",
      category: "safety",
      message: `Instamart tracking should not be polled more than once every ${INSTAMART_TRACKING_MIN_POLL_SECONDS} seconds.`,
      severity: "warn",
      correlationId
    });
  }
}
