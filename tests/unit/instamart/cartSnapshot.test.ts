import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createInstamartCartSnapshotHash,
  extractInstamartCartTotalInr,
  extractInstamartPaymentMethodLabels,
  instamartCashPaymentAvailable
} from "../../../src/application/instamart/index.js";

describe("Instamart cart snapshots", () => {
  it("extracts authoritative cart totals from common nested shapes", () => {
    assert.equal(extractInstamartCartTotalInr({ cart: { bill: { grandTotal: "₹249" } } }), 249);
    assert.equal(extractInstamartCartTotalInr({ payableAmount: { value: 399 } }), 399);
    assert.equal(extractInstamartCartTotalInr({ items: [{ quantity: 1 }] }), undefined);
  });

  it("creates stable hashes independent of object key order", () => {
    assert.equal(
      createInstamartCartSnapshotHash({ b: 2, a: { d: 4, c: 3 } }),
      createInstamartCartSnapshotHash({ a: { c: 3, d: 4 }, b: 2 })
    );
  });

  it("extracts Cash/COD labels from payment option payloads", () => {
    assert.deepEqual(extractInstamartPaymentMethodLabels({ cod: { paymentMethod: "Cash" } }), [
      "Cash"
    ]);
    assert.equal(
      instamartCashPaymentAvailable({ allMethods: [{ label: "Cash on Delivery" }] }),
      true
    );
    assert.equal(instamartCashPaymentAvailable({ allMethods: [{ label: "UPI" }] }), false);
  });
});
