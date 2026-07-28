import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MessageDeduplicator } from "../../../src/application/conversation/messageDeduplicator.js";
import { InMemoryMessageDedupStore } from "../../../src/infrastructure/persistence/memory/inMemoryConversationStores.js";
import { FixedClock } from "../../support/fixedClock.js";

describe("MessageDeduplicator", () => {
  it("accepts the first message and rejects a duplicate within ttl", async () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const deduplicator = new MessageDeduplicator({
      store: new InMemoryMessageDedupStore(),
      ttlSeconds: 30,
      clock
    });

    const first = await deduplicator.claim({
      messageId: "wamid-1",
      channelUserId: "whatsapp-user-1"
    });
    const second = await deduplicator.claim({
      messageId: "wamid-1",
      channelUserId: "whatsapp-user-1"
    });

    assert.equal(first.accepted, true);
    assert.equal(second.accepted, false);
  });

  it("allows a message after the dedup record expires", async () => {
    const clock = new FixedClock(new Date("2026-07-28T09:00:00.000Z"));
    const store = new InMemoryMessageDedupStore();
    const deduplicator = new MessageDeduplicator({
      store,
      ttlSeconds: 1,
      clock
    });

    await deduplicator.claim({
      messageId: "wamid-2",
      channelUserId: "whatsapp-user-1"
    });

    clock.advanceSeconds(1);
    await deduplicator.deleteExpired();

    const result = await deduplicator.claim({
      messageId: "wamid-2",
      channelUserId: "whatsapp-user-1"
    });

    assert.equal(result.accepted, true);
  });
});
