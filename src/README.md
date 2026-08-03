# Application Source

This module contains the Phase 1 runtime foundation, Phase 2 core conversation framework, Phase
3 WhatsApp webhook foundation, Phase 4 Gemini reasoning foundation, Phase 5 OAuth/MCP
infrastructure foundation for Swiggy AI Concierge. It establishes configuration loading,
logging, HTTP bootstrapping, health checks, error envelopes, typed conversation states, transition
validation, pending confirmations, duplicate-message protection, session lifecycle helpers,
WhatsApp webhook verification, raw-body signature validation, inbound message parsing, outbound
message contracts, Gemini intent/entity validation, prompt-injection checks, a Gemini SDK adapter
boundary, OAuth PKCE routes and stores, a shared Swiggy MCP client, domain tool allowlists, and the
Phase 6 Food and Phase 7 Instamart domain implementations. Dineout remains a planned domain module.

## Overview

The source tree is a modular monolith. Phase 6 implements the Food application boundary, Food MCP
gateway, and thin Food HTTP routes for saved addresses, discovery, cart/coupon review,
confirmation-bound COD placement, and tracking. Phase 7 adds the Instamart application boundary,
Instamart MCP gateway, and thin Instamart HTTP routes for address flows, product discovery,
cart/coupon review, payment-option checks, confirmation-bound Cash checkout, and tracking. Dineout
booking and Gemini-backed WhatsApp turn orchestration remain later phases.

## Core Responsibilities

- Load and validate environment configuration with safe defaults.
- Provide structured logging with secret redaction paths.
- Expose `/healthz` and `/readyz` endpoints.
- Define shared domain names, runtime modes, and safe error taxonomy.
- Define shared and domain-specific conversation states.
- Validate state transitions and confirmation-bound destructive transitions.
- Provide session expiration helpers, duplicate-message protection, pending-action stores, and
  confirmation service contracts.
- Verify WhatsApp webhook challenge requests.
- Validate WhatsApp webhook signatures using the raw request body when an app secret is configured.
- Normalize inbound WhatsApp text, interactive, and status payloads.
- Provide a WhatsApp outbound text client boundary and Cloud API adapter.
- Validate Gemini reasoning output for domain classification, entity extraction, safety, and
  clarification behavior.
- Detect prompt-injection patterns before model invocation.
- Provide a Gemini model-client boundary with a no-op local fallback when `GEMINI_API_KEY` is absent.
- Start and complete Swiggy OAuth PKCE linking with one-time state validation.
- Store Swiggy token metadata behind a token-store boundary.
- Provide Swiggy OAuth status, reauth, and logout endpoints.
- Route shared MCP JSON-RPC `tools/call` requests only through domain allowlists.
- Provide Food-specific policies for cart total caps, COD payment, tracking throttles, and
  restaurant-switch acknowledgement.
- Coordinate Food saved-address lookup, restaurant/menu discovery, cart updates, coupon review,
  order confirmation, placement, uncertain-placement recovery, and tracking.
- Provide Instamart-specific policies for cart total caps, minimum order, Cash payment availability,
  and tracking throttles.
- Coordinate Instamart address flows, product discovery, cart updates, coupon review, payment-option
  checks, checkout confirmation, checkout, uncertain-checkout recovery, and tracking.
- Preserve clear folder boundaries for later Dineout modules.

## Non-Responsibilities

- No Gemini-backed WhatsApp turn processing.
- No raw MCP tool execution from Gemini output.
- No production OAuth token persistence adapter.
- No Dineout booking execution yet.
- No live transaction permission guarantee for Food or Instamart; external Swiggy/demo approvals
  and runtime flags still control production use.

## Dependencies

Runtime dependencies:

- `express` for the HTTP app.
- `@google/genai` for the Gemini adapter boundary.
- `zod` for environment validation.
- `pino` and `pino-http` for structured logs.

Development dependencies:

- `typescript` for strict compilation and lint-equivalent type checks.
- `tsx` for local watch mode.
- `prettier` for formatting.

## Quick Use

```bash
npm install
npm run build
npm test
npm start
```

The server defaults to `APP_PORT=3000` and exposes:

