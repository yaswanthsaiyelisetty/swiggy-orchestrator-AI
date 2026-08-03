# Swiggy AI Concierge for WhatsApp â€” Repository Audit and Phased Implementation Plan

## 1) Repository Audit

### 1.1 Files inspected

- `README.md` (authoritative specification)
- Repository root inventory
- Git tracked files inventory

Observed repository state after Phase 7 Instamart domain implementation:

- TypeScript package scaffold exists (`package.json`, `package-lock.json`, `tsconfig.json`)
- Source module boundaries exist under `src/`
- Environment example exists (`.env.example`)
- Baseline tests exist under `tests/`
- Health/readiness endpoints are implemented
- Typed shared, Food, Instamart, and Dineout conversation states exist
- State transition validation exists
- Session lifecycle and expiration helpers exist
- Pending-action confirmation service contracts exist
- Duplicate-message protection exists
- WhatsApp webhook GET verification exists
- WhatsApp webhook POST signature validation exists
- WhatsApp inbound text and interactive payload parsing exists
- WhatsApp outbound text client contract and Cloud API adapter exist
- Webhook route can produce a deterministic test response through the outbound port
- Gemini reasoning output schema exists for Food, Instamart, Dineout, multi-domain, and unknown requests
- Prompt-injection detection and prompt sanitization helpers exist
- Gemini reasoning service validates model output and returns safe fallback clarification output on invalid responses
- Google Gen AI SDK adapter boundary exists and requests JSON responses constrained by the Phase 4 schema
- OAuth PKCE helper, one-time state store, token store, and token cipher boundary exist
- Swiggy OAuth connect, callback, status, reauth, and logout routes exist
- Swiggy OAuth provider adapter supports configured client id or dynamic public-client registration
- Shared Swiggy MCP JSON-RPC client exists for `tools/call`
- Food, Instamart, and Dineout MCP tool names are allowlisted by domain
- Food MCP gateway orchestration exists
- Food service handles saved addresses, restaurant/menu discovery, cart updates, coupons, confirmation, COD placement, and tracking
- Food HTTP routes are mounted behind Swiggy OAuth token checks
- Instamart MCP gateway orchestration exists
- Instamart service handles saved addresses, address create/delete consent, product discovery, go-to items, cart updates, coupons, payment-option checks, confirmation, Cash checkout, uncertain-checkout recovery, and tracking
- Instamart HTTP routes are mounted behind Swiggy OAuth token checks
- Runtime commerce integration for Dineout is not implemented

### 1.2 Existing functionality

| File path | Module responsibility | Current status | Dependencies | README alignment | Modification required |
|---|---|---|---|---|---|
| `README.md` | Product + architecture specification | Present and comprehensive | N/A | High-level aligned with Swiggy Builders Club model | Minor future corrections only when factual contradictions are discovered |
| `src/` | Phase 1 foundation + Phase 2 conversation core + Phase 3 WhatsApp webhook foundation + Phase 4 Gemini reasoning foundation + Phase 5 OAuth/MCP infrastructure foundation + Phase 6 Food domain implementation + Phase 7 Instamart domain implementation | Present | Node.js, TypeScript, Express, Zod, Pino, Google Gen AI SDK | Aligned with Phase 1 through Phase 7 scope | Continue with Phase 8 Dineout domain implementation |
| `tests/` | Baseline unit and integration checks | Present | Node built-in test runner | Aligned with Phase 1 through Phase 7 acceptance criteria | Expand by phase |

### 1.3 Missing functionality

Everything below is required by the README but still not implemented after Phase 7:

- Domain-specific Dineout MCP gateway orchestration
- Production persistence adapters
- Full transaction guard integration for Dineout booking and cross-domain flows
- CI
- Tracing, metrics, and production observability

### 1.4 Incorrect functionality

Current codebase contains no known incorrect commerce runtime implementation, and the following were not found:

- Hard-coded commerce data in code
- Mock/live mixing issues in code
- Invented tools in code
- Incorrect OAuth code assumptions
- Exposed runtime secrets in code
- Controller/business-logic boundary violations in implemented Food or Instamart routes
- Broken imports/dead runtime code

Documentation-only risk to track:

- Architecture sections must continue to clearly mark verified vs inferred behavior.

### 1.5 Technical debt risks (early foundation)

