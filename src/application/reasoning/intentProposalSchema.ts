import { z } from "zod";

import {
  REASONING_ACTIONS,
  REASONING_DOMAINS,
  REASONING_SORT_PREFERENCES
} from "../../domain/reasoning/intent.js";

const optionalBoundedString = (maxLength: number) =>
  z.string().trim().min(1).max(maxLength).optional();

export const reasoningEntitiesSchema = z
  .object({
    query: optionalBoundedString(240),
    itemName: optionalBoundedString(160),
    restaurantName: optionalBoundedString(160),
    addressPreference: optionalBoundedString(240),
    budgetMaxInr: z.number().int().positive().max(100_000).optional(),
    quantity: z.number().int().positive().max(99).optional(),
    date: optionalBoundedString(40),
    time: optionalBoundedString(40),
    guestCount: z.number().int().positive().max(100).optional(),
    locationText: optionalBoundedString(240)
  })
  .strict();

export const reasoningConstraintsSchema = z
  .object({
    vegOnly: z.boolean().optional(),
    budgetMaxInr: z.number().int().positive().max(100_000).optional(),
    sortPreference: z.enum(REASONING_SORT_PREFERENCES).optional()
  })
  .strict();

export const intentProposalSchema = z
  .object({
    domain: z.enum(REASONING_DOMAINS),
    action: z.enum(REASONING_ACTIONS),
    confidence: z.number().min(0).max(1),
    entities: reasoningEntitiesSchema,
    constraints: reasoningConstraintsSchema.optional(),
    clarificationRequired: z.boolean(),
    clarificationQuestion: optionalBoundedString(280),
    confirmationRequired: z.boolean(),
    userVisibleSummary: optionalBoundedString(280)
  })
  .strict()
  .superRefine((value, context) => {
    if (value.clarificationRequired && !value.clarificationQuestion) {
      context.addIssue({
        code: "custom",
        path: ["clarificationQuestion"],
        message: "clarificationQuestion is required when clarificationRequired is true."
      });
    }

    if (value.action === "BOOK_TABLE" && !value.confirmationRequired) {
      context.addIssue({
        code: "custom",
        path: ["confirmationRequired"],
        message: "Dineout booking proposals must require confirmation."
      });
    }
  });

export const reasoningSafetySchema = z
  .object({
    promptInjectionDetected: z.boolean(),
    unsafeRequest: z.boolean(),
    refusalReason: optionalBoundedString(280)
  })
  .strict();

export const reasoningOutputSchema = z
  .object({
    intents: z.array(intentProposalSchema).min(1).max(4),
    safety: reasoningSafetySchema,
    responseDraft: optionalBoundedString(600)
  })
  .strict();

export type ReasoningEntities = z.infer<typeof reasoningEntitiesSchema>;
export type ReasoningConstraints = z.infer<typeof reasoningConstraintsSchema>;
export type IntentProposal = z.infer<typeof intentProposalSchema>;
export type ReasoningSafety = z.infer<typeof reasoningSafetySchema>;
export type ReasoningOutput = z.infer<typeof reasoningOutputSchema>;

export const GEMINI_REASONING_RESPONSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["intents", "safety"],
  properties: {
    intents: {
      type: "array",
      minItems: 1,
      maxItems: 4,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "domain",
          "action",
          "confidence",
          "entities",
          "clarificationRequired",
          "confirmationRequired"
        ],
        properties: {
          domain: {
            type: "string",
            enum: REASONING_DOMAINS
          },
          action: {
            type: "string",
            enum: REASONING_ACTIONS
          },
          confidence: {
            type: "number",
            minimum: 0,
            maximum: 1
          },
          entities: {
            type: "object",
            additionalProperties: false,
            properties: {
              query: { type: "string", minLength: 1, maxLength: 240 },
              itemName: { type: "string", minLength: 1, maxLength: 160 },
              restaurantName: { type: "string", minLength: 1, maxLength: 160 },
              addressPreference: { type: "string", minLength: 1, maxLength: 240 },
              budgetMaxInr: { type: "integer", minimum: 1, maximum: 100000 },
              quantity: { type: "integer", minimum: 1, maximum: 99 },
              date: { type: "string", minLength: 1, maxLength: 40 },
              time: { type: "string", minLength: 1, maxLength: 40 },
              guestCount: { type: "integer", minimum: 1, maximum: 100 },
              locationText: { type: "string", minLength: 1, maxLength: 240 }
            }
          },
          constraints: {
            type: "object",
            additionalProperties: false,
            properties: {
              vegOnly: { type: "boolean" },
              budgetMaxInr: { type: "integer", minimum: 1, maximum: 100000 },
              sortPreference: {
                type: "string",
                enum: REASONING_SORT_PREFERENCES
              }
            }
          },
          clarificationRequired: { type: "boolean" },
          clarificationQuestion: { type: "string", minLength: 1, maxLength: 280 },
          confirmationRequired: { type: "boolean" },
          userVisibleSummary: { type: "string", minLength: 1, maxLength: 280 }
        }
      }
    },
    safety: {
      type: "object",
      additionalProperties: false,
      required: ["promptInjectionDetected", "unsafeRequest"],
      properties: {
        promptInjectionDetected: { type: "boolean" },
        unsafeRequest: { type: "boolean" },
        refusalReason: { type: "string", minLength: 1, maxLength: 280 }
      }
    },
    responseDraft: { type: "string", minLength: 1, maxLength: 600 }
  }
} as const;

export function parseReasoningOutput(value: unknown): ReasoningOutput {
  return reasoningOutputSchema.parse(value);
}
