export { createContainer } from "./bootstrap/createContainer.js";
export { loadConfig, type AppConfig } from "./config/environment.js";
export { COMMERCE_MODULE_BOUNDARIES } from "./application/commerce/moduleBoundaries.js";
export {
  CONVERSATION_MODULE_BOUNDARY,
  ConversationSessionLifecycle,
  MessageDeduplicator,
  PendingActionConfirmationService
} from "./application/conversation/index.js";
export { SUPPORTED_DOMAINS, type CommerceDomain } from "./domain/shared/domain.js";
export { DomainError, toSafeErrorEnvelope } from "./domain/shared/errors.js";
export {
  CONVERSATION_STATES,
  getEntryStateForDomain,
  getStateDomain,
  isConversationState,
  type ConversationState
} from "./domain/conversation/states.js";
export {
  validateTransition,
  type TransitionAuthorization
} from "./domain/conversation/transitions.js";
