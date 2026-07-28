import { addSeconds, isExpired } from "../shared/clock.js";
import type { CommerceDomain } from "../shared/domain.js";
import type { SessionId, UserId } from "../users/identity.js";
import { getStateDomain, type ConversationState } from "./states.js";

export interface ConversationContext {
  userId: UserId;
  sessionId: SessionId;
  state: ConversationState;
  activeDomain: CommerceDomain | undefined;
  pendingActionId: string | undefined;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
}

export interface CreateConversationContextInput {
  userId: UserId;
  sessionId: SessionId;
  now: Date;
  ttlSeconds: number;
  state?: ConversationState;
}

export function createConversationContext(
  input: CreateConversationContextInput
): ConversationContext {
  const state = input.state ?? "NEW_USER";

  return {
    userId: input.userId,
    sessionId: input.sessionId,
    state,
    activeDomain: getStateDomain(state),
    pendingActionId: undefined,
    version: 1,
    createdAt: input.now,
    updatedAt: input.now,
    expiresAt: addSeconds(input.now, input.ttlSeconds)
  };
}

export function isConversationExpired(context: ConversationContext, now: Date): boolean {
  return isExpired(context.expiresAt, now);
}

export function touchConversationContext(
  context: ConversationContext,
  now: Date,
  ttlSeconds: number
): ConversationContext {
  return {
    ...context,
    version: context.version + 1,
    updatedAt: now,
    expiresAt: addSeconds(now, ttlSeconds)
  };
}

export function moveConversationState(
  context: ConversationContext,
  state: ConversationState,
  now: Date,
  ttlSeconds: number
): ConversationContext {
  return {
    ...context,
    state,
    activeDomain: getStateDomain(state),
    pendingActionId: undefined,
    version: context.version + 1,
    updatedAt: now,
    expiresAt: addSeconds(now, ttlSeconds)
  };
}
