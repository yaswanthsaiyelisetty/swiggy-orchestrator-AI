import { z } from "zod";

import type { RuntimeMode } from "../domain/shared/runtimeMode.js";

const booleanStringSchema = z
  .union([z.boolean(), z.string(), z.undefined()])
  .transform((value, context) => {
    if (typeof value === "boolean") {
      return value;
    }

    if (value === undefined || value === "") {
      return false;
    }

    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) {
      return true;
    }

    if (["false", "0", "no", "off"].includes(normalized)) {
      return false;
    }

    context.addIssue({
      code: "custom",
      message: `Expected boolean-like value, received "${value}".`
    });
    return z.NEVER;
  });

const optionalUrlSchema = z
  .string()
  .trim()
  .transform((value) => (value.length === 0 ? undefined : value))
  .pipe(z.string().url().optional());

const environmentSchema = z
  .object({
    APP_ENV: z.enum(["local", "test", "staging", "production"]).default("local"),
    APP_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    DEFAULT_DEV_MODE: z.enum(["mock", "live_read", "live_transaction"]).default("mock"),

    WA_VERIFY_TOKEN: z.string().optional(),
    WA_APP_SECRET: z.string().optional(),
    WA_PHONE_NUMBER_ID: z.string().optional(),
    WA_ACCESS_TOKEN: z.string().optional(),
    WA_API_VERSION: z.string().default("v20.0"),
    WA_GRAPH_BASE_URL: z.string().url().default("https://graph.facebook.com"),
    WA_WEBHOOK_DEDUP_TTL_SECONDS: z.coerce.number().int().positive().default(86_400),

    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().default("gemini-2.5-flash"),

    SWIGGY_MCP_BASE_URL: z.string().url().default("https://mcp.swiggy.com"),
    SWIGGY_MCP_FOOD_URL: z.string().url().default("https://mcp.swiggy.com/food"),
    SWIGGY_MCP_IM_URL: z.string().url().default("https://mcp.swiggy.com/im"),
    SWIGGY_MCP_DINEOUT_URL: z.string().url().default("https://mcp.swiggy.com/dineout"),
    SWIGGY_MCP_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
    SWIGGY_OAUTH_REDIRECT_URI: optionalUrlSchema.optional(),
    SWIGGY_OAUTH_SCOPES: z.string().default("mcp:tools"),
    SWIGGY_OAUTH_CLIENT_ID: z.string().optional(),
    SWIGGY_OAUTH_CLIENT_NAME: z.string().default("Swiggy AI Concierge"),
    SWIGGY_OAUTH_STATE_TTL_SECONDS: z.coerce.number().int().positive().default(600),

    REDIS_URL: optionalUrlSchema.optional(),
    DB_URL: optionalUrlSchema.optional(),
    TOKEN_ENCRYPTION_KEY: z.string().optional(),
    SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(2_592_000),

    ENABLE_LIVE_TRANSACTIONS: booleanStringSchema.default(false),
    ENABLE_ORDER_PLACEMENT: booleanStringSchema.default(false),
    ENABLE_BOOKING: booleanStringSchema.default(false)
  })
  .superRefine((value, context) => {
    if (value.DEFAULT_DEV_MODE === "live_transaction" && !value.ENABLE_LIVE_TRANSACTIONS) {
      context.addIssue({
        code: "custom",
        path: ["ENABLE_LIVE_TRANSACTIONS"],
        message: "ENABLE_LIVE_TRANSACTIONS must be true when DEFAULT_DEV_MODE is live_transaction."
      });
    }

    if (value.ENABLE_ORDER_PLACEMENT && !value.ENABLE_LIVE_TRANSACTIONS) {
      context.addIssue({
        code: "custom",
        path: ["ENABLE_ORDER_PLACEMENT"],
        message: "ENABLE_ORDER_PLACEMENT requires ENABLE_LIVE_TRANSACTIONS."
      });
    }

    if (value.ENABLE_BOOKING && !value.ENABLE_LIVE_TRANSACTIONS) {
      context.addIssue({
        code: "custom",
        path: ["ENABLE_BOOKING"],
        message: "ENABLE_BOOKING requires ENABLE_LIVE_TRANSACTIONS."
      });
    }
  });

