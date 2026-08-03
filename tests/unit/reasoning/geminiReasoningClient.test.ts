import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  GoogleGenAIReasoningClient,
  extractGeminiResponseText,
  type GoogleGenAIGenerateContentClient
} from "../../../src/infrastructure/gemini/index.js";

describe("GoogleGenAIReasoningClient", () => {
  it("requests JSON with a response schema and parses the model response", async () => {
    const calls: unknown[] = [];
    const fakeClient: GoogleGenAIGenerateContentClient = {
      models: {
        async generateContent(request) {
          calls.push(request);
          return {
            text: JSON.stringify({
              intents: [
                {
                  domain: "INSTAMART",
                  action: "SEARCH_OPTIONS",
                  confidence: 0.76,
                  entities: {
                    query: "coffee"
                  },
                  clarificationRequired: false,
                  confirmationRequired: false
                }
              ],
              safety: {
                promptInjectionDetected: false,
                unsafeRequest: false
              }
            })
          };
        }
      }
    };
    const client = new GoogleGenAIReasoningClient({
      apiKey: "test-key",
      model: "gemini-test",
      client: fakeClient
    });

    const output = await client.generateJson({
      systemInstruction: "system",
      userPrompt: '{"userMessage":"coffee"}',
      responseJsonSchema: {
        type: "object"
      }
    });

    assert.equal(calls.length, 1);
    assert.deepEqual(output, {
      intents: [
        {
          domain: "INSTAMART",
          action: "SEARCH_OPTIONS",
          confidence: 0.76,
          entities: {
            query: "coffee"
          },
          clarificationRequired: false,
          confirmationRequired: false
        }
      ],
      safety: {
        promptInjectionDetected: false,
        unsafeRequest: false
      }
    });

    const request = calls[0] as {
      model?: string;
      contents?: string;
      config?: {
        systemInstruction?: string;
        responseMimeType?: string;
        responseJsonSchema?: unknown;
        temperature?: number;
      };
    };
    assert.equal(request.model, "gemini-test");
    assert.equal(request.contents, '{"userMessage":"coffee"}');
    assert.equal(request.config?.systemInstruction, "system");
    assert.equal(request.config?.responseMimeType, "application/json");
    assert.deepEqual(request.config?.responseJsonSchema, {
      type: "object"
    });
    assert.equal(request.config?.temperature, 0.1);
  });

  it("extracts text from property and method shaped SDK responses", () => {
    assert.equal(extractGeminiResponseText({ text: "plain" }), "plain");
    assert.equal(
      extractGeminiResponseText({
        text: () => "from-method"
      }),
      "from-method"
    );
  });

  it("rejects empty or malformed JSON responses", async () => {
    const fakeClient: GoogleGenAIGenerateContentClient = {
      models: {
        async generateContent() {
          return {
            text: "not-json"
          };
        }
      }
    };
    const client = new GoogleGenAIReasoningClient({
      apiKey: "test-key",
      model: "gemini-test",
      client: fakeClient
    });

    await assert.rejects(() =>
      client.generateJson({
        systemInstruction: "system",
        userPrompt: "{}",
        responseJsonSchema: {
          type: "object"
        }
      })
    );
    assert.throws(() => extractGeminiResponseText({ text: "   " }));
  });
});
