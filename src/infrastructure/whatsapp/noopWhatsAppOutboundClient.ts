import type {
  SendWhatsAppMessageResult,
  SendWhatsAppTextMessageInput,
  WhatsAppOutboundClient
} from "../../application/whatsapp/types.js";

export class NoopWhatsAppOutboundClient implements WhatsAppOutboundClient {
  public async sendTextMessage(
    _input: SendWhatsAppTextMessageInput
  ): Promise<SendWhatsAppMessageResult> {
    return {
      accepted: false,
      reason: "not_configured",
      statusCode: undefined,
      safeError: "WhatsApp outbound credentials are not configured."
    };
  }
}