export type AppEnvironment = z.infer<typeof environmentSchema>;

export interface AppConfig {
  app: {
    env: AppEnvironment["APP_ENV"];
    port: number;
    logLevel: AppEnvironment["LOG_LEVEL"];
    runtimeMode: RuntimeMode;
    sessionTtlSeconds: number;
  };
  safety: {
    enableLiveTransactions: boolean;
    enableOrderPlacement: boolean;
    enableBooking: boolean;
  };
  whatsapp: {
    verifyToken: string | undefined;
    appSecret: string | undefined;
    phoneNumberId: string | undefined;
    accessToken: string | undefined;
    apiVersion: string;
    graphBaseUrl: string;
    webhookDedupTtlSeconds: number;
  };
  gemini: {
    apiKey: string | undefined;
    model: string;
  };
  swiggy: {
    mcpBaseUrl: string;
    foodUrl: string;
    instamartUrl: string;
    dineoutUrl: string;
    mcpTimeoutMs: number;
    oauthRedirectUri: string | undefined;
    oauthScopes: string;
    oauthClientId: string | undefined;
    oauthClientName: string;
    oauthStateTtlSeconds: number;
  };
  persistence: {
    redisUrl: string | undefined;
    dbUrl: string | undefined;
    tokenEncryptionKey: string | undefined;
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = environmentSchema.parse(env);

  return {
    app: {
      env: parsed.APP_ENV,
      port: parsed.APP_PORT,
      logLevel: parsed.LOG_LEVEL,
      runtimeMode: parsed.DEFAULT_DEV_MODE,
      sessionTtlSeconds: parsed.SESSION_TTL_SECONDS
    },
    safety: {
      enableLiveTransactions: parsed.ENABLE_LIVE_TRANSACTIONS,
      enableOrderPlacement: parsed.ENABLE_ORDER_PLACEMENT,
      enableBooking: parsed.ENABLE_BOOKING
    },
    whatsapp: {
      verifyToken: parsed.WA_VERIFY_TOKEN,
      appSecret: parsed.WA_APP_SECRET,
      phoneNumberId: parsed.WA_PHONE_NUMBER_ID,
      accessToken: parsed.WA_ACCESS_TOKEN,
      apiVersion: parsed.WA_API_VERSION,
      graphBaseUrl: parsed.WA_GRAPH_BASE_URL,
      webhookDedupTtlSeconds: parsed.WA_WEBHOOK_DEDUP_TTL_SECONDS
    },
    gemini: {
      apiKey: parsed.GEMINI_API_KEY,
      model: parsed.GEMINI_MODEL
    },
    swiggy: {
      mcpBaseUrl: parsed.SWIGGY_MCP_BASE_URL,
      foodUrl: parsed.SWIGGY_MCP_FOOD_URL,
      instamartUrl: parsed.SWIGGY_MCP_IM_URL,
      dineoutUrl: parsed.SWIGGY_MCP_DINEOUT_URL,
      mcpTimeoutMs: parsed.SWIGGY_MCP_TIMEOUT_MS,
      oauthRedirectUri: parsed.SWIGGY_OAUTH_REDIRECT_URI,
      oauthScopes: parsed.SWIGGY_OAUTH_SCOPES,
      oauthClientId: parsed.SWIGGY_OAUTH_CLIENT_ID,
      oauthClientName: parsed.SWIGGY_OAUTH_CLIENT_NAME,
      oauthStateTtlSeconds: parsed.SWIGGY_OAUTH_STATE_TTL_SECONDS
    },
    persistence: {
      redisUrl: parsed.REDIS_URL,
      dbUrl: parsed.DB_URL,
      tokenEncryptionKey: parsed.TOKEN_ENCRYPTION_KEY
    }
  };
}
