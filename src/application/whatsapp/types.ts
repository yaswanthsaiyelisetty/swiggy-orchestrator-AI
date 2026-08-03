export type WhatsAppInboundMessageType = "text" | "interactive" | "unknown";

export interface WhatsAppInteractiveSelection {
  kind: "button_reply" | "list_reply";
  id: string;
  title: string | undefined;
}

export interface IncomingWhatsAppMessage {
  messageId: string;
  from: string;
  timestamp: Date | undefined;
  type: WhatsAppInboundMessageType;
  rawType: string;
  text: string | undefined;
  interactiveSelection: WhatsAppInteractiveSelection | undefined;
  correlationId: string;
}

export interface WhatsAppStatusUpdate {
  messageId: string;
  recipientId: string | undefined;
  status: string;
  timestamp: Date | undefined;
}

export interface ParsedWhatsAppWebhookEvent {
  object: string | undefined;
  messages: readonly IncomingWhatsAppMessage[];
  statusUpdates: readonly WhatsAppStatusUpdate[];
}

export interface SendWhatsAppTextMessageInput {
  to: string;
  body: string;
  replyToMessageId: string | undefined;
  previewUrl?: boolean;
  correlationId: string | undefined;
}

export type SendWhatsAppMessageResult =
  | {
      accepted: true;
      providerMessageId: string | undefined;
    }
  | {
      accepted: false;
      reason: "not_configured" | "provider_rejected" | "network_error";
      statusCode: number | undefined;
      safeError: string | undefined;
    };

export interface WhatsAppOutboundClient {
  sendTextMessage(input: SendWhatsAppTextMessageInput): Promise<SendWhatsAppMessageResult>;
}
