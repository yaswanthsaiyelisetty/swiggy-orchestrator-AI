import { loadConfig, type AppConfig } from "../config/environment.js";
import { createLogger } from "../infrastructure/observability/logger.js";
import { createHttpApp } from "../transport/http/createHttpApp.js";

export interface AppContainer {
  config: AppConfig;
  logger: ReturnType<typeof createLogger>;
  httpApp: ReturnType<typeof createHttpApp>;
}

export function createContainer(env: NodeJS.ProcessEnv = process.env): AppContainer {
  const config = loadConfig(env);
  const logger = createLogger(config);
  const httpApp = createHttpApp({ config, logger });

  return {
    config,
    logger,
    httpApp
  };
}
