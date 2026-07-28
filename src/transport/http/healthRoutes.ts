import { Router } from "express";

import { COMMERCE_MODULE_BOUNDARIES } from "../../application/commerce/moduleBoundaries.js";
import type { AppConfig } from "../../config/environment.js";
import { destructiveOperationsEnabled } from "../../domain/shared/runtimeMode.js";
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
      modules: COMMERCE_MODULE_BOUNDARIES
    });
  });

  return router;
}
