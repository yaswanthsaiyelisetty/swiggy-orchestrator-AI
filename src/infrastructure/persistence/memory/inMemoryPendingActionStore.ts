import { isExpired } from "../../../domain/shared/clock.js";
import type { SessionId } from "../../../domain/users/identity.js";
import type {
  PendingActionStore,
  PendingActionUpdateResult
} from "../../../domain/confirmation/pendingActionStore.js";
import {
  expirePendingAction,
  type PendingAction,
  type PendingActionStatus
} from "../../../domain/confirmation/pendingAction.js";

function cloneAction(action: PendingAction): PendingAction {
  return {
    ...action,
    payload: { ...action.payload },
    createdAt: new Date(action.createdAt),
    updatedAt: new Date(action.updatedAt),
    expiresAt: new Date(action.expiresAt),
    usedAt: action.usedAt ? new Date(action.usedAt) : undefined
  };
}

export class InMemoryPendingActionStore implements PendingActionStore {
  private readonly actionsById = new Map<PendingAction["id"], PendingAction>();

  public async save(action: PendingAction): Promise<PendingAction> {
    const stored = cloneAction(action);
    this.actionsById.set(stored.id, stored);
    return cloneAction(stored);
  }

  public async get(actionId: PendingAction["id"]): Promise<PendingAction | undefined> {
    const action = this.actionsById.get(actionId);
    return action ? cloneAction(action) : undefined;
  }

  public async findBySession(
    sessionId: SessionId,
    status?: PendingActionStatus
  ): Promise<readonly PendingAction[]> {
    return [...this.actionsById.values()]
      .filter((action) => action.sessionId === sessionId)
      .filter((action) => (status ? action.status === status : true))
      .map(cloneAction);
  }

  public async update(action: PendingAction): Promise<PendingActionUpdateResult> {
    if (!this.actionsById.has(action.id)) {
      return { ok: false, reason: "not_found" };
    }

    const stored = cloneAction(action);
    this.actionsById.set(stored.id, stored);

    return { ok: true, action: cloneAction(stored) };
  }

  public async expireOlderThan(now: Date): Promise<number> {
    let expired = 0;

    for (const action of this.actionsById.values()) {
      if (action.status === "pending" && isExpired(action.expiresAt, now)) {
        this.actionsById.set(action.id, expirePendingAction(action, now));
        expired += 1;
      }
    }

    return expired;
  }
}
