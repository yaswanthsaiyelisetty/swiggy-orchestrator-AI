import type { UserId, SessionId } from "../users/identity.js";
import type { ConversationContext } from "./context.js";

export type SessionUpdateResult =
  | { ok: true; context: ConversationContext }
  | { ok: false; reason: "not_found" | "version_conflict" };

export interface ConversationSessionStore {
  save(context: ConversationContext): Promise<ConversationContext>;
  getBySessionId(sessionId: SessionId): Promise<ConversationContext | undefined>;
  findActiveByUserId(userId: UserId, now: Date): Promise<ConversationContext | undefined>;
  update(context: ConversationContext, expectedVersion: number): Promise<SessionUpdateResult>;
}
