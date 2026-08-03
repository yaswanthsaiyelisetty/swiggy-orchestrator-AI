import { MessageDeduplicator } from "../conversation/messageDeduplicator.js";
import type {
  IncomingWhatsAppMessage,
  ParsedWhatsAppWebhookEvent,
  SendWhatsAppMessageResult,
  WhatsAppOutboundClient
} from "./types.js";
import { createDeterministicWhatsAppReply } from "./deterministicResponder.js";

export interface WhatsAppWebhookHandlerOptions {
  deduplicator: MessageDeduplicator;
  outboundClient: WhatsAppOutboundClient;
  createReply?: (message: IncomingWhatsAppMessage) => string | undefined;
}

export interface WhatsAppReplyAttempt {
  inboundMessageId: string;
  result: SendWhatsAppMessageResult;
}

export interface WhatsAppWebhookHandleResult {
  receivedMessages: number;
  acceptedMessages: number;
  duplicateMessages: number;
  statusUpdates: number;
  replies: readonly WhatsAppReplyAttempt[];
}

export class WhatsAppWebhookHandler {
  private readonly deduplicator: MessageDeduplicator;
  private readonly outboundClient: WhatsAppOutboundClient;
  private readonly createReply: (message: IncomingWhatsAppMessage) => string | undefined;

  public constructor(options: WhatsAppWebhookHandlerOptions) {
    this.deduplicator = options.deduplicator;
    this.outboundClient = options.outboundClient;
    this.createReply = options.createReply ?? createDeterministicWhatsAppReply;
  }

  public async handle(event: ParsedWhatsAppWebhookEvent): Promise<WhatsAppWebhookHandleResult> {
    const replies: WhatsAppReplyAttempt[] = [];
    let acceptedMessages = 0;
    let duplicateMessages = 0;

    for (const message of event.messages) {
      const claim = await this.deduplicator.claim({
        messageId: message.messageId,
        channelUserId: message.from
      });

      if (!claim.accepted) {
        duplicateMessages += 1;
        continue;
      }

      acceptedMessages += 1;
      const body = this.createReply(message);

      if (!body) {
        continue;
      }

      const result = await this.outboundClient.sendTextMessage({
        to: message.from,
        body,
        replyToMessageId: message.messageId,
        correlationId: message.correlationId
      });

      replies.push({
        inboundMessageId: message.messageId,
        result
      });
    }

    return {
      receivedMessages: event.messages.length,
      acceptedMessages,
      duplicateMessages,
      statusUpdates: event.statusUpdates.length,
      replies
    };
  }
}
