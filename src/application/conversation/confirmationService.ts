import { randomUUID } from "node:crypto";

import { addSeconds, type Clock, systemClock } from "../../domain/shared/clock.js";
import { DomainError } from "../../domain/shared/errors.js";
import type { CommerceDomain } from "../../domain/shared/domain.js";
import {
  createPendingActionId,
  type PendingActionId,
  type SessionId,
  type UserId
} from "../../domain/users/identity.js";
import {
  getDomainForDestructiveAction,
  type DestructiveActionType
} from "../../domain/confirmation/actions.js";
import {
  confirmPendingAction,
  consumePendingAction,
  expirePendingAction,
  isPendingActionActive,
  type PendingAction
} from "../../domain/confirmation/pendingAction.js";
import type { PendingActionStore } from "../../domain/confirmation/pendingActionStore.js";
import type { TransitionAuthorization } from "../../domain/conversation/transitions.js";

export interface ConfirmationService {
  requestConfirmation(input: RequestConfirmationInput): Promise<PendingAction>;
  validateConfirmation(input: ValidateConfirmationInput): Promise<ConfirmationValidationResult>;
  consumeConfirmation(input: ValidateConfirmationInput): Promise<TransitionAuthorization>;
}

export interface RequestConfirmationInput {
  userId: UserId;
  sessionId: SessionId;
  domain: CommerceDomain;
  actionType: DestructiveActionType;
  snapshotHash: string;
  payload: Readonly<Record<string, unknown>>;
  ttlSeconds: number;
}

export interface ValidateConfirmationInput {
  actionId: PendingActionId;
  userId: UserId;
  sessionId: SessionId;
  domain: CommerceDomain;
  actionType: DestructiveActionType;
  snapshotHash: string;
}

export type ConfirmationRejectionReason =
  | "not_found"
  | "already_used"
  | "expired"
  | "identity_mismatch"
  | "domain_mismatch"
  | "action_mismatch"
  | "snapshot_mismatch";

export type ConfirmationValidationResult =
  | { ok: true; action: PendingAction; authorization: TransitionAuthorization }
  | { ok: false; reason: ConfirmationRejectionReason };

export class PendingActionConfirmationService implements ConfirmationService {
  private readonly store: PendingActionStore;
  private readonly clock: Clock;
  private readonly createId: () => string;

  public constructor(
    store: PendingActionStore,
    clock: Clock = systemClock,
    createId: () => string = randomUUID
  ) {
    this.store = store;
    this.clock = clock;
    this.createId = createId;
  }

  public async requestConfirmation(input: RequestConfirmationInput): Promise<PendingAction> {
    if (getDomainForDestructiveAction(input.actionType) !== input.domain) {
      throw new DomainError({
        code: "CONFIRMATION_DOMAIN_MISMATCH",
        category: "safety",
        message: `${input.actionType} cannot be requested for ${input.domain}.`,
        severity: "warn",
        correlationId: undefined
      });
    }

    const now = this.clock.now();
    const action: PendingAction = {
      id: createPendingActionId(this.createId()),
      userId: input.userId,
      sessionId: input.sessionId,
      domain: input.domain,
      actionType: input.actionType,
      snapshotHash: input.snapshotHash,
      payload: input.payload,
      status: "pending",
      createdAt: now,
      updatedAt: now,
      expiresAt: addSeconds(now, input.ttlSeconds),
      usedAt: undefined
    };

    return this.store.save(action);
  }

  public async validateConfirmation(
    input: ValidateConfirmationInput
  ): Promise<ConfirmationValidationResult> {
    const action = await this.store.get(input.actionId);

    if (!action) {
      return { ok: false, reason: "not_found" };
    }

    if (action.status === "consumed") {
      return { ok: false, reason: "already_used" };
    }

    const now = this.clock.now();

    if (!isPendingActionActive(action, now) && action.status !== "confirmed") {
      const expiredAction = expirePendingAction(action, now);
      await this.store.update(expiredAction);
      return { ok: false, reason: "expired" };
    }

    if (action.expiresAt.getTime() <= now.getTime()) {
      const expiredAction = expirePendingAction(action, now);
      await this.store.update(expiredAction);
      return { ok: false, reason: "expired" };
    }

    if (action.userId !== input.userId || action.sessionId !== input.sessionId) {
      return { ok: false, reason: "identity_mismatch" };
    }

    if (action.domain !== input.domain) {
      return { ok: false, reason: "domain_mismatch" };
    }

    if (action.actionType !== input.actionType) {
      return { ok: false, reason: "action_mismatch" };
    }

    if (action.snapshotHash !== input.snapshotHash) {
      return { ok: false, reason: "snapshot_mismatch" };
    }

    const confirmedAction =
      action.status === "confirmed" ? action : confirmPendingAction(action, now);
    let storedAction = confirmedAction;

    if (confirmedAction !== action) {
      const updateResult = await this.store.update(confirmedAction);

      if (!updateResult.ok) {
        return { ok: false, reason: "not_found" };
      }

      storedAction = updateResult.action;
    }

    return {
      ok: true,
      action: storedAction,
      authorization: {
        confirmationId: storedAction.id,
        confirmed: true,
        domain: storedAction.domain,
        actionType: storedAction.actionType,
        expiresAt: storedAction.expiresAt
      }
    };
  }

  public async consumeConfirmation(
    input: ValidateConfirmationInput
  ): Promise<TransitionAuthorization> {
    const validation = await this.validateConfirmation(input);

    if (!validation.ok) {
      throw new DomainError({
        code: "CONFIRMATION_REJECTED",
        category: "safety",
        message: `Confirmation rejected: ${validation.reason}.`,
        severity: "warn",
        correlationId: undefined
      });
    }

    const consumed = consumePendingAction(validation.action, this.clock.now());
    const updateResult = await this.store.update(consumed);

    if (!updateResult.ok) {
      throw new DomainError({
        code: "CONFIRMATION_UPDATE_FAILED",
        category: "persistence",
        message: "Unable to consume confirmation.",
        severity: "error",
        correlationId: undefined
      });
    }

    return validation.authorization;
  }
}
