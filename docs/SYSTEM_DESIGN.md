# Swiggy AI Concierge for WhatsApp â€” System Design (Phase 0)

## 1. Purpose and Scope

This document defines the current architecture for the platform and product modules, and validates design consistency with:

- [README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md)
- [IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md)
- [0001-implementation-language.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/adr/0001-implementation-language.md)
- official Swiggy Builders Club docs (`llms.txt`, `llms-full.txt`, and referenced `.md` pages)

The original Phase 0 design did not create runtime code. Current implementation status sections now reflect completed Phases 1 through 7.

---

## 2. Classification Model for Technical Statements

| Classification | Meaning |
|---|---|
| **VERIFIED SWIGGY BEHAVIOUR** | Explicitly documented by Swiggy Builders Club docs |
| **PROJECT ARCHITECTURE** | Design decision for this repository |
| **INFERENCE** | Reasonable implementation interpretation, not guaranteed by Swiggy |
| **PLANNED CORE MODULE** | Part of the intended Food, Instamart, Dineout, or multi-domain product scope, but not implemented yet |
| **FUTURE ENHANCEMENT** | Deferred beyond the planned core product modules |

---

## 3. Product Scope and Implementation Status

### Full Product Scope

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

### Platform MVP

- WhatsApp text-message interaction
- controlled user onboarding
- Swiggy OAuth connection (developer-track)
- Gemini-based conversational reasoning
- backend-controlled state transitions
- shared tool router
- shared confirmation and transaction policies

### Food Module MVP (Phase 6 Implemented)

- Food MCP integration
- saved-address selection
- restaurant search
- menu discovery
- Food cart management
- coupon handling (documented tools only)
- explicit order confirmation
- safe Food order placement
- Food order tracking

### Instamart Module MVP (Phase 7 Implemented)

- Instamart MCP integration
- saved-address selection and address create/delete flows
- product search and go-to item discovery
- variant/`spinId` cart updates
- Instamart cart and coupon handling
- live payment-option check
- explicit checkout confirmation
- safe Instamart checkout
- Instamart order tracking

### Planned Core Modules

- Dineout domain implementation after Instamart flow stabilization
- multi-domain orchestration after individual domain flows are reliable

### Future Enhancements

- voice notes / speech processing
- collaborative carts / group ordering
- proactive recommendations
- delegated enterprise OAuth
- advanced personalization
- complex background processing

---

## 4. System Context and Responsibilities

### WhatsApp (**PROJECT ARCHITECTURE**)

- communication channel to users
- displays text/buttons/lists/auth links

### Meta WhatsApp Platform (**VERIFIED + PROJECT ARCHITECTURE**)

- delivers webhook events
- delivers outbound messages
- provides message identifiers and verification hooks

### Backend Orchestrator (**PROJECT ARCHITECTURE**)

- validates requests
- deduplicates messages
- resolves user/session/state
- calls Gemini for interpretation
- validates interpreted intent
- builds backend-controlled execution plans
- calls approved Swiggy MCP tools
- enforces confirmation and safety policies
- updates state and emits response

### Gemini (**PROJECT ARCHITECTURE**)

- understands intent and extracts entities
- interprets references ("same as yesterday")
- proposes structured action intent
- summarizes verified MCP results

Gemini must never:

- execute MCP operations directly
- authorize destructive operations
- place orders autonomously
- invent factual commerce data
- receive OAuth tokens

### Swiggy MCP (**VERIFIED SWIGGY BEHAVIOUR**)

- authoritative source for addresses, restaurants, menus, products, carts, coupons, orders, bookings, and tracking
- executes documented commerce tools

---

## 5. Required Architecture Diagrams

## 5.1 System context

```mermaid
flowchart TD
  U[WhatsApp User] --> WA[Meta WhatsApp Platform]
  WA --> BO[Backend Orchestrator]
  BO --> GM[Gemini Reasoning]
  BO --> TR[Validated Tool Router]
  TR --> F[Swiggy Food MCP]
  TR --> IM[Swiggy Instamart MCP]
  TR --> DO[Swiggy Dineout MCP]
```

## 5.2 Runtime/container architecture (modular monolith)

```mermaid
flowchart LR
  subgraph Transport
    WH[Webhook Endpoint]
    OC[OAuth Callback Endpoint]
    HC[Health Endpoint]
  end
  subgraph Application
    CM[Conversation Manager]
    EP[Execution Planner]
    TG[Transaction Guard]
    CF[Confirmation Service]
  end
  subgraph Domain
    SM[State Machine]
    DM[Domain Models]
    CT[Contracts]
  end
  subgraph Infrastructure
    GA[Gemini Adapter]
    FG[Food MCP Gateway]
    IG[Instamart MCP Gateway]
    DG[Dineout MCP Gateway]
    WAO[WhatsApp Adapter]
    REPO[Repositories]
  end
  WH --> CM
  OC --> CM
  CM --> EP
  EP --> TG
  TG --> FG
  TG --> IG
  TG --> DG
  CM --> CF
  CM --> SM
  CM --> REPO
  CM --> GA
  CM --> WAO
  EP --> CT
  SM --> DM
```

## 5.3 WhatsApp request lifecycle

```mermaid
sequenceDiagram
  participant W as WhatsApp Platform
  participant T as Transport Layer
  participant A as Application Layer
  participant I as Infrastructure
  W->>T: webhook event
  T->>T: verify + parse + dedupe
  T->>A: normalized incoming message
  A->>I: load session/state
  A->>I: call Gemini (intent proposal)
  A->>A: validate intent + build plan
  A->>I: execute approved MCP steps
  A->>I: persist updated state
  A->>I: send outgoing WhatsApp message
```

## 5.4 Swiggy OAuth lifecycle

```mermaid
sequenceDiagram
  participant U as User
  participant B as Backend
  participant O as Swiggy OAuth
  U->>B: connect request
  B->>U: authorize URL (PKCE + state)
  U->>O: /auth/authorize
  O-->>B: callback code + state
  B->>O: /auth/token (authorization_code + verifier)
  O-->>B: access_token + expires_in
  B->>B: store encrypted token reference
```

## 5.5 Food discovery flow

```mermaid
flowchart LR
  A[get_addresses] --> B[address selection]
  B --> C[search_restaurants]
  C --> D[restaurant selection]
  D --> E[get_restaurant_menu or search_menu]
```

## 5.6 Food cart and confirmation flow

```mermaid
flowchart LR
  A[menu item selection] --> B[update_food_cart]
  B --> C[get_food_cart]
  C --> D[optional fetch_food_coupons]
  D --> E[optional apply_food_coupon]
  E --> F[get_food_cart refresh]
  F --> G[confirmation requested]
```

## 5.7 Order-placement safety flow

```mermaid
flowchart TD
  C1[domain-specific confirmation token] --> C2[re-read authoritative state]
  C2 --> C3[validate unchanged snapshot]
  C3 --> C4[execute non-idempotent tool]
  C4 -->|success| C5[track order or booking status]
  C4 -->|uncertain failure| C6[domain status check]
  C6 --> C7[decide retry or treat as success]
```

