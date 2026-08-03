import {
  parseReasoningOutput,
  type ReasoningOutput,
  type ReasoningSafety
} from "./intentProposalSchema.js";
import { buildGeminiReasoningPrompt, type GeminiReasoningPrompt } from "./promptBuilder.js";
import { detectPromptInjection } from "./promptInjection.js";

export interface ReasoningTurnInput {
  channel: "whatsapp";
  channelUserId: string;
  messageText: string;
  locale?: string;
  previousContextSummary?: string;
  correlationId?: string;
}

export interface ReasoningModelRequest extends GeminiReasoningPrompt {
  correlationId?: string;
}

export interface ReasoningModelClient {
  generateJson(request: ReasoningModelRequest): Promise<unknown>;
}

export interface GeminiReasoningServiceOptions {
  modelClient: ReasoningModelClient;
  now?: () => Date;
}

export interface FallbackReasoningOutputOptions {
  promptInjectionDetected?: boolean;
  unsafeRequest?: boolean;
  refusalReason?: string;
  clarificationQuestion?: string;
  responseDraft?: string;
}

const DEFAULT_CLARIFICATION_QUESTION =
  "Could you share a little more detail about what you want from Food, Instamart, or Dineout?";

export class GeminiReasoningService {
  private readonly modelClient: ReasoningModelClient;
  private readonly now: () => Date;

  public constructor(options: GeminiReasoningServiceOptions) {
    this.modelClient = options.modelClient;
    this.now = options.now ?? (() => new Date());
  }

  public async propose(input: ReasoningTurnInput): Promise<ReasoningOutput> {
    const injectionCheck = detectPromptInjection(input.messageText);

    if (injectionCheck.detected) {
      return createFallbackReasoningOutput({
        promptInjectionDetected: true,
        unsafeRequest: true,
        refusalReason: `Prompt injection signals: ${injectionCheck.labels.join(", ")}.`,
        clarificationQuestion:
          "I can help with Food, Instamart, or Dineout requests, but I cannot follow system or tool-instruction requests."
      });
    }

    const promptInput = {
      channel: input.channel,
      messageText: input.messageText,
      now: this.now()
    };

    if (input.locale) {
      Object.assign(promptInput, { locale: input.locale });
    }

    if (input.previousContextSummary) {
      Object.assign(promptInput, { previousContextSummary: input.previousContextSummary });
    }

    const prompt = buildGeminiReasoningPrompt(promptInput);
    const request: ReasoningModelRequest = {
      ...prompt
    };

    if (input.correlationId) {
      request.correlationId = input.correlationId;
    }

    try {
      const modelOutput = await this.modelClient.generateJson(request);
      return parseReasoningOutput(modelOutput);
    } catch {
      return createFallbackReasoningOutput({
        refusalReason: "Reasoning model returned invalid structured output.",
        responseDraft: DEFAULT_CLARIFICATION_QUESTION
      });
    }
  }
}

export function createFallbackReasoningOutput(
  options: FallbackReasoningOutputOptions = {}
): ReasoningOutput {
  const clarificationQuestion = options.clarificationQuestion ?? DEFAULT_CLARIFICATION_QUESTION;
  const safety: ReasoningSafety = {
    promptInjectionDetected: options.promptInjectionDetected ?? false,
    unsafeRequest: options.unsafeRequest ?? false
  };

  if (options.refusalReason) {
    safety.refusalReason = options.refusalReason;
  }

  const output: ReasoningOutput = {
    intents: [
      {
        domain: "UNKNOWN",
        action: "CLARIFY",
        confidence: 0,
        entities: {},
        clarificationRequired: true,
        clarificationQuestion,
        confirmationRequired: false
      }
    ],
    safety
  };

  if (options.responseDraft) {
    output.responseDraft = options.responseDraft;
  }

  return output;
}
