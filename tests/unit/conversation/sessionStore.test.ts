import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ConversationSessionLifecycle } from "../../../src/application/conversation/sessionLifecycle.js";
import { InMemoryConversationSessionStore } from "../../../src/infrastructure/persistence/memory/inMemoryConversationStores.js";
import { createSessionId, createUserId } from "../../../src/domain/users/identity.js";
import { FixedClock } from "../../support/fixedClock.js";

describe("InMemoryConversationSessionStore", () => {
  it("stores and retrieves active sessions by user", async () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const lifecycle = new ConversationSessionLifecycle({ clock, ttlSeconds: 30 });
    const store = new InMemoryConversationSessionStore();
    const userId = createUserId("user-1");
    const sessionId = createSessionId("session-1");
    const context = await store.save(lifecycle.start(userId, sessionId));

    const found = await store.findActiveByUserId(userId, clock.now());

    assert.equal(found?.sessionId, context.sessionId);
    assert.notEqual(found, context);
  });

  it("rejects stale optimistic updates", async () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const lifecycle = new ConversationSessionLifecycle({ clock, ttlSeconds: 30 });
    const store = new InMemoryConversationSessionStore();
    const context = await store.save(
      lifecycle.start(createUserId("user-1"), createSessionId("session-1"))
    );
    const moved = lifecycle.transition(context, "AUTH_REQUIRED");
    const firstUpdate = await store.update(moved, context.version);
    const staleUpdate = await store.update(moved, context.version);

    assert.equal(firstUpdate.ok, true);
    assert.deepEqual(staleUpdate, { ok: false, reason: "version_conflict" });
  });
});
