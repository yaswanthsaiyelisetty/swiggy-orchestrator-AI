import { Router } from "express";

import type { WhatsAppWebhookHandler } from "../../application/whatsapp/webhookHandler.js";
import type { AppConfig } from "../../config/environment.js";
import { getRawBody } from "./rawBody.js";
import { validateWhatsAppSignature } from "../whatsapp/signature.js";
import { verifyWhatsAppWebhookChallenge } from "../whatsapp/webhookChallenge.js";
import { parseWhatsAppWebhookPayload } from "../whatsapp/webhookPayloadParser.js";

export interface WhatsAppWebhookRouterDependencies {
  config: AppConfig;
  handler: WhatsAppWebhookHandler;
}

function readQueryString(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return undefined;
}

function requireWebhookSignature(config: AppConfig): boolean {
  return (
    config.app.env === "production" ||
    config.app.env === "staging" ||
    Boolean(config.whatsapp.appSecret)
  );
}

export function createWhatsAppWebhookRouter({
  config,
  handler
}: WhatsAppWebhookRouterDependencies): Router {
  const router = Router();

  router.get("/webhooks/whatsapp", (request, response) => {
    const verification = verifyWhatsAppWebhookChallenge({
      mode: readQueryString(request.query["hub.mode"]),
      verifyToken: readQueryString(request.query["hub.verify_token"]),
      challenge: readQueryString(request.query["hub.challenge"]),
      expectedVerifyToken: config.whatsapp.verifyToken
    });

    if (!verification.ok) {
      const statusCode = verification.reason === "missing_verify_token" ? 503 : 403;

      response.status(statusCode).json({
        error: {
          code: "WHATSAPP_WEBHOOK_VERIFICATION_FAILED",
          reason: verification.reason
        }
      });
      return;
    }

    response.status(200).type("text/plain").send(verification.challenge);
  });

  router.post("/webhooks/whatsapp", async (request, response) => {
    const signatureValidation = validateWhatsAppSignature({
      rawBody: getRawBody(request),
      appSecret: config.whatsapp.appSecret,
      providedSignature: request.header("x-hub-signature-256"),
      requireSignature: requireWebhookSignature(config)
    });

    if (!signatureValidation.ok) {
      const statusCode = signatureValidation.reason === "missing_app_secret" ? 503 : 401;

      request.log.warn(
        {
          reason: signatureValidation.reason
        },
        "whatsapp_webhook_signature_rejected"
      );

      response.status(statusCode).json({
        error: {
          code: "WHATSAPP_WEBHOOK_SIGNATURE_REJECTED",
          reason: signatureValidation.reason
        }
      });
      return;
    }

    const event = parseWhatsAppWebhookPayload(request.body);
    const result = await handler.handle(event);

    response.status(200).json({
      status: "received",
      signature: signatureValidation.skipped ? "skipped" : "verified",
      receivedMessages: result.receivedMessages,
      acceptedMessages: result.acceptedMessages,
      duplicateMessages: result.duplicateMessages,
      statusUpdates: result.statusUpdates,
      replies: result.replies.map((reply) => ({
        inboundMessageId: reply.inboundMessageId,
        accepted: reply.result.accepted,
        reason: reply.result.accepted ? undefined : reply.result.reason
      }))
    });
  });

  return router;
}
