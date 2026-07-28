import type { ChannelUserId, MessageId } from "../users/identity.js";

export interface MessageDedupRecord {
  messageId: MessageId;
  channelUserId: ChannelUserId;
  firstSeenAt: Date;
  expiresAt: Date;
}

export interface MessageDedupStore {
  get(messageId: MessageId): Promise<MessageDedupRecord | undefined>;
  save(record: MessageDedupRecord): Promise<MessageDedupRecord>;
  deleteExpired(now: Date): Promise<number>;
}

export type MessageDedupClaimResult =
  | { accepted: true; record: MessageDedupRecord }
  | { accepted: false; reason: "duplicate"; record: MessageDedupRecord };