1. **Scaffold drift risk**: foundation boundaries can still diverge unless later phases keep dependencies one-way.
2. **Spec-implementation mismatch risk**: large README can diverge from code quickly without acceptance criteria per milestone.
3. **Safety regression risk**: destructive operations could be implemented before confirmation/idempotency guards if sequencing is not enforced.
4. **Auth ambiguity risk**: accidental enterprise delegated-auth implementation instead of developer-track auth.
5. **Phase discipline risk**: shared platform work must not skip ahead into domain transactions before confirmation and retry policy scaffolding exists.

---

## 2) Existing-Code Inventory

### 2.1 Inventory summary

- Runtime modules: Phase 1 bootstrapping, Phase 2 conversation core, Phase 3 WhatsApp webhook foundation, Phase 4 Gemini reasoning foundation, Phase 5 OAuth/MCP infrastructure foundation, Phase 6 Food domain implementation, Phase 7 Instamart domain implementation
- API endpoints: `/healthz`, `/readyz`, `/webhooks/whatsapp`, `/oauth/swiggy/connect`, `/oauth/swiggy/callback`, `/oauth/swiggy/status`, `/oauth/swiggy/reauth`, `/oauth/swiggy/logout`, `/food/*`, `/instamart/*`
- Data models: shared domain names, runtime modes, safe error envelopes, conversation states, session context, pending actions, dedup records, normalized WhatsApp inbound/status/outbound messages, reasoning domains/actions/entities/safety output, OAuth state/token records, Swiggy MCP tool registry, Food policies, Instamart policies
- Tests: config, error envelope, health/readiness integration, state transitions, session lifecycle, confirmation service, dedup, in-memory session store, webhook verification, signature validation, payload parsing, outbound client request construction, reasoning schema, prompt-injection, service fallback, Gemini adapter request construction, OAuth PKCE/service/routes/storage, MCP allowlist/client behavior, Food services/gateway/routes, Instamart services/gateway/routes
- Scripts/tasks: build, dev, start, test, typecheck/lint, format
- Environment schema: present with safe defaults and transaction gating

### 2.2 Immediate implication

The repository now has a working shared foundation plus the Food and Instamart commerce verticals.
The safest next step is to reuse the same confirmation, MCP, and recovery patterns for Dineout before adding cross-domain orchestration.

---

## 3) Gap Analysis (README vs Repo)

| Capability area | Required by README | Implemented | Gap status |
|---|---|---|---|
| WhatsApp webhook integration | Yes | Phase 3 foundation | Webhook verification, signature validation, parsing, deterministic outbound boundary implemented |
| Conversation state machine | Yes | Phase 2 core | Typed states and transition validation implemented |
| Gemini reasoning service | Yes | Phase 4 foundation | Validated schema, prompt hardening, fallback output, and Gemini adapter boundary implemented |
| OAuth 2.1 + PKCE | Yes | Phase 5 foundation | Connect/callback/status/reauth/logout routes, PKCE state validation, and token storage boundary implemented |
| Dynamic client registration flow support | Yes | Phase 5 foundation | OAuth provider adapter can register a public PKCE client when no client id is configured |
| MCP connectivity (Food/IM/Dineout) | Yes | Phase 5 foundation + Phase 6 Food gateway + Phase 7 Instamart gateway | Shared JSON-RPC client routes to allowlisted tools only; Dineout domain flow is not implemented |
| Food end-to-end flow | Yes | Phase 6 implemented | Saved addresses, `OPEN` restaurant filtering, menu search, cart/coupon review, explicit confirmation, COD placement, uncertain-placement recovery, and tracking are implemented at service/HTTP boundaries |
| Instamart end-to-end flow | Yes | Phase 7 implemented | Address flows, product search/go-to items, variant/`spinId` cart updates, coupon review, payment-option checks, explicit confirmation, Cash checkout, uncertain-checkout recovery, and tracking are implemented at service/HTTP boundaries |
| Dineout booking flow | Yes | No | Critical gap |
| Multi-domain orchestration | Yes | No | Critical gap |
| Safe order controls | Yes | Food and Instamart implemented; Dineout pending | Food enforces explicit confirmation, cart snapshot refresh, INR 1000 cap, COD-only placement, no blind retry, and tracking throttle. Instamart enforces explicit confirmation, cart snapshot refresh, INR 99 minimum, INR 1000 cap, Cash payment option, no blind retry, and tracking throttle |
| Observability/retry/idempotency policy | Yes | No | Critical gap |
| Testing and mode gating | Yes | Partial | Build/test/typecheck/format/audit and runtime safety flags implemented; CI pending |

---

## 4) Architecture Corrections and Clarifications

