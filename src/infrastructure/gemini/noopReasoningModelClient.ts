import {
  createFallbackReasoningOutput,
  type ReasoningModelClient,
  type ReasoningModelRequest
} from "../../application/reasoning/index.js";

export class NoopReasoningModelClient implements ReasoningModelClient {
  public async generateJson(_request: ReasoningModelRequest): Promise<unknown> {
    return createFallbackReasoningOutput({
      refusalReason: "Gemini API key is not configured.",
      responseDraft:
        "I can help once Gemini is configured; for now, please share whether this is for Food, Instamart, or Dineout."
    });
  }
}
