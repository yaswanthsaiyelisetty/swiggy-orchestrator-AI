import type { SessionId } from "../users/identity.js";
import type { PendingAction, PendingActionStatus } from "./pendingAction.js";

export type PendingActionUpdateResult =
  { ok: true; action: PendingAction } | { ok: false; reason: "not_found" };

export interface PendingActionStore {
  save(action: PendingAction): Promise<PendingAction>;
  get(actionId: PendingAction["id"]): Promise<PendingAction | undefined>;
  findBySession(
    sessionId: SessionId,
    status?: PendingActionStatus
  ): Promise<readonly PendingAction[]>;
  update(action: PendingAction): Promise<PendingActionUpdateResult>;
  expireOlderThan(now: Date): Promise<number>;
}
