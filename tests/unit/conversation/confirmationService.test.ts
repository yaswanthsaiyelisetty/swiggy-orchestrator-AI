import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PendingActionConfirmationService } from "../../../src/application/conversation/confirmationService.js";
import { ConversationSessionLifecycle } from "../../../src/application/conversation/sessionLifecycle.js";
import { InMemoryPendingActionStore } from "../../../src/infrastructure/persistence/memory/inMemoryPendingActionStore.js";
import { createSessionId, createUserId } from "../../../src/domain/users/identity.js";
import { FixedClock } from "../../support/fixedClock.js";

describe("PendingActionConfirmationService", () => {
  it("issues, validates, consumes, and blocks reuse of a confirmation", async () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const store = new InMemoryPendingActionStore();
    const service = new PendingActionConfirmationService(store, clock, () => "confirmation-1");
    const userId = createUserId("user-1");
    const sessionId = createSessionId("session-1");

    const action = await service.requestConfirmation({
      userId,
      sessionId,
      domain: "food",
      actionType: "place_food_order",
      snapshotHash: "cart-hash-1",
      payload: { cartTotal: 250 },
      ttlSeconds: 30
    });

    const authorization = await service.consumeConfirmation({
      actionId: action.id,
      userId,
      sessionId,
      domain: "food",
      actionType: "place_food_order",
      snapshotHash: "cart-hash-1"
    });

    assert.equal(authorization.confirmed, true);
    assert.equal(authorization.domain, "food");

    const reused = await service.validateConfirmation({
      actionId: action.id,
      userId,
      sessionId,
      domain: "food",
      actionType: "place_food_order",
      snapshotHash: "cart-hash-1"
    });

    assert.deepEqual(reused, { ok: false, reason: "already_used" });
  });

  it("binds confirmation authorization to the state transition", async () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const lifecycle = new ConversationSessionLifecycle({ clock, ttlSeconds: 60 });
    const store = new InMemoryPendingActionStore();
    const service = new PendingActionConfirmationService(store, clock, () => "confirmation-2");
    const userId = createUserId("user-1");
    const sessionId = createSessionId("session-1");
    const action = await service.requestConfirmation({
      userId,
      sessionId,
      domain: "instamart",
      actionType: "checkout",
      snapshotHash: "im-cart-hash",
      payload: {},
      ttlSeconds: 30
    });
    const authorization = await service.consumeConfirmation({
      actionId: action.id,
      userId,
      sessionId,
      domain: "instamart",
      actionType: "checkout",
      snapshotHash: "im-cart-hash"
    });

    const context = {
      ...lifecycle.start(userId, sessionId),
      state: "IM_AWAITING_CONFIRMATION" as const,
      activeDomain: "instamart" as const
    };

    const moved = lifecycle.transition(context, "IM_CHECKOUT_PROCESSING", authorization);

    assert.equal(moved.state, "IM_CHECKOUT_PROCESSING");
  });

  it("rejects stale cart snapshots", async () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const service = new PendingActionConfirmationService(
      new InMemoryPendingActionStore(),
      clock,
      () => "confirmation-3"
    );
    const userId = createUserId("user-1");
    const sessionId = createSessionId("session-1");
    const action = await service.requestConfirmation({
      userId,
      sessionId,
      domain: "dineout",
      actionType: "book_table",
      snapshotHash: "slot-hash-1",
      payload: {},
      ttlSeconds: 30
    });

    const result = await service.validateConfirmation({
      actionId: action.id,
      userId,
      sessionId,
      domain: "dineout",
      actionType: "book_table",
      snapshotHash: "slot-hash-2"
    });

    assert.deepEqual(result, { ok: false, reason: "snapshot_mismatch" });
  });
});
