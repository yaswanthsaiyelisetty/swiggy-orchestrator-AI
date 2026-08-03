import { DomainError } from "../../domain/shared/errors.js";
import type {
  IncomingWhatsAppMessage,
  ParsedWhatsAppWebhookEvent,
  WhatsAppInteractiveSelection,
  WhatsAppStatusUpdate
} from "../../application/whatsapp/types.js";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : undefined;
}

function asArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function parseTimestamp(value: unknown): Date | undefined {
  const raw = typeof value === "number" ? value : Number(asString(value));

  if (!Number.isFinite(raw) || raw <= 0) {
    return undefined;
  }

  return new Date(raw * 1000);
}

function parseInteractiveSelection(message: JsonRecord): WhatsAppInteractiveSelection | undefined {
  const interactive = asRecord(message.interactive);
  const button = asRecord(message.button);

  if (interactive) {
    const interactiveType = asString(interactive.type);

    if (interactiveType === "button_reply") {
      const buttonReply = asRecord(interactive.button_reply);
      const id = asString(buttonReply?.id);

      if (id) {
        return {
          kind: "button_reply",
          id,
          title: asString(buttonReply?.title)
        };
      }
    }

    if (interactiveType === "list_reply") {
      const listReply = asRecord(interactive.list_reply);
      const id = asString(listReply?.id);

      if (id) {
        return {
          kind: "list_reply",
          id,
          title: asString(listReply?.title)
        };
      }
    }
  }

  if (button) {
    const id = asString(button.payload);

    if (id) {
      return {
        kind: "button_reply",
        id,
        title: asString(button.text)
      };
    }
  }

  return undefined;
}

function parseMessage(messageValue: unknown): IncomingWhatsAppMessage {
  const message = asRecord(messageValue);
  const messageId = asString(message?.id);
  const from = asString(message?.from);

  if (!message || !messageId || !from) {
    throw new DomainError({
      code: "WHATSAPP_MESSAGE_MALFORMED",
      category: "input",
      message: "WhatsApp message payload is missing required identifiers.",
      severity: "warn",
      correlationId: undefined
    });
  }

  const rawType = asString(message.type) ?? "unknown";
  const textBody = asString(asRecord(message.text)?.body);
  const interactiveSelection = parseInteractiveSelection(message);
  const type = textBody ? "text" : interactiveSelection ? "interactive" : "unknown";

  return {
    messageId,
    from,
    timestamp: parseTimestamp(message.timestamp),
    type,
    rawType,
    text: textBody,
    interactiveSelection,
    correlationId: `wa:${messageId}`
  };
}

function parseStatusUpdate(statusValue: unknown): WhatsAppStatusUpdate | undefined {
  const status = asRecord(statusValue);
  const messageId = asString(status?.id);
  const state = asString(status?.status);

  if (!messageId || !state) {
    return undefined;
  }

  return {
    messageId,
    recipientId: asString(status?.recipient_id),
    status: state,
    timestamp: parseTimestamp(status?.timestamp)
  };
}

export function parseWhatsAppWebhookPayload(payload: unknown): ParsedWhatsAppWebhookEvent {
  const root = asRecord(payload);

  if (!root) {
    throw new DomainError({
      code: "WHATSAPP_WEBHOOK_MALFORMED",
      category: "input",
      message: "WhatsApp webhook payload must be a JSON object.",
      severity: "warn",
      correlationId: undefined
    });
  }

  const messages: IncomingWhatsAppMessage[] = [];
  const statusUpdates: WhatsAppStatusUpdate[] = [];

  for (const entryValue of asArray(root.entry)) {
    const entry = asRecord(entryValue);

    for (const changeValue of asArray(entry?.changes)) {
      const change = asRecord(changeValue);
      const value = asRecord(change?.value);

      for (const message of asArray(value?.messages)) {
        messages.push(parseMessage(message));
      }

      for (const status of asArray(value?.statuses)) {
        const parsed = parseStatusUpdate(status);

        if (parsed) {
          statusUpdates.push(parsed);
        }
      }
    }
  }

  return {
    object: asString(root.object),
    messages,
    statusUpdates
  };
}
