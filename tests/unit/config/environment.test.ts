import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadConfig } from "../../../src/config/environment.js";

describe("loadConfig", () => {
  it("loads safe local defaults", () => {
    const config = loadConfig({});

    assert.equal(config.app.env, "local");
    assert.equal(config.app.port, 3000);
    assert.equal(config.app.runtimeMode, "mock");
    assert.equal(config.safety.enableLiveTransactions, false);
    assert.equal(config.swiggy.foodUrl, "https://mcp.swiggy.com/food");
    assert.equal(config.swiggy.instamartUrl, "https://mcp.swiggy.com/im");
    assert.equal(config.swiggy.dineoutUrl, "https://mcp.swiggy.com/dineout");
  });

  it("parses explicit boolean safety flags", () => {
    const config = loadConfig({
      ENABLE_LIVE_TRANSACTIONS: "true",
      ENABLE_ORDER_PLACEMENT: "1",
      ENABLE_BOOKING: "yes"
    });

    assert.equal(config.safety.enableLiveTransactions, true);
    assert.equal(config.safety.enableOrderPlacement, true);
    assert.equal(config.safety.enableBooking, true);
  });

  it("rejects transaction mode unless live transactions are enabled", () => {
    assert.throws(() =>
      loadConfig({
        DEFAULT_DEV_MODE: "live_transaction",
        ENABLE_LIVE_TRANSACTIONS: "false"
      })
    );
  });
});