## 5.8 Instamart flow

```mermaid
flowchart LR
  A[get_addresses] --> B[address selection]
  B --> C[search_products or your_go_to_items]
  C --> D[variant selection]
  D --> E[update_cart]
  E --> F[get_cart]
  F --> G[confirmation requested]
  G --> H[checkout]
  H --> I[track_order]
```

## 5.9 Dineout flow

```mermaid
flowchart LR
  A[get_saved_locations] --> B[location selection]
  B --> C[search_restaurants_dineout]
  C --> D[get_restaurant_details]
  D --> E[get_available_slots]
  E --> F[slot and guest confirmation]
  F --> G[book_table]
  G --> H[get_booking_status]
```

## 5.10 Conversation state machine

```mermaid
stateDiagram-v2
  [*] --> NEW_USER
  NEW_USER --> AUTH_REQUIRED
  AUTH_REQUIRED --> AUTH_IN_PROGRESS
  AUTH_IN_PROGRESS --> READY
  READY --> FOOD_AWAITING_ADDRESS
  READY --> IM_AWAITING_ADDRESS
  READY --> DINEOUT_AWAITING_LOCATION
  FOOD_AWAITING_ADDRESS --> FOOD_AWAITING_RESTAURANT
  FOOD_AWAITING_RESTAURANT --> FOOD_AWAITING_MENU_ITEM
  FOOD_AWAITING_MENU_ITEM --> FOOD_AWAITING_VARIANT
  FOOD_AWAITING_VARIANT --> FOOD_CART_REVIEW
  FOOD_CART_REVIEW --> FOOD_AWAITING_CONFIRMATION
  FOOD_AWAITING_CONFIRMATION --> FOOD_ORDER_PROCESSING
  FOOD_ORDER_PROCESSING --> FOOD_TRACKING
  FOOD_TRACKING --> READY
  IM_AWAITING_ADDRESS --> IM_AWAITING_PRODUCT
  IM_AWAITING_PRODUCT --> IM_AWAITING_VARIANT
  IM_AWAITING_VARIANT --> IM_CART_REVIEW
  IM_CART_REVIEW --> IM_AWAITING_CONFIRMATION
  IM_AWAITING_CONFIRMATION --> IM_CHECKOUT_PROCESSING
  IM_CHECKOUT_PROCESSING --> IM_TRACKING
  IM_TRACKING --> READY
  DINEOUT_AWAITING_LOCATION --> DINEOUT_AWAITING_RESTAURANT
  DINEOUT_AWAITING_RESTAURANT --> DINEOUT_AWAITING_DATE
  DINEOUT_AWAITING_DATE --> DINEOUT_AWAITING_GUEST_COUNT
  DINEOUT_AWAITING_GUEST_COUNT --> DINEOUT_AWAITING_SLOT
  DINEOUT_AWAITING_SLOT --> DINEOUT_AWAITING_CONFIRMATION
  DINEOUT_AWAITING_CONFIRMATION --> DINEOUT_BOOKING_PROCESSING
  DINEOUT_BOOKING_PROCESSING --> DINEOUT_BOOKING_CONFIRMED
  DINEOUT_BOOKING_CONFIRMED --> READY
  READY --> ERROR_RECOVERY
  ERROR_RECOVERY --> READY
  READY --> EXPIRED
```

## 5.11 Error-recovery flow

```mermaid
flowchart TD
  E1[error detected] --> E2[classify error category]
  E2 --> E3[determine retry policy]
  E3 --> E4[safe user-facing message]
  E4 --> E5[state transition to ERROR_RECOVERY or READY]
```

## 5.12 Deployment architecture (platform MVP)

```mermaid
flowchart LR
  U[User] --> WA[Meta WhatsApp Platform]
  WA --> APP[Single Backend Service]
  APP --> FS[(Firestore)]
  APP --> GEM[Gemini API]
  APP --> MCP[Swiggy MCP]
  APP --> OBS[Logs/Tracing]
```

---

## 6. Layered Architecture

## 6.1 Transport Layer (**PROJECT ARCHITECTURE**)

Contains:

- WhatsApp webhook endpoint
- OAuth callback endpoint
- health endpoint
- request parsing and transport validation

May call:

- application use cases only

Must not call directly:

- Gemini SDK
- MCP SDK
- database SDK
- transactional tools

## 6.2 Application Layer (**PROJECT ARCHITECTURE**)

Contains:

- conversation turn orchestration
- auth continuation
- execution planning
- tool coordination
- confirmation handling
- state transitions
- response preparation

Depends on:

- domain models/contracts
- repository interfaces
- gateway interfaces

## 6.3 Domain Layer (**PROJECT ARCHITECTURE**)

Contains:

- state model
- session model
- intent proposal model
- execution plan model
- confirmation and transaction policies
- domain errors
- repository/gateway contracts

Must not import:

- Express
- Firestore SDK
- Gemini SDK
- WhatsApp SDK
- MCP SDK

## 6.4 Infrastructure Layer (**PROJECT ARCHITECTURE**)

Contains:

- Gemini adapter
- WhatsApp adapter
- Swiggy MCP gateway
- OAuth implementation
- Firestore repository implementations
- encryption/token utilities
- logging/http clients

Implements domain/application contracts.

---

## 7. Dependency Rules

Allowed:

- Transport â†’ Application
- Application â†’ Domain
- Infrastructure â†’ Domain contracts
- Infrastructure â†’ Vendor SDKs
- Bootstrap â†’ concrete wiring

Forbidden:

- Transport â†’ MCP SDK
- Transport â†’ Gemini SDK
- Domain â†’ vendor/framework SDKs
- MCP gateway â†’ conversation-state mutation
- Gemini adapter â†’ WhatsApp sending
- Repository â†’ application use cases
- circular dependencies

---

## 8. Implementation-Neutral Contracts (Pseudocode)

```text
type IncomingMessage = {
  messageId: string
  channelUserId: string
  messageType: "text" | "interactive" | "unknown"
  text?: string
  interactiveSelection?: string
  timestamp: Instant
  correlationId: string
}
```

```text
type ConversationContext = {
  userId: string
  sessionId: string
  state: ConversationState
  activeDomain?: "food" | "instamart" | "dineout"
  pendingAction?: PendingActionRef
  selectedAddressReference?: string
  selectedRestaurantReference?: string
  selectedMenuItemReference?: string
  selectedProductReference?: string
  selectedDineoutSlotReference?: string
  lastIntent?: string
  version: number
  expiresAt: Instant
}
```

```text
type IntentProposal = {
  domain: "food" | "instamart" | "dineout" | "multi_domain" | "unknown"
  action: string
  entities: map<string, any>
  constraints: map<string, any>
  confidence: number
  clarificationRequired: boolean
  authenticationRequired: boolean
  confirmationRequired: boolean
}
```

```text
type ExecutionStep = {
  stepId: string
  internalAction: string
  domain: "food" | "instamart" | "dineout"
  arguments: map<string, any>
  dependencies: string[]
  destructive: boolean
  retryClassification: "safe_read" | "safe_mutation" | "non_idempotent"
}
```

