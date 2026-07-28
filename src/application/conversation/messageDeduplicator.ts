import { randomUUID } from "node:crypto";

import { addSeconds, type Clock, isExpired, systemClock } from "../../domain/shared/clock.js";
import type {
  MessageDedupClaimResult,
  MessageDedupRecord,
  MessageDedupStore
} from "../../domain/conversation/messageDedup.js";
import {
  createChannelUserId,
  createMessageId,
  type ChannelUserId,
  type MessageId
} from "../../domain/users/identity.js";

export interface MessageDeduplicatorOptions {
  store: MessageDedupStore;
  ttlSeconds: number;
  clock?: Clock;
}

export interface ClaimMessageInput {
  messageId?: MessageId | string;
  channelUserId: ChannelUserId | string;
}

export class MessageDeduplicator {
  private readonly store: MessageDedupStore;
  private readonly ttlSeconds: number;
  private readonly clock: Clock;

  public constructor(options: MessageDeduplicatorOptions) {
    this.store = options.store;
    this.ttlSeconds = options.ttlSeconds;
    this.clock = options.clock ?? systemClock;
  }

  public async claim(input: ClaimMessageInput): Promise<MessageDedupClaimResult> {
    const now = this.clock.now();
    const messageId =
      typeof input.messageId === "string" ? createMessageId(input.messageId) : input.messageId;
    const channelUserId =
      typeof input.channelUserId === "string"
        ? createChannelUserId(input.channelUserId)
        : input.channelUserId;
    const normalizedMessageId = messageId ?? createMessageId(`generated-${randomUUID()}`);
    const existing = await this.store.get(normalizedMessageId);

    if (existing && !isExpired(existing.expiresAt, now)) {
      return {
        accepted: false,
        reason: "duplicate",
        record: existing
      };
    }

    const record: MessageDedupRecord = {
      messageId: normalizedMessageId,
      channelUserId,
      firstSeenAt: now,
      expiresAt: addSeconds(now, this.ttlSeconds)
    };

    return {
      accepted: true,
      record: await this.store.save(record)
    };
  }

  public async deleteExpired(): Promise<number> {
    return this.store.deleteExpired(this.clock.now());
  }
}