- `GET /healthz`
- `GET /readyz`
- `GET /oauth/swiggy/connect`
- `GET /oauth/swiggy/callback`
- `GET /oauth/swiggy/status`
- `GET /oauth/swiggy/reauth`
- `POST /oauth/swiggy/logout`
- `POST /food/addresses`
- `POST /food/restaurants/search`
- `POST /food/menu/search`
- `POST /food/menu/restaurant`
- `POST /food/cart/items`
- `POST /food/coupons`
- `POST /food/coupons/apply`
- `POST /food/order/confirm`
- `POST /food/order/place`
- `POST /food/order/track`
- `POST /instamart/addresses`
- `POST /instamart/addresses/create`
- `POST /instamart/addresses/delete`
- `POST /instamart/products/search`
- `POST /instamart/products/go-to`
- `POST /instamart/cart/items`
- `POST /instamart/cart/clear`
- `POST /instamart/coupons`
- `POST /instamart/coupons/apply`
- `POST /instamart/payment/options`
- `POST /instamart/checkout/confirm`
- `POST /instamart/checkout/place`
- `POST /instamart/orders`
- `POST /instamart/order/track`
- `GET /webhooks/whatsapp`
- `POST /webhooks/whatsapp`

## Public API Overview

| Export | Purpose |
|---|---|
| `createContainer()` | Builds config, logger, and HTTP app instances. |
| `loadConfig()` | Parses environment variables into typed app config. |
| `createHttpApp()` | Creates the Express application. |
| `createHealthRouter()` | Registers health and readiness endpoints. |
| `DomainError` | Carries safe, categorized domain errors. |
| `toSafeErrorEnvelope()` | Converts unknown errors into user-safe envelopes. |
| `ConversationSessionLifecycle` | Starts sessions, expires stale sessions, and applies validated state transitions. |
| `PendingActionConfirmationService` | Issues, validates, and consumes confirmation-bound pending actions. |
| `MessageDeduplicator` | Claims message IDs and blocks duplicates within a TTL. |
| `destructiveOperationsEnabled()` | Evaluates runtime mode plus safety flags. |
| `parseWhatsAppWebhookPayload()` | Normalizes Meta webhook payloads into typed inbound/status events. |
| `createWhatsAppSignature()` | Computes `X-Hub-Signature-256` values for verification/tests. |
| `validateWhatsAppSignature()` | Verifies signed webhook payloads. |
| `GeminiReasoningService` | Builds schema-constrained reasoning prompts and validates model proposals. |
| `parseReasoningOutput()` | Validates Gemini output against the strict Phase 4 schema. |
| `detectPromptInjection()` | Flags user text that attempts instruction override, raw tool execution, or credential exfiltration. |
| `SwiggyOAuthService` | Starts PKCE auth, validates callbacks, stores token refs, reports status, and logs out. |
| `createPkcePair()` | Generates OAuth PKCE verifier/challenge pairs. |
| `SwiggyMcpClient` | Calls allowlisted Swiggy MCP tools through JSON-RPC. |
| `SwiggyFoodMcpGateway` | Maps Food service calls to documented Food MCP tools. |
| `FoodOrderingService` | Coordinates Food discovery, cart/coupon review, confirmation, COD placement, and tracking. |
| `createFoodCartSnapshotHash()` | Hashes authoritative Food cart snapshots for confirmation binding. |
| `FOOD_CART_TOTAL_CAP_INR` | Food order placement cap enforced before confirmation and placement. |
| `SwiggyInstamartMcpGateway` | Maps Instamart service calls to documented Instamart MCP tools. |
| `InstamartOrderingService` | Coordinates Instamart address, product, cart/coupon, payment, confirmation, checkout, and tracking flows. |
| `createInstamartCartSnapshotHash()` | Hashes authoritative Instamart cart snapshots for confirmation binding. |
| `INSTAMART_CART_TOTAL_CAP_INR` | Instamart checkout cap enforced before confirmation and checkout. |
| `isAllowedSwiggyMcpTool()` | Checks per-domain Swiggy MCP allowlists. |
| `getSwiggyMcpEndpoints()` | Returns configured domain MCP endpoints. |

## Directory Structure

```text
src/
  application/
    authentication/
    commerce/
    conversation/
    food/
    instamart/
    reasoning/
    tracking/
    whatsapp/
  bootstrap/
  config/
  domain/
    confirmation/
    conversation/
    food/
    instamart/
    reasoning/
    shared/
    swiggy/
    users/
  infrastructure/
    gemini/
    observability/
    persistence/
    security/
    swiggy/
    whatsapp/
  transport/
    http/
    whatsapp/
```

## Related Documents

- [Source Design](DESIGN.md)
- [System Design](../docs/SYSTEM_DESIGN.md)
- [Implementation Plan](../docs/IMPLEMENTATION_PLAN.md)
