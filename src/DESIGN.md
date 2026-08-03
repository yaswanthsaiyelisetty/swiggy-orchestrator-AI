# Application Source Design

## Design Goals

- Establish a strict TypeScript backend foundation before commerce implementation.
- Implement the deterministic conversation core before WhatsApp turn handling.
- Implement WhatsApp webhook transport before model or commerce orchestration.
- Implement Gemini reasoning as a validated proposal layer before OAuth or MCP execution.
- Implement OAuth and MCP infrastructure before domain-level commerce orchestration.
- Implement Food as the first domain-level commerce boundary, followed by Instamart before Dineout.
- Keep framework and vendor integration details out of pure domain code.
- Make runtime safety flags visible from the first bootable app.
- Preserve Food, Instamart, and Dineout as explicit core module boundaries.
- Support deterministic verification through build, test, typecheck, format, and audit scripts.

## Non-Goals

- Implement Gemini-backed WhatsApp conversation turns.
- Implement Dineout booking flows.
- Guarantee live transaction permissions for Food orders or Instamart checkout.
- Add production deployment infrastructure.

## Architecture

```text
bootstrap -> transport/http -> application boundaries
application/conversation -> domain/conversation
application/conversation -> domain/confirmation
application/authentication -> domain/shared
application/food -> domain/food
application/instamart -> domain/instamart
application/reasoning -> domain/reasoning
transport/http/whatsappWebhookRoutes -> transport/whatsapp
transport/http/oauthRoutes -> application/authentication
transport/http/foodRoutes -> application/food
transport/http/instamartRoutes -> application/instamart
application/whatsapp -> application/conversation
infrastructure/gemini -> application/reasoning contracts
infrastructure/swiggy -> application/authentication contracts
infrastructure/swiggy -> application/food contracts
infrastructure/swiggy -> application/instamart contracts
infrastructure/swiggy -> domain/swiggy
infrastructure/security -> infrastructure/persistence contracts
infrastructure/whatsapp -> application/whatsapp contracts
infrastructure/persistence/memory -> domain contracts
bootstrap -> config
bootstrap -> infrastructure/observability
transport/http -> domain/shared
infrastructure/swiggy -> domain/shared
```

The current app remains a modular monolith: shared transport/auth/reasoning infrastructure is
bootable, and Food plus Instamart are implemented behind application and infrastructure
boundaries. Later phases should fill Dineout and conversation turn orchestration behind the same
boundary style.

## Core Components