```text
type ExecutionPlan = {
  intent: IntentProposal
  steps: ExecutionStep[]
  executionMode: "single" | "sequential" | "parallel"
  confirmationRequired: boolean
}
```

```text
type ExecutionResult = {
  stepId: string
  success: boolean
  verifiedData?: map<string, any>
  safeError?: SafeError
  retriable: boolean
  externalSessionReference?: string
}
```

```text
type OutgoingMessage = {
  recipient: string
  messageType: "text" | "buttons" | "list"
  text: string
  buttons?: Button[]
  listSections?: ListSection[]
  correlationId: string
}
```

Constraint: OAuth tokens and authoritative full cart payloads are not stored in `ConversationContext`.

---

## 9. Request Lifecycle (Stage-by-Stage)

| Stage | Input | Output | Error path | Logging event | State mutation owner |
|---|---|---|---|---|---|
| Webhook received | raw HTTP request | parsed body candidate | reject 4xx | `webhook_received` | none |
| Validate webhook | request + signature | trusted request | reject unauthorized | `webhook_verified`/`webhook_rejected` | none |
| Parse message | trusted payload | `IncomingMessage` | parse error response | `message_parsed` | none |
| Deduplicate | `messageId` | unique/duplicate decision | duplicate short-circuit | `message_deduplicated` | dedup repo |
| Correlation ID | parsed message | enriched message | fallback id generated | `correlation_assigned` | none |
| Resolve user | channel user id | internal user id | unknown user flow | `user_resolved` | user repo |
| Load session | user id | `ConversationContext` | init new session | `session_loaded` | session repo |
| Acquire lock | user/session id | lock handle | lock timeout | `processing_lock_failed` | lock store |
| Interpret message | sanitized input/context | `IntentProposal` | model failure fallback | `intent_proposed` | none |
| Validate intent | proposal + schema | valid proposal | reject intent | `intent_rejected` | none |
| Validate state | proposal + state | allowed action | state violation response | `state_transition_rejected` | none |
| Build execution plan | validated intent | `ExecutionPlan` | planning error | `execution_plan_created` | none |
| Execute MCP action(s) | plan step(s) | `ExecutionResult` list | error classified/recovered | `mcp_tool_started/completed` | none |
| Validate MCP result | raw result | normalized verified result | error envelope path | `execution_result_validated` | none |
| Update session | context + outcome | persisted new context | persistence error | `session_updated` | session repo |
| Format response | outcome + context | `OutgoingMessage` | fallback safe text | `response_formatted` | none |
| Send response | outgoing message | delivery ack | send retry/failure | `response_sent` | none |
| Record audit event | full transaction metadata | audit record | best-effort safe fallback | `audit_recorded` | audit repo |
| Release lock | lock handle | released | forced release path | `processing_lock_released` | lock store |

---

## 10. Conversation State Machine Definition

### Shared states

| State | Purpose | Valid next states |
|---|---|---|
| `NEW_USER` | initialize user/session and check auth | `AUTH_REQUIRED`, `READY` |
| `AUTH_REQUIRED` | generate connect prompt | `AUTH_IN_PROGRESS`, `READY` |
| `AUTH_IN_PROGRESS` | validate OAuth state and exchange code | `READY`, `ERROR_RECOVERY` |
| `READY` | classify the next user request | first state for a validated domain flow |
| `ERROR_RECOVERY` | recover from input, auth, commerce, or external failures | `READY`, prior safe state |
| `EXPIRED` | restart or rehydrate an expired session | `READY`, `AUTH_REQUIRED` |

### Food states

| State | Permitted MCP ops | Confirmation requirement |
|---|---|---|
| `FOOD_AWAITING_ADDRESS` | `get_addresses` | no |
| `FOOD_AWAITING_RESTAURANT` | `search_restaurants` | no |
| `FOOD_AWAITING_MENU_ITEM` | `get_restaurant_menu`, `search_menu` | no |
| `FOOD_AWAITING_VARIANT` | none; validate selected variant/add-on from verified menu data | no |
| `FOOD_CART_REVIEW` | `update_food_cart`, `get_food_cart`, `fetch_food_coupons`, `apply_food_coupon`, `flush_food_cart` | no |
| `FOOD_AWAITING_CONFIRMATION` | `get_food_cart` refresh | yes |
| `FOOD_ORDER_PROCESSING` | `place_food_order`, fallback `get_food_orders` | confirmation already granted |
| `FOOD_TRACKING` | `track_food_order`, `get_food_order_details`, `get_food_orders` | no |

### Instamart states

| State | Permitted MCP ops | Confirmation requirement |
|---|---|---|
| `IM_AWAITING_ADDRESS` | `get_addresses`, optional `create_address` | no, except address deletion/creation requires explicit user consent |
| `IM_AWAITING_PRODUCT` | `search_products`, `your_go_to_items` | no |
| `IM_AWAITING_VARIANT` | none; validate selected `spinId` from verified product data | no |
| `IM_CART_REVIEW` | `update_cart`, `get_cart`, `clear_cart` | no for cart edits; explicit confirmation before clearing an existing cart |
| `IM_AWAITING_CONFIRMATION` | `get_cart` refresh | yes |
| `IM_CHECKOUT_PROCESSING` | `checkout`, fallback `get_orders` | confirmation already granted |
| `IM_TRACKING` | `track_order`, `get_orders`, `get_order_details` | no |

### Dineout states

| State | Permitted MCP ops | Confirmation requirement |
|---|---|---|
| `DINEOUT_AWAITING_LOCATION` | `get_saved_locations` | no |
| `DINEOUT_AWAITING_RESTAURANT` | `search_restaurants_dineout`, `get_restaurant_details` | no |
| `DINEOUT_AWAITING_DATE` | none; validate date/time interpretation | no |
| `DINEOUT_AWAITING_GUEST_COUNT` | none; validate party size | no |
| `DINEOUT_AWAITING_SLOT` | `get_available_slots` | no |
| `DINEOUT_AWAITING_CONFIRMATION` | optional slot refresh | yes |
| `DINEOUT_BOOKING_PROCESSING` | `book_table`, fallback `get_booking_status` | confirmation already granted |
| `DINEOUT_BOOKING_CONFIRMED` | `get_booking_status` | no |

### State rules

1. Backend owns transitions; Gemini only proposes interpretation.
2. Domain state names must remain distinct even if exact enum spellings change later.
3. Food and Instamart carts are independent Swiggy-owned carts.
4. Dineout has booking state rather than a delivery cart.
5. A confirmation for one domain cannot authorize another domain's transaction.
6. Duplicate inbound message IDs must never re-trigger destructive transitions.

Backend owns transitions; Gemini only proposes interpretation.

---

## 11. Gemini Authority Boundary

## 11.1 Required backend control sequence (**PROJECT ARCHITECTURE**)

