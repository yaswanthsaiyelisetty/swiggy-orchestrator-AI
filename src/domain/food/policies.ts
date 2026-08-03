import { DomainError } from "../shared/errors.js";

export const FOOD_CART_TOTAL_CAP_INR = 1_000;
export const FOOD_PAYMENT_METHOD = "COD";
export const FOOD_TRACKING_MIN_POLL_SECONDS = 10;

export function assertFoodCartTotalWithinCap(totalInr: number | undefined): void {
  if (totalInr === undefined) {
    throw new DomainError({
      code: "FOOD_CART_TOTAL_UNAVAILABLE",
      category: "commerce_domain",
      message: "Unable to verify Food cart total before order placement.",
      severity: "warn",
      correlationId: undefined
    });
  }

  if (totalInr > FOOD_CART_TOTAL_CAP_INR) {
    throw new DomainError({
      code: "FOOD_CART_LIMIT_EXCEEDED",
      category: "safety",
      message: `Food cart total exceeds INR ${FOOD_CART_TOTAL_CAP_INR}. Ask the user to reduce items before placing the order.`,
      severity: "warn",
      correlationId: undefined
    });
  }
}

export function assertTrackingPollAllowed(previousPollAt: Date | undefined, now: Date): void {
  if (!previousPollAt) {
    return;
  }

  const elapsedSeconds = Math.floor((now.getTime() - previousPollAt.getTime()) / 1000);

  if (elapsedSeconds < FOOD_TRACKING_MIN_POLL_SECONDS) {
    throw new DomainError({
      code: "FOOD_TRACKING_POLL_TOO_FAST",
      category: "safety",
      message: `Food tracking updates must not be polled faster than every ${FOOD_TRACKING_MIN_POLL_SECONDS} seconds.`,
      severity: "warn",
      correlationId: undefined
    });
  }
}
