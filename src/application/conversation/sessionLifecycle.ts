import { type Clock, systemClock } from "../../domain/shared/clock.js";
import type { SessionId, UserId } from "../../domain/users/identity.js";
import {
  createConversationContext,
  isConversationExpired,
  moveConversationState,
  type ConversationContext
} from "../../domain/conversation/context.js";
import {
  assertTransitionAllowed,
  type TransitionAuthorization
} from "../../domain/conversation/transitions.js";
import type { ConversationState } from "../../domain/conversation/states.js";

export interface ConversationSessionLifecycleOptions {
  ttlSeconds: number;
  clock?: Clock;
}

export type ExpirationResult =
  | { expired: false; context: ConversationContext }
  | { expired: true; context: ConversationContext };

export class ConversationSessionLifecycle {
  private readonly clock: Clock;
  private readonly ttlSeconds: number;

  public constructor(options: ConversationSessionLifecycleOptions) {
    this.clock = options.clock ?? systemClock;
    this.ttlSeconds = options.ttlSeconds;
  }

  public start(userId: UserId, sessionId: SessionId): ConversationContext {
    return createConversationContext({
      userId,
      sessionId,
      now: this.clock.now(),
      ttlSeconds: this.ttlSeconds
    });
  }

  public expireIfNeeded(context: ConversationContext): ExpirationResult {
    const now = this.clock.now();

    if (!isConversationExpired(context, now)) {
      return { expired: false, context };
    }

    return {
      expired: true,
      context: {
        ...context,
        state: "EXPIRED",
        activeDomain: undefined,
        pendingActionId: undefined,
        version: context.version + 1,
        updatedAt: now
      }
    };
  }

  public transition(
    context: ConversationContext,
    to: ConversationState,
    authorization?: TransitionAuthorization
  ): ConversationContext {
    const now = this.clock.now();

    const request = {
      from: context.state,
      to,
      now
    };

    assertTransitionAllowed(authorization ? { ...request, authorization } : request);

    return moveConversationState(context, to, now, this.ttlSeconds);
  }
}
