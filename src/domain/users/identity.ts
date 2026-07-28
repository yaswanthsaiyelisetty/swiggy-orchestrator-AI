import { DomainError } from "../shared/errors.js";

type Brand<Value, Name extends string> = Value & { readonly __brand: Name };

export type UserId = Brand<string, "UserId">;
export type SessionId = Brand<string, "SessionId">;
export type ChannelUserId = Brand<string, "ChannelUserId">;
export type MessageId = Brand<string, "MessageId">;
export type CorrelationId = Brand<string, "CorrelationId">;
export type PendingActionId = Brand<string, "PendingActionId">;

function createIdentity<Name extends string>(name: Name, value: string): Brand<string, Name> {
  const normalized = value.trim();

  if (normalized.length === 0) {
    throw new DomainError({
      code: "IDENTITY_EMPTY",
      category: "input",
      message: `${name} must not be empty.`,
      severity: "warn",
      correlationId: undefined
    });
  }

  return normalized as Brand<string, Name>;
}

export const createUserId = (value: string): UserId => createIdentity("UserId", value);
export const createSessionId = (value: string): SessionId => createIdentity("SessionId", value);
export const createChannelUserId = (value: string): ChannelUserId =>
  createIdentity("ChannelUserId", value);
export const createMessageId = (value: string): MessageId => createIdentity("MessageId", value);
export const createCorrelationId = (value: string): CorrelationId =>
  createIdentity("CorrelationId", value);
export const createPendingActionId = (value: string): PendingActionId =>
  createIdentity("PendingActionId", value);