| Component                                      | Responsibility                                                                         |
| ---------------------------------------------- | -------------------------------------------------------------------------------------- |
| `bootstrap/createContainer.ts`                 | Wires config, logger, reasoning service, and HTTP app.                                 |
| `bootstrap/server.ts`                          | Starts the HTTP listener and handles shutdown signals.                                 |
| `config/environment.ts`                        | Validates and normalizes environment variables.                                        |
| `domain/shared/domain.ts`                      | Defines supported commerce domains.                                                    |
| `domain/shared/errors.ts`                      | Defines safe error categories and envelopes.                                           |
| `domain/shared/runtimeMode.ts`                 | Defines runtime modes and destructive-operation gating.                                |
| `domain/food/policies.ts`                      | Defines Food order cap, COD payment, and tracking throttle policies.                   |
| `domain/instamart/policies.ts`                 | Defines Instamart order minimum, cap, Cash payment, and tracking throttle policies.    |
| `domain/conversation/states.ts`                | Defines shared, Food, Instamart, and Dineout states.                                   |
| `domain/conversation/transitions.ts`           | Validates deterministic state transitions.                                             |
| `domain/conversation/context.ts`               | Defines session context, version, and expiry metadata.                                 |
| `domain/reasoning/intent.ts`                   | Defines Gemini proposal domains, actions, and raw-tool denylist.                       |
| `domain/swiggy/mcpTools.ts`                    | Defines allowlisted Swiggy MCP tools and retry classes.                                |
| `application/authentication/*`                 | Handles PKCE OAuth state, token metadata, status, and logout flow.                     |
| `application/conversation/*`                   | Handles session lifecycle, confirmations, and dedup.                                   |
| `application/food/*`                           | Coordinates Food discovery, cart/coupon review, confirmation, placement, and tracking. |
| `application/instamart/*`                      | Coordinates Instamart address, product, cart/coupon, payment, checkout, and tracking.  |
| `application/reasoning/*`                      | Builds Gemini prompts, validates proposals, detects injection, and returns fallbacks.  |
| `application/whatsapp/*`                       | Handles deterministic webhook replies and outbound port.                               |
| `infrastructure/gemini/*`                      | Implements no-op and Google Gen AI reasoning clients.                                  |
| `infrastructure/persistence/memory/*`          | Provides in-memory stores for tests and local checks.                                  |
| `infrastructure/security/*`                    | Protects token values behind a cipher boundary.                                        |
| `infrastructure/swiggy/oauthClient.ts`         | Implements Swiggy OAuth provider HTTP calls.                                           |
| `infrastructure/swiggy/mcpClient.ts`           | Implements shared JSON-RPC MCP `tools/call` transport.                                 |
| `infrastructure/swiggy/foodMcpGateway.ts`      | Maps Food application calls to documented Swiggy Food MCP tools.                       |
| `infrastructure/swiggy/instamartMcpGateway.ts` | Maps Instamart application calls to documented Swiggy Instamart MCP tools.             |
| `infrastructure/whatsapp/*`                    | Implements no-op and Cloud API outbound clients.                                       |
| `infrastructure/observability/logger.ts`       | Creates redacting structured logger.                                                   |
| `infrastructure/swiggy/endpoints.ts`           | Exposes configured MCP endpoint mapping.                                               |
| `transport/http/createHttpApp.ts`              | Creates Express app and middleware chain.                                              |
| `transport/http/foodRoutes.ts`                 | Exposes thin Food HTTP routes behind Swiggy OAuth token checks.                        |
| `transport/http/instamartRoutes.ts`            | Exposes thin Instamart HTTP routes behind Swiggy OAuth token checks.                   |
| `transport/http/healthRoutes.ts`               | Exposes `/healthz` and `/readyz`.                                                      |

## Key Decisions

| Date       | Decision                                                            | Rationale                                                                                        | Impact                                                                                                                                                         |
| ---------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-07-28 | Use strict TypeScript with `exactOptionalPropertyTypes`.            | Forces explicit handling of absent credentials and optional integration config.                  | Slightly more verbose config types, better safety.                                                                                                             |
| 2026-07-28 | Use Node's built-in test runner.                                    | Keeps Phase 1 dependency footprint small.                                                        | Tests compile before execution.                                                                                                                                |
| 2026-07-28 | Use typecheck as initial lint gate.                                 | Avoids pulling a vulnerable ESLint dependency chain during scaffold creation.                    | Richer lint rules can be revisited once dependency advisories are clear.                                                                                       |
| 2026-07-28 | Keep commerce modules as boundaries only.                           | Phase 1 must not jump into runtime Swiggy/WhatsApp implementation.                               | Later phases can add behavior without reshaping the tree.                                                                                                      |
| 2026-07-28 | Bind destructive transitions to domain confirmations.               | A Food confirmation must not authorize Instamart checkout or Dineout booking.                    | Transition validation checks confirmation domain, action type, and expiry.                                                                                     |
| 2026-07-28 | Keep Phase 2 persistence adapters in memory only.                   | Firestore and production repositories belong to later infrastructure phases.                     | Tests can prove contracts without external services.                                                                                                           |
| 2026-08-03 | Capture raw JSON request bodies before parsing.                     | Meta webhook HMAC verification must use the exact bytes received.                                | Express JSON middleware stores `rawBody` for the WhatsApp route.                                                                                               |
| 2026-08-03 | Use no-op outbound when WhatsApp credentials are absent.            | Local/test runs should verify ingress without sending real messages.                             | Real sends require configured phone-number ID and access token.                                                                                                |
| 2026-08-03 | Keep Gemini output as a proposal, not a command.                    | Model output must not execute raw MCP tools or authorize transactions.                           | Zod schema, prompt text, and fallback handling reject unsafe output.                                                                                           |
| 2026-08-03 | Treat MCP calls as allowlisted backend actions.                     | OAuth tokens and model output must not create arbitrary tool calls.                              | Shared MCP client rejects cross-domain and unknown tool names before HTTP.                                                                                     |
| 2026-08-03 | Bind Food placement to cart snapshots and COD.                      | Food order placement is non-idempotent and must stay within documented limits.                   | Service refreshes the cart before confirmation and placement, enforces INR 1000 cap, and avoids blind retry.                                                   |
| 2026-08-03 | Bind Instamart checkout to cart snapshots and live payment options. | Instamart checkout is non-idempotent and payment availability is authoritative at checkout time. | Service refreshes cart and payment options before confirmation and checkout, enforces INR 99 minimum, INR 1000 cap, Cash availability, and avoids blind retry. |

