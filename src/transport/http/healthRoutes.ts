import { Router } from "express";

import { COMMERCE_MODULE_BOUNDARIES } from "../../application/commerce/moduleBoundaries.js";
import type { AppConfig } from "../../config/environment.js";
import { destructiveOperationsEnabled } from "../../domain/shared/runtimeMode.js";
import { listSwiggyMcpTools } from "../../domain/swiggy/mcpTools.js";
import { getSwiggyMcpEndpoints } from "../../infrastructure/swiggy/endpoints.js";

export function createHealthRouter(config: AppConfig): Router {
  const router = Router();

  router.get("/healthz", (_request, response) => {
    response.status(200).json({
      status: "ok",
      service: "swiggy-ai-concierge",
      environment: config.app.env,
      timestamp: new Date().toISOString()
    });
  });

  router.get("/readyz", (_request, response) => {
    response.status(200).json({
      status: "ready",
      runtimeMode: config.app.runtimeMode,
      destructiveOperationsEnabled: destructiveOperationsEnabled(config.app.runtimeMode, {
        enableLiveTransactions: config.safety.enableLiveTransactions,
        enableOrderPlacement: config.safety.enableOrderPlacement,
        enableBooking: config.safety.enableBooking
      }),
      swiggyEndpoints: getSwiggyMcpEndpoints(config),
      whatsapp: {
        webhookVerifyConfigured: Boolean(config.whatsapp.verifyToken),
        signatureConfigured: Boolean(config.whatsapp.appSecret),
        outboundConfigured: Boolean(config.whatsapp.phoneNumberId && config.whatsapp.accessToken)
      },
      gemini: {
        configured: Boolean(config.gemini.apiKey),
        model: config.gemini.model
      },
      oauth: {
        redirectUriConfigured: Boolean(config.swiggy.oauthRedirectUri),
        clientIdConfigured: Boolean(config.swiggy.oauthClientId),
        dynamicClientRegistrationEnabled: !config.swiggy.oauthClientId,
        scope: config.swiggy.oauthScopes,
        stateTtlSeconds: config.swiggy.oauthStateTtlSeconds,
        tokenEncryptionConfigured: Boolean(config.persistence.tokenEncryptionKey)
      },
      mcp: {
        timeoutMs: config.swiggy.mcpTimeoutMs,
        allowlistedTools: {
          food: listSwiggyMcpTools("food").length,
          instamart: listSwiggyMcpTools("instamart").length,
          dineout: listSwiggyMcpTools("dineout").length
        }
      },
      food: {
        implemented: true,
        phase: 6,
        orderPlacementCapInr: 1_000,
        paymentMethod: "COD"
      },
      instamart: {
        implemented: true,
        phase: 7,
        checkoutCapInr: 1_000,
        minimumOrderInr: 99,
        paymentMethod: "Cash"
      },
      modules: COMMERCE_MODULE_BOUNDARIES
    });
  });

  return router;
}
