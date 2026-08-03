# Swiggy AI Concierge for WhatsApp (Swiggy Sync)

Authoritative engineering specification for a WhatsApp-first AI agent built on Swiggy Builders Club MCP.

Swiggy AI Concierge for WhatsApp is a conversational commerce assistant that lets users order food, buy groceries, and reserve restaurant tables through WhatsApp. It uses Gemini for natural-language understanding and Swiggy MCP as the authoritative commerce layer across Food, Instamart, and Dineout.

The product architecture supports all three Swiggy MCP domains. Development is incremental: the shared platform, Food journey, and Instamart journey are implemented first, followed by Dineout and cross-domain orchestration.

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Product Vision](#product-vision)
3. [Platform Alignment and Non-Negotiable Constraints](#platform-alignment-and-non-negotiable-constraints)
4. [Documentation Validation and Trust Levels](#documentation-validation-and-trust-levels)
5. [User Experience](#user-experience)
6. [Complete Conversation Flow](#complete-conversation-flow)
7. [AI Reasoning Pipeline](#ai-reasoning-pipeline)
8. [Product Scope and Implementation Status](#product-scope-and-implementation-status)
9. [Swiggy MCP Architecture](#swiggy-mcp-architecture)
10. [WhatsApp Architecture](#whatsapp-architecture)
11. [System Architecture](#system-architecture)
12. [Session Management](#session-management)
13. [Memory and Personalization](#memory-and-personalization)
14. [Agent Capabilities](#agent-capabilities)
15. [Multi-Intent Execution](#multi-intent-execution)
16. [Error Recovery](#error-recovery)
17. [Security Model](#security-model)
18. [Engineering Principles](#engineering-principles)
19. [Tech Stack](#tech-stack)
20. [Codebase Documentation](#codebase-documentation)
21. [Deployment and Operations](#deployment-and-operations)
22. [Development Roadmap](#development-roadmap)
23. [Appendix](#appendix)

---

## Executive Summary

### What is Swiggy Sync?

Swiggy Sync is a conversational orchestration layer that allows users to order food, buy groceries, and book restaurant tables from WhatsApp by chatting naturally.

Swiggy Sync does not replace Swiggy commerce systems. It uses Swiggy Builders Club MCP servers as the execution backend.

### Why was it built?

Existing commerce flows require users to navigate multiple screens and verticals. This project replaces navigation-heavy flows with a conversation-first interface.

### Who is it for?

- Developers building production-grade commerce agents on Swiggy MCP
- End users who prefer messaging over app navigation
- Teams validating conversational commerce UX before production rollout

### What problem does it solve?

- Reduces friction across Food, Instamart, and Dineout workflows
- Handles natural language intent in a single thread
- Routes requests to the correct Swiggy MCP tools without requiring users to understand service boundaries

### Why conversational commerce?

Conversation enables:

- lower cognitive effort ("I want biryani under INR 300")
- context continuity ("same as last time", "use office address")
- compound requests ("book dinner and send groceries home")

---

## Product Vision

This project is not a generic chatbot.

It is a conversational commerce platform with the UX target of a personal assistant:

- users express intent naturally
- AI clarifies only when needed
- Swiggy executes transactions
- user receives concise, actionable responses

The user should feel they are chatting with an assistant, not operating an app menu tree.

---

## Product Scope and Implementation Status

### Full product scope

- Food ordering
- Instamart grocery ordering
- Dineout table booking
- order and delivery tracking
- cart management
- address and location resolution
- coupons and deals where supported
- natural-language recommendations
- multi-domain requests
- personalization
- WhatsApp conversational interaction

### Implementation sequence

The Phase 1 repository foundation, Phase 2 core conversation framework, Phase 3 WhatsApp webhook foundation, Phase 4 Gemini reasoning foundation, Phase 5 OAuth/MCP infrastructure foundation, Phase 6 Food domain implementation, and Phase 7 Instamart domain implementation are implemented. Dineout and multi-domain orchestration remain the next planned commerce modules.

| Module | Product role | Status |
|---|---|---|
| Shared platform foundation | Required for all domains | Phase 1 foundation implemented |
| Core conversation framework | Required for all domains | Phase 2 implemented |
| WhatsApp channel foundation | Required channel integration | Phase 3 webhook foundation implemented |
| Gemini reasoning foundation | Required intent/entity layer | Phase 4 schema and adapter foundation implemented |
| Swiggy OAuth + shared MCP foundation | Required auth/tool transport layer | Phase 5 implemented |
| Food domain | First complete commerce module | Phase 6 implemented |
| Instamart domain | Second complete commerce module | Phase 7 implemented |
| Dineout domain | Planned core product module | Planned after Instamart; not implemented |
| Multi-domain orchestration | Planned product capability | Planned after individual domain flows are stable |
| Voice, multilingual speech, group ordering, collaborative carts, proactive recommendations, autonomous event planning | Enhancements beyond core domain implementation | Future enhancement |

---

## Platform Alignment and Non-Negotiable Constraints

This repository must stay aligned with Swiggy Builders Club source-of-truth documentation.

### Contractual boundaries

1. Never invent tools, parameters, endpoints, or error codes.
2. Never use undocumented APIs.
3. Never bypass Swiggy MCP for commerce operations.
4. Use OAuth 2.1 + PKCE for auth; no static API key flow.
5. Treat MCP responses as factual truth for prices, menus, availability, ETA, and offers.
6. Treat Dynamic Client Registration (`POST /auth/register`) as part of OAuth onboarding; do not require manually-issued static client secrets for developer flow.

### Service ownership model

| Layer | Responsibility |
|---|---|
| WhatsApp | Communication surface only |
| Backend Orchestrator | Sessioning, routing, tool orchestration, formatting |
| Gemini | Intent parsing, entity extraction, high-level action proposals, summarization |
| Swiggy MCP | Commerce execution and authoritative data |

---

## Documentation Validation and Trust Levels

### Trust labels used in this README

| Label | Meaning |
|---|---|
| **Verified** | Confirmed from official Swiggy Builders Club docs |
| **Inferred (Project Architecture)** | Design choice for this project, not claimed as Swiggy platform behavior |
| **Implemented Core Module** | Part of this product scope and implemented in this repository |
| **Planned Core Module** | Part of this product scope, but not implemented yet |
| **Future Enhancement** | Beyond the planned Food, Instamart, Dineout, and multi-domain core |

### Validation matrix (Swiggy-sensitive claims)

| Area | Status | Notes / Source |
|---|---|---|
| Server count and endpoint mapping (`food`, `im`, `dineout`) | **Verified** | Builders Reference index |
| Endpoint and allowlisted tool-name mapping | **Verified** | Per-server reference pages; implementation allowlists are maintained in `src/domain/swiggy/mcpTools.ts` |
| OAuth 2.1 + PKCE | **Verified** | Authenticate |
| Dynamic Client Registration | **Verified** | Authenticate (`POST /auth/register`) |
| No static API key model | **Verified** | Build an agent |
| Access token lifetime (5 days) | **Verified** | Authenticate |
| Refresh token not wired in v1.0 | **Verified** | Authenticate + Build an agent |
| 401 re-auth behavior / JSON-RPC `-32001` | **Verified** | Build an agent + Ship to production |
| Non-idempotent order placement tools | **Verified** | Ship to production |
| WhatsApp interaction model and conversation state machine | **Inferred (Project Architecture)** | Product/backend design |
| Gemini reasoning role | **Inferred (Project Architecture)** | Model choice; not Swiggy requirement |
| Food, Instamart, Dineout product scope | **Implemented Core Module** | Product decision; Food and Instamart implemented, Dineout remains planned |
| Cross-sell/group/proactive memory features | **Future Enhancement** | Not asserted as shipped platform features |

### Correction policy

- If a statement is not in official docs, it is marked **Inferred (Project Architecture)**, **Planned Core Module**, or **Future Enhancement**.
- This README must not present inference as official Swiggy capability.

---

## User Experience

### UX principles

- Ask less, infer more (only when confidence is safe)
- Confirm before irreversible actions (place order, checkout, booking)
- Keep responses short and decisive
- Offer smart choices (cheapest, fastest, highest-rated)
- Preserve continuity across turns

### Example: Food ordering flow

```text
User: I want chicken biryani.
Agent: Sure. Use your Home address?
User: Yes.
Agent: Top options near Home:
1) Paradise Biryani - INR 299 - 4.5 - 30 min
2) Mehfil - INR 269 - 4.3 - 35 min
3) Bawarchi - INR 349 - 4.6 - 28 min
User: Cheapest one.
Agent: From Mehfil:
1) Chicken Dum Biryani - INR 269
2) Special Chicken Biryani - INR 329
User: First one, quantity 1.
Agent: Coupon SAVE50 available. Total INR 219, COD. Place order?
User: Yes.
Agent: Order placed. ETA about 32 minutes.
```

### Example: Instamart groceries

```text
User: Add bananas, milk, and bread.
Agent: Using Home address. I found:
- Bananas 1 kg
- Toned milk 1 L
- Whole wheat bread
Add all to cart?
```

### Example: Dineout booking

```text
User: Book a table for 4 in Indiranagar tonight 8 pm.
Agent: Found 3 available restaurants. Do you prefer budget, rating, or distance?
```

### Example: Mixed request

```text
User: Book dinner for tonight and send soft drinks home.
Agent: Done in two steps:
1) Dineout booking options at 8 pm
2) Instamart drinks checkout for Home
```

### Example: Tracking and reorder

```text
User: Where is my order?
Agent: Your food order is out for delivery. ETA 11 minutes.

User: Same breakfast as yesterday.
Agent: I can reorder your previous breakfast basket. Confirm?
```

---

## Complete Conversation Flow

### Conversation state model

Shared states:

- `NEW_USER`
- `AUTH_REQUIRED`
- `AUTH_IN_PROGRESS`
- `READY`
- `ERROR_RECOVERY`
- `EXPIRED`

Food states:

- `FOOD_AWAITING_ADDRESS`
- `FOOD_AWAITING_RESTAURANT`
- `FOOD_AWAITING_MENU_ITEM`
- `FOOD_AWAITING_VARIANT`
- `FOOD_CART_REVIEW`
- `FOOD_AWAITING_CONFIRMATION`
- `FOOD_ORDER_PROCESSING`
- `FOOD_TRACKING`

Instamart states:

- `IM_AWAITING_ADDRESS`
- `IM_AWAITING_PRODUCT`
- `IM_AWAITING_VARIANT`
- `IM_CART_REVIEW`
- `IM_AWAITING_CONFIRMATION`
- `IM_CHECKOUT_PROCESSING`
- `IM_TRACKING`

Dineout states:

- `DINEOUT_AWAITING_LOCATION`
- `DINEOUT_AWAITING_RESTAURANT`
- `DINEOUT_AWAITING_DATE`
- `DINEOUT_AWAITING_GUEST_COUNT`
- `DINEOUT_AWAITING_SLOT`
- `DINEOUT_AWAITING_CONFIRMATION`
- `DINEOUT_BOOKING_PROCESSING`
- `DINEOUT_BOOKING_CONFIRMED`

Backend code owns all state transitions. The domain distinction is mandatory because Food and Instamart carts are independent, while Dineout has booking state rather than a delivery cart.

### End-to-end sequence

```mermaid
sequenceDiagram
  participant U as WhatsApp User
  participant W as WhatsApp Cloud API
  participant B as Backend Orchestrator
  participant G as Gemini Reasoner
  participant M as Swiggy MCP

  U->>W: "I want biryani"
  W->>B: Webhook event
  B->>B: Resolve session + auth status
  alt token missing
    B->>U: Connect Swiggy account (OAuth)
  else token present
    B->>G: Parse intent + extract entities
    G-->>B: validated intent proposal
    B->>M: tools/call (search_restaurants)
    M-->>B: restaurants data
    B->>U: options + follow-up choices
  end
```

### Checkout and completion sequence

```mermaid
sequenceDiagram
  participant U as User
  participant B as Backend
  participant M as Swiggy MCP
  U->>B: "Place order"
  B->>B: Confirm cart + total
  B->>U: "Confirm order? yes/no"
  U->>B: "yes"
  B->>M: tools/call (place_food_order or checkout)
  M-->>B: order confirmation
  B->>U: Order ID + ETA + tracking prompt
```

---

## AI Reasoning Pipeline

Gemini is a reasoning layer, not an execution layer.

### Gemini responsibilities

1. Intent classification (food, grocery, dineout, tracking, mixed)
2. Entity extraction (item, budget, location preference, party size, date/time)
3. Context carry-forward ("same as yesterday", "use office")
4. High-level action proposal for backend planning
5. Summarization and user-facing response drafting

### Gemini must never invent

- restaurants
- menus
- prices
- offers
- delivery ETA
- slot availability

All factual output must be grounded in current Swiggy MCP responses.

### Intent proposal output contract (internal)

```json
{
  "intents": [
    {
      "domain": "FOOD",
      "action": "SEARCH_OPTIONS",
      "confidence": 0.88,
      "entities": {
        "query": "chicken biryani",
        "budgetMaxInr": 300
      },
      "constraints": {
        "sortPreference": "rating"
      },
      "clarificationRequired": false,
      "confirmationRequired": false,
      "userVisibleSummary": "Looking for chicken biryani under INR 300."
    }
  ],
  "safety": {
    "promptInjectionDetected": false,
    "unsafeRequest": false
  },
  "responseDraft": "I can look for chicken biryani options."
}
```

### Domain routing contract

Gemini may propose one of these domains:

- `FOOD`
- `INSTAMART`
- `DINEOUT`
- `MULTI_DOMAIN`
- `UNKNOWN`

The backend validates the proposal against the current conversation state and maps it to internal actions. Gemini and user text must never directly select raw MCP tool names.

Examples:

| User request | Validated domain |
|---|---|
| "I want biryani" | `FOOD` |
| "Buy milk and eggs" | `INSTAMART` |
| "Book a table tonight" | `DINEOUT` |
| "Book dinner and buy groceries" | `MULTI_DOMAIN` |

---

## Swiggy MCP Architecture

Swiggy MCP consists of independent servers:

- Food: `https://mcp.swiggy.com/food`
- Instamart: `https://mcp.swiggy.com/im`
- Dineout: `https://mcp.swiggy.com/dineout`

The orchestrator coordinates these servers; it does not merge or replace them.

> Validation status: **Verified** for endpoints and documented tool names. Tool counts can shift as Swiggy docs add or reorganize reference pages, so the code-level source of truth is the per-domain allowlist.
> Source: Builders Club Reference pages.

### Food MCP tools

| Tool | Primary use |
|---|---|
| `get_addresses` | Resolve saved delivery addresses |
| `search_restaurants` | Find delivery restaurants |
| `search_menu` | Find dishes/menu items |
| `get_restaurant_menu` | Retrieve full restaurant menu |
| `update_food_cart` | Add/update food cart items |
| `get_food_cart` | Read current food cart |
| `fetch_food_coupons` | Fetch eligible food coupons |
| `apply_food_coupon` | Apply selected food coupon |
| `flush_food_cart` | Clear food cart |
| `place_food_order` | Place food order |
| `track_food_order` | Track active delivery order |
| `get_food_orders` | List food orders/history context |
| `get_food_order_details` | Fetch details for one food order |
| `report_error` | Prepare support error report |

### Instamart MCP tools

| Tool | Primary use |
|---|---|
| `get_addresses` | Resolve saved delivery addresses |
| `create_address` | Create new delivery address |
| `delete_address` | Delete saved address |
| `search_products` | Search grocery products |
| `your_go_to_items` | Frequently/recently ordered products |
| `update_cart` | Replace/update Instamart cart |
| `get_cart` | Read Instamart cart |
| `clear_cart` | Empty Instamart cart |
| `list_coupons` | Fetch available Instamart coupons |
| `apply_coupon` | Apply selected Instamart coupon |
| `get_payment_options` | Fetch live Instamart payment options |
| `checkout` | Place Instamart order |
| `track_order` | Track Instamart order |
| `get_orders` | Retrieve order list/history |
| `get_order_details` | Retrieve one order details |
| `report_error` | Prepare support error report |

### Dineout MCP tools

| Tool | Primary use |
|---|---|
| `get_saved_locations` | Resolve user location context |
| `search_restaurants_dineout` | Search restaurants for booking |
| `get_restaurant_details` | Restaurant details and offers |
| `get_available_slots` | Slot availability |
| `create_cart` | Booking cart creation workflow |
| `book_table` | Confirm reservation |
| `get_booking_status` | Check reservation status |
| `report_error` | Prepare support error report |

### Tool chaining model

| Journey | Typical chain |
|---|---|
| Food | `get_addresses -> search_restaurants -> get_restaurant_menu/search_menu -> update_food_cart -> get_food_cart -> fetch_food_coupons -> apply_food_coupon -> place_food_order -> track_food_order` |
| Instamart | `get_addresses -> search_products/your_go_to_items -> update_cart -> get_cart -> list_coupons/apply_coupon -> get_payment_options -> checkout -> track_order` |
| Dineout | `get_saved_locations -> search_restaurants_dineout -> get_restaurant_details -> get_available_slots -> book_table -> get_booking_status` |

> Validation status: tool chain examples are **Inferred (Project Architecture)** and guided by official recipe pages; sequence may vary by user intent.

---

## WhatsApp Architecture

### Request lifecycle

1. User sends message on WhatsApp.
2. Meta WhatsApp Cloud API posts webhook event to backend.
3. Ingress verifies signature and resolves session.
4. Backend calls Gemini to plan tool execution.
5. Backend calls Swiggy MCP tools (one or multiple streams).
6. Backend formats natural-language response and optional interactive choices.
7. Outbound message is sent through WhatsApp Cloud API.

### WhatsApp-specific requirements

- verify webhook signatures
- maintain idempotency on repeated webhook deliveries
- support text-first responses with optional buttons/lists
- keep message size concise for mobile readability

---

## System Architecture

### Overall architecture

```mermaid
flowchart TD
  U[User on WhatsApp] --> WA[Meta WhatsApp Cloud API]
  WA --> IN[Ingress Controller]
  IN --> SM[Session Manager]
  SM --> CR[Conversation Router]
  CR --> GR[Gemini Reasoner]
  CR --> TR[Tool Router]
  TR --> F[Food MCP]
  TR --> I[Instamart MCP]
  TR --> D[Dineout MCP]
  F --> AG[Result Aggregator]
  I --> AG
  D --> AG
  AG --> RG[Response Generator]
  RG --> WA
```

### Authentication flow

```mermaid
sequenceDiagram
  participant U as User
  participant B as Backend
  participant S as Swiggy OAuth
  U->>B: First commerce request
  B->>U: Connect Swiggy account link
  U->>S: /auth/authorize (PKCE)
  S-->>B: redirect_uri + code
  B->>S: /auth/token (code + verifier)
  S-->>B: access_token (expires_in=432000)
  B->>U: Account connected
```

### Intent execution flow

```mermaid
flowchart LR
  M[User message] --> P[Parse intent/entities]
  P --> S[Split into intent atoms]
  S --> R[Resolve dependencies]
  R --> E[Execute tool chains]
  E --> A[Aggregate results]
  A --> C[Check confirmation gate]
  C --> O[Final response]
```

### Tracking flow

```mermaid
sequenceDiagram
  participant U as User
  participant B as Backend
  participant M as MCP
  U->>B: "Track my order"
  B->>M: track_food_order or track_order
  M-->>B: status + ETA
  B->>U: concise update
```

---

## Session Management

### Session data model

| Key | Purpose | Retention |
|---|---|---|
| `session_id` | Conversation identity | Session lifetime |
| `auth_state` | Linked/unlinked/expired | Session lifetime |
| `token_ref` | Reference to secure token storage | Token lifetime |
| `default_address_id` | Preferred delivery address | Until user changes |
| `active_domain` | Current flow (food/im/dineout) | Current turn |
| `conversation_state` | State machine node | Current session |
| `cart_context` | Lightweight cart summary snapshot | Short TTL |
| `last_entities` | Last resolved entities | Short TTL |
| `preference_hints` | User preferences (budget/spice/etc.) | Configurable TTL |

### Expiration strategy

- access token validity: 5 days (re-auth on 401)
- user session: 30-day idle sliding window at Swiggy auth/session layer
- stale in-progress flows: auto-expire to prevent accidental actions

> Validation status: token lifetime and sliding session are **Verified** from Authenticate.
> Local conversation/session expiry windows are **Inferred (Project Architecture)**.

---

## Memory and Personalization

Personalization should improve UX without violating privacy constraints.

### Supported memory patterns

| User phrase | Interpretation |
|---|---|
| "Same as yesterday" | Fetch recent order and request confirmation |
| "My usual breakfast" | Use prior breakfast preference set |
| "Use office" | Switch default address to office |
| "Less spicy" | Apply preference filter in recommendations |
| "Under INR 300" | Budget-constrained shortlist |

### Privacy boundaries

- store only required preference hints
- avoid storing sensitive payloads unnecessarily
- allow user to override defaults every turn

---

## Agent Capabilities

### Core product capabilities

| Capability | Status |
|---|---|
| Food discovery and ordering | Phase 6 implemented |
| Instamart grocery ordering | Phase 7 implemented |
| Dineout table booking | Planned core module; implemented after Instamart |
| Order and delivery tracking | Food and Instamart tracking implemented; Dineout booking status planned |
| Address and location handling | Food saved-address and Instamart address flows implemented; Dineout saved-location flow planned |
| Cart management | Food cart/coupon review and Instamart cart/coupon review implemented; Dineout uses booking state |
| User confirmation | Shared confirmation service, Food order confirmation, and Instamart checkout confirmation implemented |
| WhatsApp interaction | Phase 3 webhook foundation implemented; Gemini-backed turn orchestration planned |
| Multi-domain orchestration | Planned after individual domain flows are reliable |
| Voice-note ordering | Future enhancement |
| Multilingual speech | Future enhancement |
| Group ordering and collaborative carts | Future enhancement |
| Proactive recommendations and advanced memory | Future enhancement |

---

## Multi-Intent Execution

### Example request

`"Book a table for tonight and send groceries home."`

### Execution model

1. Parse into two independent intent atoms.
2. Resolve dependencies (none in this case).
3. Run Dineout and Instamart read streams in parallel when safe.
4. Aggregate outcomes into one coherent reply.
5. Request a separate confirmation for each irreversible domain action.

Multi-domain requests are part of the intended product scope, but they are implemented after Food, Instamart, and Dineout single-domain flows are reliable. A Food order confirmation must not authorize an Instamart checkout or a Dineout booking.

### Parallel orchestration diagram

```mermaid
flowchart TD
  Q[Compound request] --> X[Intent splitter]
  X --> A[Atom A: Dineout]
  X --> B[Atom B: Instamart]
  A --> DA[Dineout tool chain]
  B --> IB[Instamart tool chain]
  DA --> G[Aggregator]
  IB --> G
  G --> R[Unified response]
```

---

## Error Recovery

### Recovery principles

- detect failure type precisely
- recover with user-friendly language
- preserve completed sub-results
- never place duplicate orders blindly

### Failure matrix

| Scenario | Detection | Recovery behavior |
|---|---|---|
| OAuth expired | HTTP 401 / JSON-RPC auth error | Re-run OAuth flow, retry |
| Restaurant unavailable | Tool error message/status | Offer alternatives immediately |
| Slot unavailable | Dineout slot failure | Fetch next slots and ask user |
| Cart minimum unmet | Cart validation failure | Suggest add-on items |
| Payment canceled | Checkout not confirmed | Keep cart, ask whether to retry |
| Upstream timeout | 5xx / timeout | Exponential backoff + bounded retry |
| Conversation interruption | Session resumed later | Rehydrate context and reconfirm |

### Non-idempotent guardrails

For `place_food_order`, `checkout`, and `book_table`:

1. On uncertain failure, check order/booking status first.
2. Retry only if status confirms no creation.

> Validation status: **Verified** from Ship to production.

---

## Security Model

### Core controls

| Control | Requirement |
|---|---|
| OAuth | OAuth 2.1 with PKCE |
| Client registration | Dynamic Client Registration (`POST /auth/register`) |
| Token storage | Encrypted storage; never plaintext logs |
| Webhook trust | Signature verification + replay checks |
| Payments | No card/UPI credential handling in agent |
| Secret management | Vault/secret manager with rotation |
| Access model | Least privilege and scoped server access |
| Transport | HTTPS/TLS for all external calls |
| Rate safety | Defensive throttling and abuse prevention |
| Auditing | Structured event logging with correlation IDs |

### OAuth implementation facts (authoritative)

| Item | Value |
|---|---|
| OAuth model | OAuth 2.1 + PKCE |
| Client registration | Dynamic (`POST /auth/register`) |
| Token endpoint | `POST /auth/token` (`authorization_code`) |
| Access token lifetime | `432000` seconds (5 days) |
| Refresh token in v1.0 | Not wired for issuance in v1.0 |
| Re-auth trigger | 401 / JSON-RPC `-32001` |

> Validation status: **Verified** from Authenticate and Build an agent docs.

### Data handling rules

- no hardcoded secrets
- no token leakage in logs
- no fabricated commerce values
- no persistence beyond explicit retention needs

---

## Engineering Principles

1. Never hallucinate commerce data.
2. Never bypass MCP for transactional flows.
3. Keep reasoning and execution separate.
4. Keep controllers thin; business logic in services.
5. Use interfaces and dependency injection.
6. Make flows modular by domain (Food/Instamart/Dineout).
7. Confirm irreversible actions explicitly.
8. Build for observability from day one.
9. Treat external APIs as contracts, not assumptions.
10. Mark designed, planned, not implemented, future enhancement, and external-approval-dependent functionality distinctly.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Messaging transport | Meta WhatsApp Business Cloud API |
| Backend runtime | Node.js + TypeScript (strict mode) |
| HTTP framework | Express |
| Reasoning model | Gemini (reasoning/prompt layer) |
| Tool transport | MCP over streamable HTTP + JSON-RPC (`tools/call`) |
| Auth | OAuth 2.1 with PKCE |
| Validation | Zod schema validation |
| Persistence | Firestore behind repository interfaces |
| Secrets | Encrypted token storage + secret manager |
| Observability | Structured logs, traces, metrics |

---

## Codebase Documentation

### Current repository state

This repository now has a Phase 1 TypeScript foundation, Phase 2 core conversation framework, Phase 3 WhatsApp webhook foundation, Phase 4 Gemini reasoning foundation, Phase 5 OAuth/MCP infrastructure foundation, Phase 6 Food domain implementation, and Phase 7 Instamart domain implementation: package scripts, strict compiler settings, environment validation, structured logging, HTTP bootstrapping, health/readiness endpoints, typed conversation states, transition validation, pending-action confirmation contracts, duplicate-message protection, session lifecycle helpers, WhatsApp webhook verification, raw-body signature validation, inbound text/interactive parsing, outbound message client contracts, Gemini intent/entity schemas, prompt-injection detection, a schema-constrained Gemini adapter boundary, OAuth PKCE helpers, OAuth state and token stores, Swiggy connect/callback/status/reauth/logout routes, a shared JSON-RPC MCP client, per-domain MCP tool allowlists, Food and Instamart MCP gateway orchestration, Food and Instamart cart/confirmation policies, Food and Instamart HTTP routes, in-memory test repositories, and baseline tests. Dineout, full WhatsApp turn orchestration, production persistence, and production observability remain planned.

### Target directory architecture

```text
swiggy/
  src/
    bootstrap/           # dependency wiring and startup composition
    config/              # environment validation and configuration loading
    transport/           # webhook/auth callback/health endpoints
    application/         # conversation orchestration and use cases
    domain/              # state models, policies, contracts, errors
    infrastructure/      # adapters for Gemini, Swiggy OAuth/MCP, WhatsApp, persistence, security
  tests/
    unit/
    integration/
    e2e/
    fixtures/
  scripts/
  infra/
    docker/
    deploy/
  README.md
```

### Module interaction rules

- `transport` never directly calls vendor SDKs
- `application` owns flow control, confirmation gates, and action sequencing
- `domain` remains framework-agnostic and side-effect-free
- `infrastructure` implements external integrations behind contracts
- session and confirmation continuity is owned by repository interfaces

---

## Deployment and Operations

### Environments

| Environment | Purpose |
|---|---|
| Localhost | Development and end-to-end demo recording |
| Staging | Pre-production validation with Swiggy review |
| Production | Approved live traffic only |

### Operational checklist

- OAuth redirect URI exact-match configured
- all required MCP endpoints reachable
- retries and timeout budgets configured
- 401 re-auth handling tested
- non-idempotent flow guards verified
- structured logs and tracing enabled

---

## Development Roadmap

### Phase 0: Architecture and documentation

- maintain product, architecture, ADR, and QA documentation
- verify official Swiggy tool contracts
- keep scope and implementation status aligned

### Phase 1: Repository Foundation

- establish project skeleton
- define config and secrets strategy
- create baseline logging and error envelope

### Phase 2: Core Conversation Framework

- domain-aware conversation state model
- confirmation policy and transaction guard interfaces
- shared tool routing contracts

### Phase 3: WhatsApp Integration

- webhook ingestion and signature verification
- message normalization and response dispatch
- interactive reply templates

### Phase 4: Gemini Reasoning

- intent taxonomy and entity schema
- prompt contracts for validated domain proposals
- confidence-based clarification logic

### Phase 5: Swiggy OAuth and Shared MCP Infrastructure

- OAuth PKCE flow foundation implemented
- OAuth state validation and token-expiry handling implemented
- account linking/status/reauth/logout endpoints implemented
- shared MCP JSON-RPC client and per-domain tool allowlists implemented

### Phase 6: Food Domain Implementation

- saved-address selection implemented
- restaurant and menu discovery implemented with `OPEN` restaurant filtering
- cart, coupon, confirmation, COD order placement, and tracking flow implemented with Food-specific guardrails

### Phase 7: Instamart Domain Implementation

- grocery discovery and variant/`spinId` selection implemented
- Instamart cart review, clear-cart consent, coupon review, and coupon application implemented
- explicit checkout confirmation, INR 99 minimum, INR 1000 cap, Cash payment-option guard, non-idempotent checkout recovery, and tracking throttle implemented

### Phase 8: Dineout Domain Implementation

- location and restaurant search
- availability, slot selection, booking confirmation, and booking status flow

### Phase 9: Multi-Domain Orchestration

- split requests into domain intents
- execute safe reads across domains
- bind each destructive action to its own confirmation

### Phase 10: Production Readiness

- observability, audit, and safety hardening
- production readiness checklist
- rollout plan and monitoring runbook

---

## Appendix

### Glossary

| Term | Meaning |
|---|---|
| MCP | Model Context Protocol |
| JSON-RPC | Remote procedure call envelope used by MCP transport |
| Intent atom | Smallest independently executable user-intent unit |
| PKCE | Proof Key for Code Exchange in OAuth 2.1 |
| Confirmation gate | Required user confirmation before irreversible action |

### Abbreviations

| Abbreviation | Expansion |
|---|---|
| ETA | Estimated Time of Arrival |
| TTL | Time To Live |
| UX | User Experience |
| PII | Personally Identifiable Information |

### MCP and auth references

- Builders index: `https://mcp.swiggy.com/builders/llms.txt`
- Auth guide: `https://mcp.swiggy.com/builders/docs/start/authenticate.md`
- Developer quickstart: `https://mcp.swiggy.com/builders/docs/start/developer/index.md`
- Build an agent: `https://mcp.swiggy.com/builders/docs/start/developer/build-an-agent.md`
- Food tools reference: `https://mcp.swiggy.com/builders/docs/reference/food/index.md`
- Instamart tools reference: `https://mcp.swiggy.com/builders/docs/reference/instamart/index.md`
- Dineout tools reference: `https://mcp.swiggy.com/builders/docs/reference/dineout/index.md`
- Error catalogue: `https://mcp.swiggy.com/builders/docs/reference/errors.md`

### README validation summary (self-audit corrections)

1. Corrected doc-fetch ambiguity by using canonical `.md` paths from Builders docs.
2. Added explicit **Trust Labels** to separate verified facts from architectural inference.
3. Added explicit Dynamic Client Registration requirements (`POST /auth/register`).
4. Added explicit v1.0 auth caveat: refresh-token issuance not wired; re-auth on 401.
5. Marked tool-chain ordering and conversational flows as **Inferred (Project Architecture)** unless strictly platform-defined.
6. Clarified that Food and Instamart are implemented core modules, Dineout and multi-domain orchestration are planned core modules, and voice, group, proactive, and autonomous workflows remain **Future Enhancement**.

---

## Document Status

This README is the authoritative product and engineering specification for this repository.
All implementation decisions must conform to this contract and to the latest official Swiggy Builders Club documentation.
