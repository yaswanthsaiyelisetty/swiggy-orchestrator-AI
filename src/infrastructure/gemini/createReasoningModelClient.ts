import type { AppConfig } from "../../config/environment.js";
import type { ReasoningModelClient } from "../../application/reasoning/index.js";
import { GoogleGenAIReasoningClient } from "./geminiReasoningClient.js";
import { NoopReasoningModelClient } from "./noopReasoningModelClient.js";

export function createReasoningModelClient(config: AppConfig): ReasoningModelClient {
  if (!config.gemini.apiKey) {
    return new NoopReasoningModelClient();
  }

  return new GoogleGenAIReasoningClient({
    apiKey: config.gemini.apiKey,
    model: config.gemini.model
  });
}
