import type { CommerceDomain } from "../shared/domain.js";
import type { PendingActionId, SessionId, UserId } from "../users/identity.js";
import type { DestructiveActionType } from "./actions.js";

export const PENDING_ACTION_STATUSES = [
  "pending",
  "confirmed",
  "consumed",
  "expired",
  "cancelled"
] as const;

export type PendingActionStatus = (typeof PENDING_ACTION_STATUSES)[number];

export interface PendingAction {
  id: PendingActionId;
  userId: UserId;
  sessionId: SessionId;
  domain: CommerceDomain;
  actionType: DestructiveActionType;
  snapshotHash: string;
  payload: Readonly<Record<string, unknown>>;
  status: PendingActionStatus;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
  usedAt: Date | undefined;
}

export function isPendingActionActive(action: PendingAction, now: Date): boolean {
  return action.status === "pending" && action.expiresAt.getTime() > now.getTime();
}

export function confirmPendingAction(action: PendingAction, now: Date): PendingAction {
  return {
    ...action,
    status: "confirmed",
    updatedAt: now
  };
}

export function consumePendingAction(action: PendingAction, now: Date): PendingAction {
  return {
    ...action,
    status: "consumed",
    updatedAt: now,
    usedAt: now
  };
}

export function expirePendingAction(action: PendingAction, now: Date): PendingAction {
  return {
    ...action,
    status: "expired",
    updatedAt: now
  };
}
