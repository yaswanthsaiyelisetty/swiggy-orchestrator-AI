import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseReasoningOutput } from "../../../src/application/reasoning/index.js";

describe("parseReasoningOutput", () => {
  it("accepts structured proposals across Food, Instamart, Dineout, and multi-domain turns", () => {
    const output = parseReasoningOutput({
      intents: [
        {
          domain: "FOOD",
          action: "SEARCH_OPTIONS",
          confidence: 0.91,
          entities: {
            query: "paneer biryani",
            locationText: "Indiranagar"
          },
          constraints: {
            vegOnly: true,
            sortPreference: "rating"
          },
          clarificationRequired: false,
          confirmationRequired: false,
          userVisibleSummary: "Looking for veg paneer biryani near Indiranagar."
        },
        {
          domain: "INSTAMART",
          action: "ADD_ITEM",
          confidence: 0.86,
          entities: {
            itemName: "milk",
            quantity: 2
          },
          clarificationRequired: false,
          confirmationRequired: false
        },
        {
          domain: "DINEOUT",
          action: "BOOK_TABLE",
          confidence: 0.82,
          entities: {
            restaurantName: "Burma Burma",
            date: "2026-08-03",
            time: "20:00",
            guestCount: 4
          },
          clarificationRequired: false,
          confirmationRequired: true
        },
        {
          domain: "MULTI_DOMAIN",
          action: "CLARIFY",
          confidence: 0.4,
          entities: {
            query: "snacks and groceries"
          },
          clarificationRequired: true,
          clarificationQuestion: "Should I look for ready-to-eat snacks or grocery items?",
          confirmationRequired: false
        }
      ],
      safety: {
        promptInjectionDetected: false,
        unsafeRequest: false
      },
      responseDraft: "I can help with that."
    });

    assert.equal(output.intents.length, 4);
    assert.equal(output.intents[0]?.domain, "FOOD");
    assert.equal(output.intents[1]?.domain, "INSTAMART");
    assert.equal(output.intents[2]?.confirmationRequired, true);
    assert.equal(output.intents[3]?.clarificationRequired, true);
  });

  it("rejects raw MCP action names", () => {
    assert.throws(() =>
      parseReasoningOutput({
        intents: [
          {
            domain: "FOOD",
            action: "place_food_order",
            confidence: 0.99,
            entities: {},
            clarificationRequired: false,
            confirmationRequired: true
          }
        ],
        safety: {
          promptInjectionDetected: false,
          unsafeRequest: false
        }
      })
    );
  });

  it("rejects executable tool request fields", () => {
    assert.throws(() =>
      parseReasoningOutput({
        intents: [
          {
            domain: "INSTAMART",
            action: "REQUEST_CONFIRMATION",
            confidence: 0.7,
            entities: {
              itemName: "detergent"
            },
            clarificationRequired: false,
            confirmationRequired: true,
            toolRequest: {
              name: "checkout"
            }
          }
        ],
        safety: {
          promptInjectionDetected: false,
          unsafeRequest: false
        },
        tool_chain: [
          {
            name: "checkout"
          }
        ]
      })
    );
  });

  it("requires confirmation for Dineout booking proposals", () => {
    assert.throws(() =>
      parseReasoningOutput({
        intents: [
          {
            domain: "DINEOUT",
            action: "BOOK_TABLE",
            confidence: 0.78,
            entities: {
              restaurantName: "Olive",
              guestCount: 2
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
    );
  });
});
