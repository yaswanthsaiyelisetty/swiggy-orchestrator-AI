import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ConversationSessionLifecycle } from "../../../src/application/conversation/sessionLifecycle.js";
import { createSessionId, createUserId } from "../../../src/domain/users/identity.js";
import { FixedClock } from "../../support/fixedClock.js";

describe("ConversationSessionLifecycle", () => {
  it("starts a new session with initial state and expiry", () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const lifecycle = new ConversationSessionLifecycle({ clock, ttlSeconds: 60 });
    const context = lifecycle.start(createUserId("user-1"), createSessionId("session-1"));

    assert.equal(context.state, "NEW_USER");
    assert.equal(context.version, 1);
    assert.equal(context.expiresAt.toISOString(), "2026-07-28T09:01:00.000Z");
  });

  it("moves state through the validator and refreshes expiry", () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const lifecycle = new ConversationSessionLifecycle({ clock, ttlSeconds: 60 });
    const context = lifecycle.start(createUserId("user-1"), createSessionId("session-1"));

    clock.advanceSeconds(10);
    const moved = lifecycle.transition(context, "AUTH_REQUIRED");

    assert.equal(moved.state, "AUTH_REQUIRED");
    assert.equal(moved.version, 2);
    assert.equal(moved.expiresAt.toISOString(), "2026-07-28T09:01:10.000Z");
  });

  it("marks expired sessions without changing unexpired sessions", () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const lifecycle = new ConversationSessionLifecycle({ clock, ttlSeconds: 5 });
    const context = lifecycle.start(createUserId("user-1"), createSessionId("session-1"));

    assert.equal(lifecycle.expireIfNeeded(context).expired, false);

    clock.advanceSeconds(5);
    const expired = lifecycle.expireIfNeeded(context);

    assert.equal(expired.expired, true);
    assert.equal(expired.context.state, "EXPIRED");
    assert.equal(expired.context.activeDomain, undefined);
  });
});
