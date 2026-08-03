import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createContainer } from "../../../src/bootstrap/createContainer.js";

describe("health routes", () => {
  let server: Server;
  let baseUrl: string;

  before(() => {
    const { httpApp } = createContainer({
      APP_ENV: "test",
      LOG_LEVEL: "silent"
    });

    server = httpApp.listen(0);
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(() => {
    server.close();
  });

  it("responds to health checks", async () => {
    const response = await fetch(`${baseUrl}/healthz`);
    const body = (await response.json()) as Record<string, unknown>;

    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.service, "swiggy-ai-concierge");
    assert.equal(body.environment, "test");
  });

  it("responds to readiness checks with domain boundaries", async () => {
    const response = await fetch(`${baseUrl}/readyz`);
    const body = (await response.json()) as Record<string, unknown>;

    assert.equal(response.status, 200);
    assert.equal(body.status, "ready");
    assert.equal(body.runtimeMode, "mock");
    assert.equal(body.destructiveOperationsEnabled, false);
    assert.deepEqual(body.food, {
      implemented: true,
      phase: 6,
      orderPlacementCapInr: 1_000,
      paymentMethod: "COD"
    });
    assert.deepEqual(body.instamart, {
      implemented: true,
      phase: 7,
      checkoutCapInr: 1_000,
      minimumOrderInr: 99,
      paymentMethod: "Cash"
    });
    assert.ok(Array.isArray(body.modules));
  });

  it("returns safe JSON errors for malformed request bodies", async () => {
    const response = await fetch(`${baseUrl}/food/addresses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{"
    });
    const body = (await response.json()) as { error?: { code?: string } };

    assert.equal(response.status, 400);
    assert.equal(body.error?.code, "HTTP_INVALID_JSON_BODY");
  });
});
