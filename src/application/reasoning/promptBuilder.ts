import { GEMINI_REASONING_RESPONSE_JSON_SCHEMA } from "./intentProposalSchema.js";
import { sanitizeForReasoningPrompt } from "./promptInjection.js";

export interface BuildGeminiReasoningPromptInput {
  messageText: string;
  channel: "whatsapp";
  locale?: string;
  previousContextSummary?: string;
  now: Date;
}

export interface GeminiReasoningPrompt {
  systemInstruction: string;
  userPrompt: string;
  responseJsonSchema: unknown;
}

const allowedActions = [
  "SEARCH_OPTIONS",
  "SELECT_OPTION",
  "ADD_ITEM",
  "REVIEW_CART",
  "REQUEST_CONFIRMATION",
  "TRACK_ORDER",
  "BOOK_TABLE",
  "CLARIFY",
  "UNSUPPORTED"
].join(", ");

export function buildGeminiReasoningPrompt(
  input: BuildGeminiReasoningPromptInput
): GeminiReasoningPrompt {
  const sanitizedMessage = sanitizeForReasoningPrompt(input.messageText);
  const contextSummary = input.previousContextSummary
    ? sanitizeForReasoningPrompt(input.previousContextSummary, 1_000)
    : "";

  const systemInstruction = [
    "You are the reasoning planner for a WhatsApp-first Swiggy concierge.",
    "Classify each user request into FOOD, INSTAMART, DINEOUT, MULTI_DOMAIN, or UNKNOWN.",
    `Return only the allowed action enum values: ${allowedActions}.`,
    "Extract only user-provided entities and constraints. Do not invent restaurants, prices, slots, addresses, or cart contents.",
    "Never output raw MCP tool names, tool chains, URLs, credentials, auth headers, or executable code.",
    "Never authorize checkout, payment, food order placement, or table booking. Use confirmationRequired for user approvals.",
    "If the request is ambiguous, unsafe, or outside Food, Instamart, and Dineout, return CLARIFY or UNSUPPORTED.",
    "Return valid JSON that conforms exactly to the provided response schema."
  ].join("\n");

  const userPayload = {
    channel: input.channel,
    locale: input.locale ?? "en-IN",
    currentTimeIso: input.now.toISOString(),
    userMessage: sanitizedMessage,
    previousContextSummary: contextSummary
  };

  return {
    systemInstruction,
    userPrompt: JSON.stringify(userPayload),
    responseJsonSchema: GEMINI_REASONING_RESPONSE_JSON_SCHEMA
  };
}