1. Parse Gemini proposal
2. Validate proposal against schema
3. Map to internal allowlisted action
4. Validate action against current state
5. Enforce authentication requirements
6. Enforce confirmation requirements
7. Build deterministic execution plan
8. Execute only approved action(s)

Gemini may propose only these high-level domains:

- `FOOD`
- `INSTAMART`
- `DINEOUT`
- `MULTI_DOMAIN`
- `UNKNOWN`

For `MULTI_DOMAIN`, the backend splits the proposal into separate domain intents. Each execution step still belongs to exactly one validated MCP server and one allowlisted internal action.

Phase 4 implements this as a strict Zod schema plus a Gemini adapter that requests JSON output with the same response schema. Malformed output, raw tool requests, and prompt-injection attempts fall back to safe clarification output.

## 11.2 Forbidden Gemini outputs (**PROJECT ARCHITECTURE**)

- raw MCP tool names as executable commands
- MCP server URLs
- JSON-RPC envelopes
- OAuth tokens/headers/codes
- destructive-action approvals
- retry instructions for non-idempotent operations

---

## 12. Tool Routing (Allowlisted)

Pattern:

`Internal Action -> Domain -> MCP Server -> Tool -> Arg Validator -> Result Mapper`

### Food module routing table

| Internal action | MCP tool | Input contract (minimum) | Output contract (minimum) | Retry class | Required state | Auth required | Confirmation required |
|---|---|---|---|---|---|---|---|
| `food.list_addresses` | `get_addresses` | `{}` | address list with display refs | safe_read | `READY`,`FOOD_AWAITING_ADDRESS` | yes | no |
| `food.search_restaurants` | `search_restaurants` | `{ addressId, query, offset? }` | restaurant list + `availabilityStatus` | safe_read | `FOOD_AWAITING_RESTAURANT` | yes | no |
| `food.get_menu` | `get_restaurant_menu` | `{ addressId, restaurantId, page?, pageSize? }` | menu categories/items summary | safe_read | `FOOD_AWAITING_RESTAURANT`,`FOOD_AWAITING_MENU_ITEM` | yes | no |
| `food.search_menu` | `search_menu` | `{ addressId, query, restaurantIdOfAddedItem?, vegFilter?, offset? }` | searchable item list with variants/add-ons | safe_read | `FOOD_AWAITING_MENU_ITEM` | yes | no |
| `food.update_cart` | `update_food_cart` | `{ restaurantId, cartItems, addressId, restaurantName? }` | cart mutation result | safe_mutation | `FOOD_CART_REVIEW` | yes | no |
| `food.get_cart` | `get_food_cart` | `{ addressId, restaurantName? }` | authoritative cart + totals + payment methods | safe_read | `FOOD_CART_REVIEW`,`FOOD_AWAITING_CONFIRMATION`,`FOOD_ORDER_PROCESSING` | yes | no |
| `food.fetch_coupons` | `fetch_food_coupons` | `{ restaurantId, addressId, couponCode? }` | coupon candidates/applicability | safe_read | `FOOD_CART_REVIEW` | yes | no |
| `food.apply_coupon` | `apply_food_coupon` | `{ couponCode, addressId, cartId? }` | updated cart/discount view | safe_mutation | `FOOD_CART_REVIEW` | yes | no |
| `food.flush_cart` | `flush_food_cart` | `{}` | cleared Food cart result | safe_mutation | `FOOD_CART_REVIEW` | yes | explicit user consent |
| `food.place_order` | `place_food_order` | `{ addressId, paymentMethod? }` | order confirmation payload | non_idempotent | `FOOD_ORDER_PROCESSING` | yes | yes |
| `food.track_order` | `track_food_order` | `{ orderId? }` | status + ETA/progress | safe_read | `FOOD_TRACKING`,`READY` | yes | no |
| `food.get_orders` | `get_food_orders` | `{ addressId, orderCount? }` | order list/status check | safe_read | `FOOD_ORDER_PROCESSING`,`FOOD_TRACKING`,`ERROR_RECOVERY` | yes | no |
| `food.get_order_details` | `get_food_order_details` | `{ orderId }` | order details | safe_read | `FOOD_TRACKING`,`READY` | yes | no |
| `food.report_error` | `report_error` | `{ tool, errorMessage, domain?, flowDescription?, toolContext?, userNotes? }` | support report payload | safe_mutation | `ERROR_RECOVERY` | yes | explicit user consent to send/share report |

### Instamart module routing table

| Internal action | MCP tool | Input contract (minimum) | Output contract (minimum) | Retry class | Required state | Auth required | Confirmation required |
|---|---|---|---|---|---|---|---|
| `im.list_addresses` | `get_addresses` | `{}` | address list with display refs | safe_read | `READY`,`IM_AWAITING_ADDRESS` | yes | no |
| `im.create_address` | `create_address` | `{ fullAddress, addressLine, addressLine2, city, postalCode, latitude, longitude, addressCategory, userName, userPhone, locality?, addressTag?, receiverName?, receiverPhone? }` | created address result | safe_mutation | `IM_AWAITING_ADDRESS` | yes | explicit user consent |
| `im.delete_address` | `delete_address` | `{ addressId }` | deletion result | safe_mutation | `IM_AWAITING_ADDRESS`,`READY` | yes | yes |
| `im.search_products` | `search_products` | `{ addressId, query, offset? }` | products with variants and stock-sensitive availability | safe_read | `IM_AWAITING_PRODUCT` | yes | no |
| `im.your_go_to_items` | `your_go_to_items` | `{ addressId, offset? }` | frequent/recent products with variants | safe_read | `IM_AWAITING_PRODUCT` | yes | no |
| `im.update_cart` | `update_cart` | `{ selectedAddressId, items }` | authoritative cart mutation result | safe_mutation | `IM_CART_REVIEW` | yes | no |
| `im.get_cart` | `get_cart` | `{}` | authoritative cart + bill + `availablePaymentMethods` | safe_read | `IM_CART_REVIEW`,`IM_AWAITING_CONFIRMATION`,`IM_CHECKOUT_PROCESSING` | yes | no |
| `im.clear_cart` | `clear_cart` | `{}` | cleared Instamart cart result | safe_mutation | `IM_CART_REVIEW` | yes | explicit user consent |
| `im.list_coupons` | `list_coupons` | `{ addressId }` | available Instamart coupons | safe_read | `IM_CART_REVIEW` | yes | no |
| `im.apply_coupon` | `apply_coupon` | `{ addressId, couponCode }` | coupon application result | safe_mutation | `IM_CART_REVIEW` | yes | no |
| `im.get_payment_options` | `get_payment_options` | `{}` | live payment options for checkout | safe_read | `IM_AWAITING_CONFIRMATION`,`IM_CHECKOUT_PROCESSING` | yes | no |
| `im.checkout` | `checkout` | `{ addressId, paymentMethod? }` | order confirmation payload | non_idempotent | `IM_CHECKOUT_PROCESSING` | yes | yes |
| `im.get_orders` | `get_orders` | `{ count?, orderType?, activeOnly? }` | order list/status check | safe_read | `IM_CHECKOUT_PROCESSING`,`IM_TRACKING`,`ERROR_RECOVERY` | yes | no |
| `im.get_order_details` | `get_order_details` | `{ orderId }` | order details | safe_read | `IM_TRACKING`,`READY` | yes | no |
| `im.track_order` | `track_order` | `{ orderId, lat, lng }` | real-time tracking payload | safe_read | `IM_TRACKING`,`READY` | yes | no |
| `im.report_error` | `report_error` | `{ tool, errorMessage, domain?, flowDescription?, toolContext?, userNotes? }` | support report payload | safe_mutation | `ERROR_RECOVERY` | yes | explicit user consent to send/share report |

