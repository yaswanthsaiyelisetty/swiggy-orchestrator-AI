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
    assert.ok(Array.isArray(body.modules));
  });
});
