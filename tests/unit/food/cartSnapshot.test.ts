import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createFoodCartSnapshotHash,
  extractFoodCartTotalInr,
  stableStringify
} from "../../../src/application/food/index.js";

describe("Food cart snapshots", () => {
  it("extracts authoritative cart totals from common nested shapes", () => {
    assert.equal(extractFoodCartTotalInr({ bill: { grandTotal: "INR 299" } }), 299);
    assert.equal(extractFoodCartTotalInr({ cart: { payableAmount: { value: 415 } } }), 415);
    assert.equal(extractFoodCartTotalInr({ total: 99 }), 99);
  });

  it("creates stable hashes independent of object key order", () => {
    const left = { b: 2, a: { y: 2, x: 1 } };
    const right = { a: { x: 1, y: 2 }, b: 2 };

    assert.equal(stableStringify(left), stableStringify(right));
    assert.equal(createFoodCartSnapshotHash(left), createFoodCartSnapshotHash(right));
  });
});