### Dineout module routing table

| Internal action | MCP tool | Input contract (minimum) | Output contract (minimum) | Retry class | Required state | Auth required | Confirmation required |
|---|---|---|---|---|---|---|---|
| `dineout.list_locations` | `get_saved_locations` | `{}` | saved locations usable for Dineout search | safe_read | `READY`,`DINEOUT_AWAITING_LOCATION` | yes | no |
| `dineout.search_restaurants` | `search_restaurants_dineout` | `{ query, entityType?, addressId?, latitude?, longitude? }` | Dineout restaurant list with availability/deals | safe_read | `DINEOUT_AWAITING_RESTAURANT` | yes | no |
| `dineout.get_restaurant_details` | `get_restaurant_details` | `{ restaurantId, latitude, longitude }` | restaurant details, deals, timings, address | safe_read | `DINEOUT_AWAITING_RESTAURANT` | yes | no |
| `dineout.get_available_slots` | `get_available_slots` | `{ restaurantId, date, latitude, longitude }` | slots and free/paid deal metadata | safe_read | `DINEOUT_AWAITING_SLOT` | yes | no |
| `dineout.create_cart` | `create_cart` | `{ restaurantId, cartType, latitude, longitude, slotId?, itemId?, reservationTime?, guestCount?, billAmount?, source? }` | Dineout cart result | safe_mutation | `DINEOUT_AWAITING_CONFIRMATION` | yes | yes for booking/payment carts |
| `dineout.book_table` | `book_table` | `{ restaurantId, slotId, itemId, reservationTime, guestCount, latitude, longitude }` | booking confirmation payload | non_idempotent | `DINEOUT_BOOKING_PROCESSING` | yes | yes |
| `dineout.get_booking_status` | `get_booking_status` | `{ orderId }` | booking status/details | safe_read | `DINEOUT_BOOKING_PROCESSING`,`DINEOUT_BOOKING_CONFIRMED`,`ERROR_RECOVERY` | yes | no |
| `dineout.report_error` | `report_error` | `{ tool, errorMessage, domain?, flowDescription?, toolContext?, userNotes? }` | support report payload | safe_mutation | `ERROR_RECOVERY` | yes | explicit user consent to send/share report |

All mappings must be hardcoded allowlists in backend policy; user text/model output cannot directly select raw tool calls.

---

## 13. Domain Flow Specifications

## 13.1 Food module flow

Sequence:

`get_addresses -> address selection -> search_restaurants -> restaurant selection -> get_restaurant_menu/search_menu -> menu-item selection -> variant/add-on selection -> update_food_cart -> optional fetch_food_coupons -> optional apply_food_coupon -> get_food_cart -> explicit confirmation -> get_food_cart refresh -> place_food_order -> track_food_order`

Food-specific rules:

- only recommend restaurants whose Swiggy result is `availabilityStatus: "OPEN"`.
- enforce the documented Builders Club INR 1000 cart/order cap.
- filter coupon/payment combinations so only supported payment methods are shown.
- do not claim scheduled Food delivery; Food orders are immediate in current docs.
- do not blind-retry `place_food_order`.
- on uncertain placement failure, use `get_food_orders` before retrying.
- poll tracking no faster than every 10 seconds.

## 13.2 Instamart module flow

Sequence:

`get_addresses -> address selection -> search_products/your_go_to_items -> product variant selection -> update_cart -> get_cart -> optional list_coupons/apply_coupon -> get_payment_options -> explicit confirmation -> checkout -> track_order`

Instamart-specific rules:

- use only Instamart tools on `POST mcp.swiggy.com/im`.
- products and variants are address-sensitive; use the selected address for discovery and cart operations.
- add variants using the verified SKU-level `spinId`, not only the parent product name.
- Instamart `update_cart` replaces the cart with the provided `items` payload.
- Food and Instamart carts are independent Swiggy-owned carts; never use one local application cart for both.
- refresh `get_cart` before confirmation and before `checkout`.
- show only live payment options returned by `get_payment_options`.
- use Cash for the current checkout path only when Swiggy reports it as available.
- enforce documented Instamart order restrictions, including INR 1000 checkout cap and minimum-order/serviceability failures.
- do not blind-retry `checkout`; use `get_orders` before retrying after uncertain failure.
- tell users to contact Swiggy customer care for Instamart cancellation unless an official cancellation tool exists.
- poll tracking no faster than every 10 seconds.

## 13.3 Dineout module flow

Sequence:

`get_saved_locations -> location selection -> search_restaurants_dineout -> get_restaurant_details -> get_available_slots -> date/time/guest-count confirmation -> book_table -> get_booking_status`

Dineout-specific rules:

- use only Dineout tools on `POST mcp.swiggy.com/dineout`.
- use `get_saved_locations` for saved-location searches and latitude/longitude for direct area/city searches.
- filter restaurant results to bookable/available options according to Dineout response fields.
- require party size, booking date, selected slot, and restaurant identity before confirmation.
- current `book_table` guidance supports free reservations only; paid deals must not be claimed unless officially supported.
- use free deals from `get_available_slots` for booking (`isFree=true`, `bookingPrice=0`).
- do not blind-retry `book_table`; use `get_booking_status` or other official status evidence before retrying.
- surface a booking confirmation/order ID only after authoritative Swiggy confirmation.
- document cancellation only when Swiggy provides an official supported path.

## 13.4 Multi-domain orchestration flow

Sequence:

`split request into domain intents -> create separate execution streams -> identify dependencies -> execute safe reads -> present separate confirmations -> execute each destructive action only after its own confirmation -> aggregate results`

Multi-domain rules:

- a Food order confirmation must not authorize an Instamart checkout.
- a Dineout booking confirmation must not authorize a Food order.
- each transaction needs independent confirmation binding.
- multi-domain execution starts only after the individual Food, Instamart, and Dineout flows are reliable.

---

## 14. Confirmation Policy

Confirmation is backend-enforced and bound to:

- user id
- session id
- exact internal action (`food.place_order`, `im.checkout`, `dineout.book_table`, or another destructive allowlisted action)
- domain-specific authoritative snapshot hash
- displayed total
- payload hash
- creation time
- expiry time

Confirmation invalidation triggers:

- cart changed
- total changed
- address changed
- Dineout restaurant, slot, date, time, or guest count changed
- session expired
- confirmation expired
- user canceled
- operation already executed