1. **Developer-track scope** (confirmed for this phase): single developer integration with controlled user(s), not enterprise delegated multi-tenant onboarding.
2. **Auth model**: OAuth 2.1 + PKCE with Dynamic Client Registration behavior consistent with Swiggy docs.
3. **No static API keys** for Swiggy MCP auth.
4. **Product scope** covers Food, Instamart, and Dineout; implementation remains incremental.
5. **Food-first, Instamart-second implementation** prioritized; Dineout and multi-domain orchestration are planned core modules sequenced later.
6. **Modes required**:
   - mock mode (test/dev only),
   - live-read mode,
   - live-transaction mode (explicitly enabled only).
7. **Framework alignment decision accepted before Phase 1**:
   - Use a single runtime stack for MVP.
   - ADR-0001 accepts Node.js + TypeScript (strict), with clear module boundaries.

---

## 5) Final Proposed Folder Structure

```text
swiggy/
  README.md
  docs/
    IMPLEMENTATION_PLAN.md
    SYSTEM_DESIGN.md
    adr/
  src/
    bootstrap/
    config/
    transport/
      http/
      whatsapp/
    application/
      conversation/
      authentication/
      commerce/
      tracking/
    domain/
      users/
      conversation/
      confirmation/
      shared/
    infrastructure/
      gemini/
      swiggy/
      whatsapp/
      persistence/
      security/
      observability/
  tests/
    unit/
    integration/
    e2e/
    fixtures/
  scripts/
  infra/
```

---

## 6) Module Dependency Map

```mermaid
flowchart TD
  TR[transport/*] --> APP[application/*]
  APP --> DOM[domain/*]
  APP --> PORTS[domain contracts]
  INFRA[infrastructure/*] --> PORTS
  INFRA --> SDKS[vendor SDKs]
  BOOT[bootstrap/*] --> TR
  BOOT --> APP
  BOOT --> INFRA
```

Dependency constraints:

- `transport/*` must remain thin (no business logic).
- model reasoning adapters can propose actions but cannot execute transactions directly.
- transaction guard policy must gate all destructive operations.

---

## 7) Database / Persistence Entities

Initial entity model (storage abstraction first, backend implementation can start in Firestore repositories behind interfaces):

1. `users`
   - `id`
   - `whatsapp_user_id`
   - `created_at`

2. `sessions`
   - `id`
   - `user_id`
   - `state`
   - `auth_state`
   - `default_address_id`
   - `expires_at`
   - `updated_at`

3. `oauth_tokens` (encrypted-at-rest; store references where possible)
   - `id`
   - `user_id`
   - `access_token_ref`
   - `expires_at`
   - `scope`
   - `revoked_at`

4. `conversation_turns`
   - `id`
   - `session_id`
   - `message_id`
   - `direction` (inbound/outbound)
   - `payload_ref`
   - `created_at`

5. `pending_actions`
   - `id`
   - `session_id`
   - `action_type`
   - `action_payload`
   - `confirmation_required`
   - `expires_at`

6. `preferences` (privacy-minimized)
   - `id`
   - `user_id`
   - `key`
   - `value`
   - `updated_at`

---

## 8) Environment Variable Inventory

Required inventory (final names may evolve with implementation conventions):

### Core app

- `APP_ENV`
- `APP_PORT`
- `LOG_LEVEL`
- `DEFAULT_DEV_MODE` (`mock`, `live_read`, `live_transaction`)

### WhatsApp

- `WA_VERIFY_TOKEN`
- `WA_APP_SECRET` (for signature validation if used)
- `WA_PHONE_NUMBER_ID`
- `WA_ACCESS_TOKEN`
- `WA_API_VERSION`

### Gemini

- `GEMINI_API_KEY`
- `GEMINI_MODEL`

### Swiggy OAuth / MCP

- `SWIGGY_MCP_BASE_URL` (`https://mcp.swiggy.com`)
- `SWIGGY_MCP_FOOD_URL`
- `SWIGGY_MCP_IM_URL`
- `SWIGGY_MCP_DINEOUT_URL`
- `SWIGGY_MCP_TIMEOUT_MS`
- `SWIGGY_OAUTH_REDIRECT_URI`
- `SWIGGY_OAUTH_SCOPES`
- `SWIGGY_OAUTH_CLIENT_ID`
- `SWIGGY_OAUTH_CLIENT_NAME`
- `SWIGGY_OAUTH_STATE_TTL_SECONDS`

### Persistence / security

- `REDIS_URL`
- `DB_URL` (if relational store added)
- `TOKEN_ENCRYPTION_KEY`
- `SESSION_TTL_SECONDS`

### Safety flags

