import pino, { type Logger, type LoggerOptions } from "pino";

import type { AppConfig } from "../../config/environment.js";

const REDACTED_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers.set-cookie",
  "whatsapp.accessToken",
  "gemini.apiKey",
  "persistence.tokenEncryptionKey",
  "*.accessToken",
  "*.refreshToken",
  "*.authCode",
  "*.pkceVerifier"
] as const;

export function createLogger(config: AppConfig): Logger {
  const options: LoggerOptions = {
    level: config.app.logLevel,
    redact: {
      paths: [...REDACTED_PATHS],
      censor: "[REDACTED]"
    },
    base: {
      service: "swiggy-ai-concierge",
      environment: config.app.env
    }
  };

  return pino(options);
}