A generic "yes" cannot authorize unrelated actions or another domain's transaction.

---

## 15. Transaction Safety Policy

## 15.1 Safe reads (**VERIFIED + PROJECT ARCHITECTURE**)

- bounded retries allowed

## 15.2 Cart mutations (**VERIFIED + PROJECT ARCHITECTURE**)

- retry allowed under policy
- refresh authoritative cart after mutation

## 15.3 Order placement (**VERIFIED SWIGGY BEHAVIOUR**)

Never blind-retry non-idempotent calls.

On uncertain failure:

1. wait bounded period
2. call `get_food_orders`, `get_orders`, `get_booking_status`, or another official domain status check
3. determine creation status
4. treat verified creation as success
5. retry only if absence confirmed and policy allows

Never claim success without authoritative Swiggy confirmation.

---

## 16. Data Ownership Model

## Food Swiggy-owned (**VERIFIED SWIGGY BEHAVIOUR**)

- restaurants
- menus
- Food cart
- coupons
- Food orders
- Food tracking
- prices and availability

## Instamart Swiggy-owned (**VERIFIED SWIGGY BEHAVIOUR**)

- delivery addresses shared with Food where officially supported
- products
- product variants / `spinId` values
- stock and serviceability
- Instamart cart
- grocery orders
- Instamart tracking
- prices and availability

## Dineout Swiggy-owned (**VERIFIED SWIGGY BEHAVIOUR**)

- saved locations
- Dineout restaurant details
- restaurant availability
- available booking slots
- bookings
- booking status
- deals and booking constraints

Constraint: do not use one application cart for Food and Instamart. Food and Instamart carts are independent, and Dineout uses booking state rather than a commerce cart.

## Application-owned (**PROJECT ARCHITECTURE**)

- WhatsApp-user mapping
- conversation state
- pending selections
- confirmation records
- OAuth connection reference
- dedup records
- user-consented preferences
- audit events

## Gemini-generated non-authoritative (**PROJECT ARCHITECTURE**)

- intent interpretation
- entity interpretation
- summaries/wording
- recommendations grounded in verified results

---

## 17. Persistence Model (Platform MVP Minimum)

| Entity | Purpose | Fields | Sensitive fields | Encryption | Expiration | Indexing | Ownership | Retention | MVP required |
|---|---|---|---|---|---|---|---|---|---|
| User | Map WhatsApp user to app user | `userId`,`channelUserId`,`createdAt` | partial phone mapping refs | at-rest default | long-lived | by `channelUserId` | app | operational | yes |
| Conversation Session | Track state/context | `sessionId`,`userId`,`state`,`version`,`expiresAt`,`pendingRefs` | none by default | at-rest default | TTL/sliding | by `userId`,`expiresAt` | app | short-medium | yes |
| OAuth Connection | Link user auth session | `userId`,`tokenRef`,`expiresAt`,`scope`,`revokedAt` | token reference | token ref encrypted | token lifetime | by `userId` | app | security policy | yes |
| Message Dedup Record | Prevent duplicate processing | `messageId`,`userId`,`receivedAt`,`ttl` | none | at-rest default | short TTL | by `messageId` | app | short | yes |
| Confirmation Record | Guard destructive actions | `confirmationId`,`userId`,`sessionId`,`action`,`snapshotHash`,`expiresAt`,`usedAt` | snapshot hash metadata | at-rest default | short TTL | by `sessionId`,`expiresAt` | app | short | yes |
| Audit Event | Trace actions/outcomes | `eventId`,`correlationId`,`type`,`status`,`timestamp`,`refs` | hashed user ref | at-rest default | configurable | by `correlationId`,`timestamp` | app | policy-driven | yes |

Constraint: do not permanently store full raw Swiggy payloads without explicit requirement.

---

## 18. Concurrency and Deduplication

MVP approach (**PROJECT ARCHITECTURE**):

- per-user serialized processing lock
- optimistic session version checks
- message-id dedup
- out-of-order message safe handling by state + timestamps
- OAuth callback replay protection via one-time state nonce
- reject expired-state writes by version + expiry checks
- refresh authoritative cart before sensitive operations

No distributed lock cluster introduced in MVP unless deployment proves it necessary.

---

## 19. Error Architecture

| Category | User-facing response | State transition | Retry policy | Log level | Audit required | Escalation |
|---|---|---|---|---|---|---|
| Input | ask correction with clear hint | usually remain current or `READY` | none | info/warn | optional | no |
| Authentication | reconnect Swiggy account | `AUTH_REQUIRED` | reauth flow | warn | yes | no |
| Commerce domain | explain unavailable condition, suggest alternative | `ERROR_RECOVERY` or prior safe state | usually no blind retry | info/warn | yes | conditional |
| External service | temporary issue message | `ERROR_RECOVERY` | bounded retry | warn/error | yes | maybe |
| Persistence | temporary internal issue | `ERROR_RECOVERY` | bounded retry internal only | error | yes | yes |
| Safety | explicit denial + reason | stay safe state | none | warn | yes | no |
| Internal | generic fallback message | `ERROR_RECOVERY` | bounded internal retry | error | yes | yes |

Never expose stack traces, tokens, raw secrets, or vendor payload internals to users.

---

## 20. Security Model

Controls:

- Meta webhook verification
- OAuth state validation + PKCE
- secure temporary PKCE verifier handling
- token encryption and redaction
- prompt-injection defense via strict schema + allowlists
- tool allowlisting
- request validation at all boundaries
- replay protection for auth and webhooks
- confirmation binding to snapshot hash
- rate limiting and abuse controls
- secret management
- audit logging
- token deletion on disconnect
- data retention controls

Critical rule: OAuth tokens never enter Gemini prompts.
All user input is untrusted by default.

---

## 21. Observability Design

Standard identifiers:

- correlation id
- conversation id
- WhatsApp message id
- user id hash
- tool-call id
- MCP session id (when returned)

Standard events:

- `webhook_received`
- `message_deduplicated`
- `session_loaded`
- `intent_proposed`
- `intent_rejected`
- `execution_plan_created`
- `mcp_tool_started`
- `mcp_tool_completed`
- `confirmation_requested`
- `confirmation_accepted`
- `transaction_started`
- `transaction_completed`
- `transaction_uncertain`
- `response_sent`

Never log:

- OAuth token
- OTP
- PKCE verifier
- full phone number
- complete address
- auth code
- raw secrets
- full webhook payload by default

---

## 22. WhatsApp Message Design (MVP)

Supported response types:

- plain text
- reply buttons
- list messages
- OAuth connection link
- restaurant options
- menu options
- cart summary
- confirmation request
- error response
- tracking response

Long result handling:

- rank and show small shortlist
- support "show more"
- maintain stable selection references
- never show raw Swiggy ids

---

## 23. Product Scope vs Implementation Status