- `ENABLE_LIVE_TRANSACTIONS` (default false)
- `ENABLE_ORDER_PLACEMENT` (default false)
- `ENABLE_BOOKING` (default false)

---

## 9) Conversation State Machine (typed backend state)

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

State transition guard rules:

1. Transition only via backend transition validator.
2. Destructive transition requires active confirmation token.
3. Confirmation token expiry must force re-confirmation.
4. Duplicate inbound message IDs must not re-trigger destructive transitions.
5. A Food confirmation must not authorize Instamart checkout or Dineout booking.
6. Food and Instamart carts are independent; Dineout uses booking state.

---

## 10) Authentication Plan

Scope for current track: **developer integration**, not delegated enterprise multi-tenant flow.

1. Implement OAuth 2.1 + PKCE authorization flow.
2. Support Dynamic Client Registration behavior where required by chosen MCP client path.
3. Validate `state` and callback integrity.
4. Encrypt and store token references.
5. Track expiry and force reauth on 401 or JSON-RPC auth errors.
6. Implement explicit logout token deletion path.

Environment separation:

- Local prototype: localhost redirect permitted.
- Staging: approved redirect URI(s), controlled users.
- Production: only after Builders Club approval and demo validation.

---

## 11) MCP Integration Plan

1. Build typed MCP transport wrapper for streamable HTTP + JSON-RPC envelopes.
2. Build shared MCP infrastructure capable of routing to Food, Instamart, and Dineout endpoints.
3. Implement operational domain gateways incrementally:
   - Food gateway first,
   - Instamart gateway after Food flow stabilization,
   - Dineout gateway after Instamart flow stabilization.
4. Add safe logging with session correlation IDs.
5. Implement timeout + retry strategy:
   - retries for read/idempotent operations,
   - check-before-retry for non-idempotent operations.
6. Support mode gating:
   - block destructive calls in non-transaction mode.

---

## 12) Safety Controls (deterministic backend)

Must-enforce rules:

1. Never place order without explicit confirmation.
2. Never use Gemini output as sole authorization for destructive actions.
3. Never blind-retry `place_food_order`, `checkout`, or `book_table`.
4. Always fetch latest cart before confirmation and before placement.
5. Never log or return OAuth tokens.
6. Never send excessive sensitive user data to Gemini.
7. Never fabricate commerce results.
8. Never treat failed tool calls as successful transactions.
9. Never claim order placement without authoritative Swiggy confirmation.
10. Never ship undocumented capabilities as current behavior.
11. Enforce the documented INR 1000 cap for Food placement and Instamart checkout where applicable.
12. Enforce Instamart minimum-order/serviceability constraints from authoritative cart or error responses.
13. Use only free Dineout reservations unless official docs support paid reservation flow for this integration.
14. Bind each multi-domain destructive action to its own confirmation.

---

## 13) Testing Plan

### Unit tests

- intent/entity parsing schema validation
- state transition guard tests
- safety policy enforcement tests
- retry policy and idempotency tests

### Integration tests

- webhook parse and signature handling
- OAuth callback/state validation
- MCP client envelope handling and error mapping
- mode gating for transaction calls

### End-to-end tests

- Food flow through cart review and confirmation
- Instamart flow through cart review and checkout confirmation
- Dineout flow through slot confirmation and booking status when Phase 8 begins
- multi-domain flow with independent confirmations when Phase 9 begins
- disabled destructive path in safe modes
- reauth on 401 flow

### Mock fixtures policy

- all mock payloads in `tests/fixtures`
- no mock values in production modules
- all mocked responses visibly tagged simulated

---

## 14) Development Phases

### Phase 0 - Architecture and Documentation

- product, architecture, implementation plan, ADR, and QA documentation
- official Swiggy tool verification
- scope/status terminology alignment

### Phase 1 - Repository Foundation

- Package/runtime setup
- strict TypeScript compiler setup
- environment validation
- structured logging
- domain error taxonomy
- health/readiness endpoints
- lint/format/test tooling
- base folder scaffold

### Phase 2 - Core Conversation Framework

- session identity
- typed shared and domain states
- transition validator
- pending action store
- confirmation service interfaces
- duplicate webhook protection
- expiration handling

### Phase 3 - WhatsApp Integration

- webhook verification
- inbound text + interactive payload parsing
- signature validation path
- outbound message client
- webhook tests

### Phase 4 - Gemini Reasoning

- domain classification (`FOOD`, `INSTAMART`, `DINEOUT`, `MULTI_DOMAIN`)
- entity extraction
- structured output schema
- tool-request validation
- prompt-injection hardening
- fallback responses