## Security Considerations

- `.env` files are ignored; `.env.example` contains placeholders only.
- Logger redaction covers authorization headers, cookies, OAuth tokens, auth codes, API keys, and
  PKCE verifiers.
- `DEFAULT_DEV_MODE` defaults to `mock`.
- `live_transaction` mode requires `ENABLE_LIVE_TRANSACTIONS=true`.
- Order placement and booking flags cannot be enabled unless live transactions are enabled.
- Gemini prompts contain sanitized user text only; OAuth tokens and provider credentials must never
  enter model prompts.
- OAuth callback state is one-time-use and backed by PKCE S256.

## Known Limits

- Readiness does not call external providers yet; it reports local config and module boundaries only.
- No production persistence adapters exist yet.
- Webhook signature verification exists, but production webhook credentials are not configured in repo.
- Gemini reasoning can be instantiated with the Google Gen AI SDK, but WhatsApp turn orchestration
  still uses deterministic replies until later phases.
- OAuth tokens use in-memory storage in Phase 5; production persistence remains future work.
- Food and Instamart services/routes exist, but live placement/checkout still depends on external
  permissions and runtime safety configuration.
- Dineout and multi-domain commerce actions remain future phases.

## Change History

### 2026-07-28 - Phase 1 Foundation

Created the bootable TypeScript backend scaffold with config validation, structured logging,
health/readiness endpoints, safety flags, and baseline tests.

### 2026-07-28 - Phase 2 Conversation Core

Added typed conversation states, transition validation, session lifecycle handling, pending-action
confirmation service, duplicate-message protection, in-memory contract stores, and focused unit
tests.

### 2026-08-03 - Phase 3 WhatsApp Webhook Foundation

Added Meta webhook challenge verification, HMAC signature validation, inbound text/interactive
payload parsing, status update parsing, deterministic webhook handling, outbound text client
contracts, a Cloud API adapter, and webhook integration tests.

### 2026-08-03 - Phase 4 Gemini Reasoning Foundation

Added strict reasoning domains/actions/entities/safety schemas, prompt sanitization and
prompt-injection checks, a Gemini reasoning service with safe fallback behavior, a Google Gen AI SDK
adapter boundary, a no-op local model client, readiness metadata, and focused unit tests.

### 2026-08-03 - Phase 5 OAuth/MCP Infrastructure Foundation

Added OAuth PKCE helpers, one-time state validation, in-memory token storage behind a cipher
boundary, Swiggy connect/callback/status/reauth/logout routes, a Swiggy OAuth provider adapter,
domain-scoped MCP tool allowlists, a shared JSON-RPC MCP client, readiness metadata, and focused
unit/integration tests.

### 2026-08-03 - Phase 6 Food Domain Implementation

Added Food policies, Food cart snapshot hashing, Food MCP gateway mapping, Food ordering service,
thin Food HTTP routes, readiness metadata, coupon review, explicit confirmation-bound COD placement,
uncertain-placement recovery, tracking throttles, and unit/integration coverage.

### 2026-08-03 - Phase 7 Instamart Domain Implementation

Added Instamart policies, cart snapshot hashing, MCP gateway mapping, ordering service, thin HTTP
routes, readiness metadata, address consent flows, product/go-to discovery, cart/coupon review,
payment-option checks, explicit confirmation-bound Cash checkout, uncertain-checkout recovery,
tracking throttles, and unit/integration coverage.