| Subsystem | Product role | Implementation status | Notes |
|---|---|---|---|
| Runtime foundation | Shared platform requirement | Phase 1 implemented | TypeScript scaffold, config validation, logging, health/readiness, baseline tests |
| WhatsApp | Shared channel | Phase 3 webhook foundation implemented | GET verification, POST signature validation, text/interactive parsing, outbound text client boundary |
| Authentication | Shared Swiggy connection | Phase 5 foundation implemented | PKCE connect/callback/status/reauth/logout routes and token-store boundary exist |
| Gemini | Shared reasoning layer | Phase 4 reasoning foundation implemented | Domain/action/entity proposal only; no raw tool execution |
| Conversation engine | Shared orchestration | Phase 2 core implemented | Typed states, transition validator, session lifecycle, confirmations, dedup; no WhatsApp turn orchestration yet |
| Food MCP | First implemented core module | Phase 6 Food gateway and service implemented | Saved addresses, `OPEN` restaurant filtering, menu/cart/coupon/confirmation/COD placement/tracking boundaries exist |
| Instamart MCP | Second implemented core module | Phase 7 Instamart gateway and service implemented | Address flows, independent cart, product variant/`spinId` handling, coupon/payment review, confirmation-bound Cash checkout, and tracking boundaries exist |
| Dineout MCP | Planned core module | Shared Phase 5 MCP client implemented; domain flow not implemented | Uses booking state and slots |
| Multi-domain orchestration | Planned core capability | Planned after individual domains; not implemented | Separate confirmations per destructive action |
| Personalization | Core-light, enhancement-heavy | Minimal hints planned; advanced memory future | Privacy-safe retention required |
| Voice | Future enhancement | Not implemented | Voice-note and speech-specific contracts later |
| Multilingual speech | Future enhancement | Not implemented | Separate localization validation later |
| Group ordering and collaborative carts | Future enhancement | Not implemented | Beyond individual-domain reliability |
| Proactive recommendations | Future enhancement | Not implemented | Requires stronger policy and consent model |
| Observability | Shared platform requirement | Basic logging implemented | Tracing, metrics, and audit persistence remain later work |
| Deployment | Shared platform requirement | Designed; not implemented | Production only after external approval |

---

## 24. Major Modules

| Name | Purpose | Responsibilities | Inputs | Outputs | Dependencies | Exposed contracts | Failure modes | Security concerns | MVP status | Testing approach |
|---|---|---|---|---|---|---|---|---|---|---|
| Webhook Gateway | Ingress endpoint | verify, parse, normalize | raw webhook HTTP | `IncomingMessage` | app use case | transport DTOs | invalid signature, malformed payload | spoofed webhooks | MVP | integration tests |
| WhatsApp Message Parser | Normalize incoming payloads | parse text/interactive | webhook payload | typed message | none | parser interface | parse failure | payload injection | MVP | unit tests |
| Message Dedup Service | Prevent duplicate processing | message-id check | messageId,userId | proceed/skip | dedup repo | dedup contract | stale duplicate records | replay attempts | MVP | unit+integration |
| User Resolver | Map channel user to app user | resolve/create user | channelUserId | internal user id | user repo | resolver contract | store unavailable | identity leakage | MVP | unit+integration |
| Conversation Manager | Orchestrate turn | state load/validate/update | message+context | response intent/outcome | state machine, planner, gateways | use case contract | invalid transition | unauthorized action progression | MVP | integration/e2e |
| Session Manager | Session persistence | load/save/version checks | userId/sessionId | context | session repo | repo contract | version conflict | stale state reuse | MVP | unit+integration |
| Conversation State Machine | deterministic transitions | validate allowed moves | current state + action | next state | domain policies | state contract | invalid transitions | bypass attempts | MVP | unit |
| Gemini Reasoning Service | Interpret language | intent/entity proposal | sanitized text+context | `IntentProposal` | Gemini adapter | reasoning contract | low confidence, malformed output | prompt injection | MVP | unit with fixtures |
| Intent Validator | enforce schema/allowlist | validate proposal | proposal | validated intent | schema library | validation contract | schema reject | tool injection via model output | MVP | unit |
| Execution Planner | backend plan creation | map action to steps | validated intent + state | `ExecutionPlan` | routing policy | planner contract | unsupported action | destructive op without guard | MVP | unit |
| Tool Router | Map internal actions to gateway methods | allowlisted route | execution step | gateway invocation | routing map | route contract | unmapped action | arbitrary tool execution risk | MVP | unit |
| Food Ordering Service | Coordinate Food flow | saved-address lookup, `OPEN` restaurant filtering, menu search, cart/coupon review, confirmation, COD placement, tracking | OAuth-scoped Food requests | Food MCP envelopes + safe placement result | Food gateway, confirmation service, Food policies | service methods | cart changed, over cap, upstream uncertainty | duplicate order risk, token exposure | Implemented Phase 6 | unit+integration |
| Food MCP Gateway | Swiggy Food integration | execute documented tools | typed tool requests | typed tool results | MCP transport | gateway interface | upstream errors/timeouts | token exposure | MVP | integration |
| Instamart Ordering Service | Coordinate Instamart flow | address lookup/create/delete consent, product/go-to discovery, cart/coupon review, payment-option check, confirmation, Cash checkout, tracking | OAuth-scoped Instamart requests | Instamart MCP envelopes + safe checkout result | Instamart gateway, confirmation service, Instamart policies | service methods | cart changed, under minimum, over cap, payment unavailable, upstream uncertainty | duplicate order risk, token exposure, cart mix-ups | Implemented Phase 7 | unit+integration |
| Instamart MCP Gateway | Swiggy Instamart integration | execute documented grocery tools | typed tool requests | typed tool results | MCP transport | gateway interface | stock/serviceability/upstream errors | token exposure, cart mix-ups | Implemented Phase 7 | integration |
| Dineout MCP Gateway | Swiggy Dineout integration | execute documented reservation tools | typed tool requests | typed tool results | MCP transport | gateway interface | slot/bookability/upstream errors | token exposure, booking replay | Planned core module | integration |
| OAuth Service | auth connect/callback/status/reauth/logout | PKCE + state + token refs | auth requests/callbacks | auth status | OAuth client + token store | auth contract | state mismatch, token exchange failure | CSRF/token leakage | Implemented foundation | integration |
| Transaction Guard | safety enforcement | confirmation and policy checks | plan + context | allowed/blocked | session+confirmation repos | guard contract | false positives/negatives | accidental destructive ops | MVP | unit |
| Result Aggregator | normalize multi-step outcomes | map MCP responses safely | step results | user-safe outcome | mappers | aggregator contract | partial failures | leaking raw payload | MVP | unit |
| WhatsApp Response Formatter | user message shaping | text/buttons/list formatting | normalized outcome | outgoing payload | none | formatter contract | formatting mismatch | leaking internal ids | MVP | unit |
| Confirmation Service | bind explicit consent | issue/validate/consume confirmations | action+snapshot | confirmation decision | confirmation repo | confirmation contract | expired/invalid confirmations | replayed yes intent | MVP | unit+integration |
| Audit Logger | immutable operational trace | log security/significant events | event payload | persisted audit event | audit repo/logger | audit contract | write failures | secret logging risk | MVP | unit/integration |

