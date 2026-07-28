import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";

import type { AppConfig } from "../../config/environment.js";
import { toSafeErrorEnvelope } from "../../domain/shared/errors.js";
import { createHealthRouter } from "./healthRoutes.js";

export interface HttpAppDependencies {
  config: AppConfig;
  logger: Logger;
}

export function createHttpApp({ config, logger }: HttpAppDependencies): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));
  app.use(
    pinoHttp({
      logger
    })
  );

  app.use(createHealthRouter(config));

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
    const safeError = toSafeErrorEnvelope(error, correlationId);

    request.log.error({ err: error, safeError }, "request_failed");

    response.status(safeError.category === "input" ? 400 : 500).json({
      error: safeError
    });
  });

  return app;
}
