import { GoogleGenAI } from "@google/genai";

import type {
  ReasoningModelClient,
  ReasoningModelRequest
} from "../../application/reasoning/index.js";

export interface GoogleGenAIGenerateContentClient {
  models: {
    generateContent(request: {
      model: string;
      contents: string;
      config: {
        systemInstruction: string;
        responseMimeType: "application/json";
        responseJsonSchema: unknown;
        temperature: number;
      };
    }): Promise<GeminiGenerateContentResponseLike>;
  };
}

export interface GeminiGenerateContentResponseLike {
  text?: string | (() => string);
}

export interface GoogleGenAIReasoningClientOptions {
  apiKey: string;
  model: string;
  client?: GoogleGenAIGenerateContentClient;
}

export class GoogleGenAIReasoningClient implements ReasoningModelClient {
  private readonly client: GoogleGenAIGenerateContentClient;
  private readonly model: string;

  public constructor(options: GoogleGenAIReasoningClientOptions) {
    this.client =
      options.client ??
      (new GoogleGenAI({ apiKey: options.apiKey }) as GoogleGenAIGenerateContentClient);
    this.model = options.model;
  }

  public async generateJson(request: ReasoningModelRequest): Promise<unknown> {
    const response = await this.client.models.generateContent({
      model: this.model,
      contents: request.userPrompt,
      config: {
        systemInstruction: request.systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema: request.responseJsonSchema,
        temperature: 0.1
      }
    });
    const responseText = extractGeminiResponseText(response);

    try {
      return JSON.parse(responseText);
    } catch {
      throw new Error("Gemini returned invalid JSON.");
    }
  }
}

export function extractGeminiResponseText(response: GeminiGenerateContentResponseLike): string {
  const text = typeof response.text === "function" ? response.text() : response.text;

  if (!text || text.trim().length === 0) {
    throw new Error("Gemini returned an empty response.");
  }

  return text;
}
