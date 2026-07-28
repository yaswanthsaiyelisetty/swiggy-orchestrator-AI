export interface ConversationModuleBoundary {
  backendOwnsStateTransitions: boolean;
  separatesDomainConfirmations: boolean;
  phase: number;
  implemented: boolean;
}

export const CONVERSATION_MODULE_BOUNDARY: ConversationModuleBoundary = {
  backendOwnsStateTransitions: true,
  separatesDomainConfirmations: true,
  phase: 2,
  implemented: true
};

export {
  PendingActionConfirmationService,
  type ConfirmationService
} from "./confirmationService.js";
export { MessageDeduplicator } from "./messageDeduplicator.js";
export { ConversationSessionLifecycle } from "./sessionLifecycle.js";