### Phase 5 - Swiggy OAuth and Shared MCP Infrastructure

- PKCE implementation
- callback state validation
- secure token storage
- expiry and reauth flow
- logout/token delete

- streamable HTTP MCP transport
- shared endpoint routing for Food, Instamart, and Dineout
- typed result envelopes
- timeout/retry policy
- safe logs with session id

### Phase 6 - Food Domain Implementation

- addresses resolution implemented
- restaurant search + `OPEN` filtering implemented
- restaurant/menu selection service boundary implemented
- cart refresh on turn boundary implemented
- add/update item handling implemented
- variant/add-on payload pass-through implemented
- restaurant-switch warnings implemented
- coupons and cart summary implemented
- explicit confirmation gate implemented
- INR 1000 cap handling implemented
- non-idempotent `place_food_order` recovery implemented
- Food tracking limits implemented

### Phase 7 - Instamart Domain Implementation

- address resolution and optional address creation flow implemented
- address deletion consent implemented
- product search and `your_go_to_items` implemented
- variant/`spinId` selection implemented
- cart update/review and clear-cart consent implemented
- coupon listing/application implemented
- payment-option lookup implemented
- INR 99 minimum-order, INR 1000 cap, and Cash payment guard implemented
- checkout confirmation implemented
- non-idempotent `checkout` recovery implemented
- Instamart tracking limits implemented

### Phase 8 - Dineout Domain Implementation

- begin only after shared auth, MCP infrastructure, and earlier domain lessons are stable
- saved-location resolution
- Dineout restaurant search/details
- slot and guest-count selection
- free-reservation constraints
- booking confirmation
- non-idempotent `book_table` recovery
- booking status retrieval

### Phase 9 - Multi-Domain Orchestration

- begin only after individual Food, Instamart, and Dineout flows are reliable
- split requests into domain intents
- execute safe reads across domains
- present separate transaction confirmations
- aggregate results without mixing domain state

### Phase 10 - Production Readiness

- staging validation and demo video
- production readiness checklist
- observability and audit hardening
- rollout plan and monitoring runbook

---

## 15) Acceptance Criteria by Phase

| Phase | Acceptance criteria |
|---|---|
| Phase 0 | Documents align on three-domain product scope, Food-first sequencing, safety boundaries, and official tool contracts |
| Phase 1 | App boots, health/readiness endpoints work, config validates, tests run |
| Phase 2 | State transitions are deterministic, domain-specific, and duplicate events are safe |
| Phase 3 | Webhook verifies requests and round-trips a response deterministically |
| Phase 4 | Gemini outputs validated schema; no direct transaction execution from model output |
| Phase 5 | OAuth connect/callback/reauth/logout paths are functional; shared MCP client routes only allowlisted tools |
| Phase 6 | User can complete Food discovery, cart review, explicit confirmation, safe placement, and tracking |
| Phase 7 | User can complete Instamart discovery, variant selection, cart review, explicit checkout confirmation, safe checkout, and tracking |
| Phase 8 | User can complete Dineout search, slot selection, explicit booking confirmation, safe booking, and booking-status retrieval |
| Phase 9 | Compound requests execute with bounded, explainable orchestration and separate confirmations per domain |
| Phase 10 | Production controls, logs, audits, deployment checks, and external approvals are ready |

---

## 16) Known Blockers

1. No WhatsApp Cloud API credentials are configured in repo.
2. No live Swiggy OAuth redirect URI/client configuration is committed in repo.
3. Unknown transaction permissions for staging/prototype environment.
4. External permissions for live Food placement, Instamart checkout, and Dineout booking are not yet confirmed.
5. Dineout and multi-domain Swiggy MCP flow orchestration remain future phases.

---

## 17) Assumptions Requiring Swiggy Confirmation

1. Which destructive operations are enabled for this developer integration in staging.
2. Whether Food order placement is permitted for demo account or must remain disabled.
3. Expected rate/throughput limits for staging use during testing.
4. Any additional compliance requirement for WhatsApp-branded user messaging.
5. Session-id field availability details in MCP responses for correlation logging.
6. Any updated guidance on refresh-token rollout timeline in v1.x.

---

## Recommended Next Implementation Phase

**Phase 8 - Dineout Domain Implementation**

Rationale:

- Reuses the same confirmation, MCP gateway, recovery, and route patterns proven by Food and Instamart.
- Completes the third single-domain commerce vertical before multi-domain orchestration.
- Keeps booking confirmation and non-idempotent booking recovery scoped before compound request handling.
