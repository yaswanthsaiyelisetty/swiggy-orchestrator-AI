import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";

import type { SwiggyOAuthService } from "../../application/authentication/index.js";
import type { FoodOrderingService } from "../../application/food/index.js";
import type { InstamartOrderingService } from "../../application/instamart/index.js";
import type { WhatsAppWebhookHandler } from "../../application/whatsapp/webhookHandler.js";
import type { AppConfig } from "../../config/environment.js";
import { toSafeErrorEnvelope, type SafeErrorEnvelope } from "../../domain/shared/errors.js";
import { createFoodRouter } from "./foodRoutes.js";
import { createHealthRouter } from "./healthRoutes.js";
import { createInstamartRouter } from "./instamartRoutes.js";
import { createOAuthRouter } from "./oauthRoutes.js";
import { captureRawBody } from "./rawBody.js";
import { createWhatsAppWebhookRouter } from "./whatsappWebhookRoutes.js";

export interface HttpAppDependencies {
  config: AppConfig;
  logger: Logger;
  foodOrderingService?: FoodOrderingService;
  instamartOrderingService?: InstamartOrderingService;
  swiggyOAuthService: SwiggyOAuthService;
  whatsappWebhookHandler: WhatsAppWebhookHandler;
}

export function createHttpApp({
  config,
  logger,
  foodOrderingService,
  instamartOrderingService,
  swiggyOAuthService,
  whatsappWebhookHandler
}: HttpAppDependencies): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb", verify: captureRawBody }));
  app.use(
    pinoHttp({
      logger
    })
  );

  app.use(createHealthRouter(config));
  app.use(createOAuthRouter({ swiggyOAuthService }));

  if (foodOrderingService) {
    app.use(createFoodRouter({ foodOrderingService, swiggyOAuthService }));
  }

  if (instamartOrderingService) {
    app.use(createInstamartRouter({ instamartOrderingService, swiggyOAuthService }));
  }

  app.use(createWhatsAppWebhookRouter({ config, handler: whatsappWebhookHandler }));

  app.use((_request, response) => {
    response.status(404).json({
      error: {
        code: "HTTP_NOT_FOUND",
        message: "Route not found."
      }
    });
  });

  app.use((error: unknown, request: Request, response: Response, _next: NextFunction) => {
    const correlationId = request.id ? String(request.id) : undefined;
    const safeError = toHttpSafeErrorEnvelope(error, correlationId);
    const requestLogger = request.log ?? logger;

    requestLogger.error({ err: error, safeError }, "request_failed");

    response.status(toHttpStatus(safeError.category)).json({
      error: safeError
    });
  });

  return app;
}

function toHttpStatus(category: ReturnType<typeof toSafeErrorEnvelope>["category"]): number {
  switch (category) {
    case "input":
      return 400;
    case "authentication":
      return 401;
    case "safety":
      return 403;
    case "external_service":
      return 502;
    case "commerce_domain":
      return 409;
    case "persistence":
    case "internal":
      return 500;
  }
}

function toHttpSafeErrorEnvelope(
  error: unknown,
  fallbackCorrelationId?: string
): SafeErrorEnvelope {
  if (isMalformedJsonBodyError(error)) {
    return {
      code: "HTTP_INVALID_JSON_BODY",
      category: "input",
      message: "Request body must be valid JSON.",
      severity: "warn",
      correlationId: fallbackCorrelationId
    };
  }

  return toSafeErrorEnvelope(error, fallbackCorrelationId);
}

function isMalformedJsonBodyError(error: unknown): boolean {
  if (!(error instanceof SyntaxError)) {
    return false;
  }

  const details = error as { status?: number; type?: string };

  return details.status === 400 && details.type === "entity.parse.failed";
}
