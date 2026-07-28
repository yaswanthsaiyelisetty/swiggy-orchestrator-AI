import { isExpired } from "../../../domain/shared/clock.js";
import type {
  MessageDedupRecord,
  MessageDedupStore
} from "../../../domain/conversation/messageDedup.js";
import type {
  ConversationSessionStore,
  SessionUpdateResult
} from "../../../domain/conversation/sessionStore.js";
import type { ConversationContext } from "../../../domain/conversation/context.js";
import type { MessageId, SessionId, UserId } from "../../../domain/users/identity.js";

function cloneContext(context: ConversationContext): ConversationContext {
  return {
    ...context,
    createdAt: new Date(context.createdAt),
    updatedAt: new Date(context.updatedAt),
    expiresAt: new Date(context.expiresAt)
  };
}

function cloneDedupRecord(record: MessageDedupRecord): MessageDedupRecord {
  return {
    ...record,
    firstSeenAt: new Date(record.firstSeenAt),
    expiresAt: new Date(record.expiresAt)
  };
}

export class InMemoryConversationSessionStore implements ConversationSessionStore {
  private readonly sessionsById = new Map<SessionId, ConversationContext>();

  public async save(context: ConversationContext): Promise<ConversationContext> {
    const stored = cloneContext(context);
    this.sessionsById.set(stored.sessionId, stored);
    return cloneContext(stored);
  }

  public async getBySessionId(sessionId: SessionId): Promise<ConversationContext | undefined> {
    const context = this.sessionsById.get(sessionId);
    return context ? cloneContext(context) : undefined;
  }

  public async findActiveByUserId(
    userId: UserId,
    now: Date
  ): Promise<ConversationContext | undefined> {
    for (const context of this.sessionsById.values()) {
      if (context.userId === userId && !isExpired(context.expiresAt, now)) {
        return cloneContext(context);
      }
    }

    return undefined;
  }

  public async update(
    context: ConversationContext,
    expectedVersion: number
  ): Promise<SessionUpdateResult> {
    const current = this.sessionsById.get(context.sessionId);

    if (!current) {
      return { ok: false, reason: "not_found" };
    }

    if (current.version !== expectedVersion) {
      return { ok: false, reason: "version_conflict" };
    }

    const stored = cloneContext(context);
    this.sessionsById.set(context.sessionId, stored);

    return { ok: true, context: cloneContext(stored) };
  }
}

export class InMemoryMessageDedupStore implements MessageDedupStore {
  private readonly recordsById = new Map<MessageId, MessageDedupRecord>();

  public async get(messageId: MessageId): Promise<MessageDedupRecord | undefined> {
    const record = this.recordsById.get(messageId);
    return record ? cloneDedupRecord(record) : undefined;
  }

  public async save(record: MessageDedupRecord): Promise<MessageDedupRecord> {
    const stored = cloneDedupRecord(record);
    this.recordsById.set(stored.messageId, stored);
    return cloneDedupRecord(stored);
  }

  public async deleteExpired(now: Date): Promise<number> {
    let deleted = 0;

    for (const [messageId, record] of this.recordsById.entries()) {
      if (isExpired(record.expiresAt, now)) {
        this.recordsById.delete(messageId);
        deleted += 1;
      }
    }

    return deleted;
  }
}
