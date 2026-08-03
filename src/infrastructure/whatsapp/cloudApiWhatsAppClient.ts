import type {
  SendWhatsAppMessageResult,
  SendWhatsAppTextMessageInput,
  WhatsAppOutboundClient
} from "../../application/whatsapp/types.js";

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface WhatsAppCloudApiClientOptions {
  graphBaseUrl: string;
  apiVersion: string;
  phoneNumberId: string;
  accessToken: string;
  fetchImpl?: FetchLike;
}

interface WhatsAppCloudApiSendResponse {
  messages?: readonly { id?: string }[];
}

export class WhatsAppCloudApiClient implements WhatsAppOutboundClient {
  private readonly graphBaseUrl: string;
  private readonly apiVersion: string;
  private readonly phoneNumberId: string;
  private readonly accessToken: string;
  private readonly fetchImpl: FetchLike;

  public constructor(options: WhatsAppCloudApiClientOptions) {
    this.graphBaseUrl = options.graphBaseUrl.replace(/\/+$/, "");
    this.apiVersion = options.apiVersion;
    this.phoneNumberId = options.phoneNumberId;
    this.accessToken = options.accessToken;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  public async sendTextMessage(
    input: SendWhatsAppTextMessageInput
  ): Promise<SendWhatsAppMessageResult> {
    const endpoint = `${this.graphBaseUrl}/${this.apiVersion}/${this.phoneNumberId}/messages`;
    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: input.to,
      context: input.replyToMessageId ? { message_id: input.replyToMessageId } : undefined,
      type: "text",
      text: {
        preview_url: input.previewUrl ?? false,
        body: input.body
      }
    };

    try {
      const response = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        return {
          accepted: false,
          reason: "provider_rejected",
          statusCode: response.status,
          safeError: "WhatsApp Cloud API rejected the outbound message."
        };
      }

      const body = (await response.json()) as WhatsAppCloudApiSendResponse;

      return {
        accepted: true,
        providerMessageId: body.messages?.[0]?.id
      };
    } catch {
      return {
        accepted: false,
        reason: "network_error",
        statusCode: undefined,
        safeError: "WhatsApp Cloud API request failed."
      };
    }
  }
}
