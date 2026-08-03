import { MessageDeduplicator } from "../application/conversation/messageDeduplicator.js";
import { PendingActionConfirmationService } from "../application/conversation/confirmationService.js";
import { FoodOrderingService } from "../application/food/foodOrderingService.js";
import { InstamartOrderingService } from "../application/instamart/instamartOrderingService.js";
import { GeminiReasoningService } from "../application/reasoning/reasoningService.js";
import { SwiggyOAuthService } from "../application/authentication/swiggyOAuthService.js";
import { WhatsAppWebhookHandler } from "../application/whatsapp/webhookHandler.js";
import { loadConfig, type AppConfig } from "../config/environment.js";
import { createLogger } from "../infrastructure/observability/logger.js";
import { InMemoryMessageDedupStore } from "../infrastructure/persistence/memory/inMemoryConversationStores.js";
import {
  InMemoryOAuthStateStore,
  InMemorySwiggyTokenStore
} from "../infrastructure/persistence/memory/inMemoryOAuthStores.js";
import { InMemoryPendingActionStore } from "../infrastructure/persistence/memory/inMemoryPendingActionStore.js";
import { createReasoningModelClient } from "../infrastructure/gemini/createReasoningModelClient.js";
import { createTokenCipher } from "../infrastructure/security/tokenCipher.js";
import {
  getSwiggyMcpEndpoints,
  getSwiggyOAuthEndpoints
} from "../infrastructure/swiggy/endpoints.js";
import { SwiggyFoodMcpGateway } from "../infrastructure/swiggy/foodMcpGateway.js";
import { SwiggyInstamartMcpGateway } from "../infrastructure/swiggy/instamartMcpGateway.js";
import { SwiggyMcpClient } from "../infrastructure/swiggy/mcpClient.js";
import { SwiggyOAuthHttpClient } from "../infrastructure/swiggy/oauthClient.js";
import { createWhatsAppOutboundClient } from "../infrastructure/whatsapp/createWhatsAppOutboundClient.js";
import { createHttpApp } from "../transport/http/createHttpApp.js";

export interface AppContainer {
  config: AppConfig;
  logger: ReturnType<typeof createLogger>;
  reasoningService: GeminiReasoningService;
  swiggyOAuthService: SwiggyOAuthService;
  swiggyMcpClient: SwiggyMcpClient;
  foodOrderingService: FoodOrderingService;
  instamartOrderingService: InstamartOrderingService;
  whatsappWebhookHandler: WhatsAppWebhookHandler;
  httpApp: ReturnType<typeof createHttpApp>;
}

export function createContainer(env: NodeJS.ProcessEnv = process.env): AppContainer {
  const config = loadConfig(env);
  const logger = createLogger(config);
  const messageDeduplicator = new MessageDeduplicator({
    store: new InMemoryMessageDedupStore(),
    ttlSeconds: config.whatsapp.webhookDedupTtlSeconds
  });
  const reasoningService = new GeminiReasoningService({
    modelClient: createReasoningModelClient(config)
  });
  const tokenCipher = createTokenCipher(config.persistence.tokenEncryptionKey);
  const oauthClient = new SwiggyOAuthHttpClient({
    ...getSwiggyOAuthEndpoints(config),
    clientId: config.swiggy.oauthClientId,
    clientName: config.swiggy.oauthClientName
  });
  const swiggyOAuthService = new SwiggyOAuthService({
    redirectUri: config.swiggy.oauthRedirectUri,
    scope: config.swiggy.oauthScopes,
    stateTtlSeconds: config.swiggy.oauthStateTtlSeconds,
    oauthClient,
    stateStore: new InMemoryOAuthStateStore(),
    tokenStore: new InMemorySwiggyTokenStore(tokenCipher)
  });
  const swiggyMcpClient = new SwiggyMcpClient({
    endpoints: getSwiggyMcpEndpoints(config),
    timeoutMs: config.swiggy.mcpTimeoutMs
  });
  const foodOrderingService = new FoodOrderingService({
    gateway: new SwiggyFoodMcpGateway(swiggyMcpClient),
    confirmationService: new PendingActionConfirmationService(new InMemoryPendingActionStore())
  });
  const instamartOrderingService = new InstamartOrderingService({
    gateway: new SwiggyInstamartMcpGateway(swiggyMcpClient),
    confirmationService: new PendingActionConfirmationService(new InMemoryPendingActionStore())
  });
  const whatsappWebhookHandler = new WhatsAppWebhookHandler({
    deduplicator: messageDeduplicator,
    outboundClient: createWhatsAppOutboundClient(config)
  });
  const httpApp = createHttpApp({
    config,
    logger,
    foodOrderingService,
    instamartOrderingService,
    swiggyOAuthService,
    whatsappWebhookHandler
  });

  return {
    config,
    logger,
    reasoningService,
    swiggyOAuthService,
    swiggyMcpClient,
    foodOrderingService,
    instamartOrderingService,
    whatsappWebhookHandler,
    httpApp
  };
}
