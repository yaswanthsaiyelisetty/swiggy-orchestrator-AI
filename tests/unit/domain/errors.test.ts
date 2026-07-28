import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DomainError, toSafeErrorEnvelope } from "../../../src/domain/shared/errors.js";

describe("DomainError", () => {
  it("keeps user-safe error details", () => {
    const error = new DomainError({
      code: "SAFETY_CONFIRMATION_REQUIRED",
      category: "safety",
      message: "Explicit confirmation is required.",
      severity: "warn",
      correlationId: "corr-1"
    });

    assert.deepEqual(toSafeErrorEnvelope(error), {
      code: "SAFETY_CONFIRMATION_REQUIRED",
      category: "safety",
      message: "Explicit confirmation is required.",
      severity: "warn",
      correlationId: "corr-1"
    });
  });

  it("converts unknown errors to a generic internal envelope", () => {
    assert.deepEqual(toSafeErrorEnvelope(new Error("raw failure"), "corr-2"), {
      code: "INTERNAL_UNEXPECTED_ERROR",
      category: "internal",
      message: "An unexpected internal error occurred.",
      severity: "error",
      correlationId: "corr-2"
    });
  });
});
