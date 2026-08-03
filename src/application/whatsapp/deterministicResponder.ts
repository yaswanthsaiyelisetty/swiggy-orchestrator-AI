import type { IncomingWhatsAppMessage } from "./types.js";

export function createDeterministicWhatsAppReply(message: IncomingWhatsAppMessage): string {
  const userText = message.text?.trim();

  if (userText && userText.length > 0) {
    return "Received your WhatsApp message.";
  }

  if (message.interactiveSelection) {
    return "Received your WhatsApp selection.";
  }

  return "Received your WhatsApp update.";
}