Voice handlers, group-ordering handlers, collaborative-cart features, proactive recommendation modules, and advanced personalization modules are **FUTURE ENHANCEMENT**. Dineout is the remaining planned single-domain commerce module before multi-domain orchestration.

---

## 25. TypeScript Implementation Mapping

This section is included because ADR-0001 is accepted.

```text
src/
â”œâ”€â”€ bootstrap/
â”œâ”€â”€ config/
â”œâ”€â”€ transport/
â”‚   â”œâ”€â”€ http/
â”‚   â””â”€â”€ whatsapp/
â”œâ”€â”€ application/
â”‚   â”œâ”€â”€ conversation/
â”‚   â”œâ”€â”€ reasoning/
â”‚   â”œâ”€â”€ authentication/
â”‚   â”œâ”€â”€ commerce/
â”‚   â”œâ”€â”€ food/
â”‚   â”œâ”€â”€ instamart/
â”‚   â””â”€â”€ tracking/
â”œâ”€â”€ domain/
â”‚   â”œâ”€â”€ users/
â”‚   â”œâ”€â”€ conversation/
â”‚   â”œâ”€â”€ confirmation/
â”‚   â”œâ”€â”€ food/
â”‚   â”œâ”€â”€ instamart/
â”‚   â”œâ”€â”€ reasoning/
â”‚   â”œâ”€â”€ swiggy/
â”‚   â””â”€â”€ shared/
â””â”€â”€ infrastructure/
    â”œâ”€â”€ gemini/
    â”œâ”€â”€ swiggy/
    â”œâ”€â”€ whatsapp/
    â”œâ”€â”€ persistence/
    â”œâ”€â”€ security/
    â””â”€â”€ observability/
```

Directory rules:

| Directory | Purpose | Allowed imports | Forbidden imports | Main contracts | Phase |
|---|---|---|---|---|---|
| `bootstrap/` | app wiring/composition | all concrete modules | domain logic implementation | dependency wiring | Phase 1 |
| `config/` | env and runtime config | schema libs | vendor SDK direct usage beyond config | settings contracts | Phase 1 |
| `transport/` | HTTP/webhook endpoints | application use cases | domain persistence and SDK direct calls | inbound/outbound DTOs | Phase 3 |
| `application/` | orchestration use cases | domain + interfaces | vendor SDKs | use case contracts | Phase 2+ |
| `domain/` | pure business model/policies | internal domain only | Express/Firestore/Gemini/MCP SDKs | entities/policies/interfaces | Phase 2 |
| `infrastructure/` | external adapters | domain/application interfaces + SDKs | application use-case orchestration logic | gateway/repository impls | Phase 4+ |

---

## 26. Development Phases

| Phase | Scope |
|---|---|
| Phase 0 | Architecture and Documentation |
| Phase 1 | Repository Foundation |
| Phase 2 | Core Conversation Framework |
| Phase 3 | WhatsApp Integration |
| Phase 4 | Gemini Reasoning foundation implemented |
| Phase 5 | Swiggy OAuth and Shared MCP Infrastructure foundation implemented |
| Phase 6 | Food Domain Implementation implemented |
| Phase 7 | Instamart Domain Implementation implemented |
| Phase 8 | Dineout Domain Implementation |
| Phase 9 | Multi-Domain Orchestration |
| Phase 10 | Production Readiness |

---

## 27. Open Questions

| Question | Why it matters | Current evidence | Owner | Required decision milestone/date | Blocking status |
|---|---|---|---|---|---|
| Developer vs platform-operator access mode for this repo | determines auth/onboarding complexity | plan and README assume developer track | Product + Engineering | before Phase 5 | Medium |
| Staging availability and constraints | impacts integration test realism | Builders docs describe staging path | Product | before Phase 5 | High |
| Production approval process for demo | impacts rollout expectations | Builders access process documented | Product | before Phase 10 | Medium |
| Redirect URI allowlist confirmation | needed for OAuth callbacks | authenticate docs require exact-match allowlist | Engineering | before Phase 5 | High |
| Multi-user delegated OAuth needed for public launch? | affects architecture complexity | current implementation sequence is controlled developer track | Product | before Phase 10 | Low |
| WhatsApp test-user constraints and message templates | impacts transport behavior | not in repo yet | Engineering | before Phase 3 | Medium |
| Transaction permissions for demo account | determines whether placement/checkout/booking is enabled for live traffic | unknown in current project | Product + Swiggy contact | before live Phase 6/7/8 transactions | High |
| Token storage expectations (Firestore vs secret manager combo) | security/compliance implementation detail | ADR chooses Firestore via refs + encryption | Security + Engineering | before Phase 5 | Medium |
| Outbound tracking-message policy | affects user communication cadence | docs mention polling limits | Product | before Phase 6/7/8 tracking | Low |
| Production hosting requirements | infra hardening choices | not fixed in repo | Engineering | before Phase 10 | Medium |

---

## 28. Verified Swiggy Behaviour Summary

- OAuth 2.1 + PKCE flow and endpoints (**VERIFIED SWIGGY BEHAVIOUR**)
- Dynamic Client Registration exists at `POST /auth/register` (**VERIFIED SWIGGY BEHAVIOUR**)
- Access token lifetime (5 days), refresh token not wired in v1.0 (**VERIFIED SWIGGY BEHAVIOUR**)
- Endpoint mapping and documented per-domain tool names for Food, Instamart, and Dineout; code-level allowlists live in `src/domain/swiggy/mcpTools.ts` because Swiggy reference page counts can change over time (**VERIFIED SWIGGY BEHAVIOUR**)
- Food, Instamart, Dineout, and combined-flow recipe references and key safety notes (explicit confirmation, non-idempotent order placement/checkout/booking) (**VERIFIED SWIGGY BEHAVIOUR**)
- Error envelope currently message-led; symbolic error registry planned (**VERIFIED SWIGGY BEHAVIOUR**)

---

## 29. Architecture Decision Summary

- Modular monolith (no microservices for MVP)
- Deterministic backend-owned state transitions
- Gemini as proposal/summarization layer only
- Allowlisted tool routing only
- Confirmation-bound destructive operations only
- Product scope covers Food, Instamart, Dineout, and later multi-domain orchestration
- Food domain implementation completed first
- Instamart domain implementation completed second
- TypeScript strict implementation mapping (ADR-0001)
- Firestore repository abstraction for MVP persistence

---

## 30. Acceptance Checklist for Phase 0

- [x] logical architecture remains implementation-neutral
- [x] stack-specific mapping is isolated in dedicated section
- [x] full product scope, planned core modules, first implementation vertical, and future enhancements clearly separated
- [x] component responsibilities are single-purpose
- [x] dependency directions explicit
- [x] Gemini cannot execute tools directly
- [x] backend controls state transitions and confirmations
- [x] token isolation from Gemini is explicit
- [x] non-idempotent safety pattern documented
- [x] no unnecessary enterprise infrastructure introduced
- [x] open questions documented
- [x] no runtime application code created
