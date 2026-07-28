# Application Source Design

## Design Goals

- Establish a strict TypeScript backend foundation before commerce implementation.
- Implement the deterministic conversation core before WhatsApp turn handling.
- Keep framework and vendor integration details out of pure domain code.
- Make runtime safety flags visible from the first bootable app.
- Preserve Food, Instamart, and Dineout as explicit planned core module boundaries.
- Support deterministic verification through build, test, typecheck, format, and audit scripts.

## Non-Goals

- Implement WhatsApp webhooks.
- Implement Gemini reasoning.
- Implement Swiggy OAuth or MCP clients.
- Execute Food orders, Instamart checkout, or Dineout bookings.
- Add production deployment infrastructure.

## Architecture

```text
bootstrap -> transport/http -> application boundaries
application/conversation -> domain/conversation
application/conversation -> domain/confirmation
infrastructure/persistence/memory -> domain contracts
bootstrap -> config
bootstrap -> infrastructure/observability
transport/http -> domain/shared
infrastructure/swiggy -> domain/shared
```

The current app is intentionally shallow: it boots only enough infrastructure to prove the runtime
can start and expose health/readiness signals. Later phases will fill the application and
infrastructure adapters behind the same boundaries.

## Core Components

| Component                                | Responsibility                                          |
| ---------------------------------------- | ------------------------------------------------------- |
| `bootstrap/createContainer.ts`           | Wires config, logger, and HTTP app.                     |
| `bootstrap/server.ts`                    | Starts the HTTP listener and handles shutdown signals.  |
| `config/environment.ts`                  | Validates and normalizes environment variables.         |
| `domain/shared/domain.ts`                | Defines supported commerce domains.                     |
| `domain/shared/errors.ts`                | Defines safe error categories and envelopes.            |
| `domain/shared/runtimeMode.ts`           | Defines runtime modes and destructive-operation gating. |
| `domain/conversation/states.ts`          | Defines shared, Food, Instamart, and Dineout states.    |
| `domain/conversation/transitions.ts`     | Validates deterministic state transitions.              |
| `domain/conversation/context.ts`         | Defines session context, version, and expiry metadata.  |
| `application/conversation/*`             | Handles session lifecycle, confirmations, and dedup.    |
| `infrastructure/persistence/memory/*`    | Provides in-memory stores for tests and local checks.   |
| `infrastructure/observability/logger.ts` | Creates redacting structured logger.                    |
| `infrastructure/swiggy/endpoints.ts`     | Exposes configured MCP endpoint mapping.                |
| `transport/http/createHttpApp.ts`        | Creates Express app and middleware chain.               |
| `transport/http/healthRoutes.ts`         | Exposes `/healthz` and `/readyz`.                       |

## Key Decisions

| Date       | Decision                                                 | Rationale                                                                       | Impact                                                                     |
| ---------- | -------------------------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 2026-07-28 | Use strict TypeScript with `exactOptionalPropertyTypes`. | Forces explicit handling of absent credentials and optional integration config. | Slightly more verbose config types, better safety.                         |
| 2026-07-28 | Use Node's built-in test runner.                         | Keeps Phase 1 dependency footprint small.                                       | Tests compile before execution.                                            |
| 2026-07-28 | Use typecheck as initial lint gate.                      | Avoids pulling a vulnerable ESLint dependency chain during scaffold creation.   | Richer lint rules can be revisited once dependency advisories are clear.   |
| 2026-07-28 | Keep commerce modules as boundaries only.                | Phase 1 must not jump into runtime Swiggy/WhatsApp implementation.              | Later phases can add behavior without reshaping the tree.                  |
| 2026-07-28 | Bind destructive transitions to domain confirmations.    | A Food confirmation must not authorize Instamart checkout or Dineout booking.   | Transition validation checks confirmation domain, action type, and expiry. |
| 2026-07-28 | Keep Phase 2 persistence adapters in memory only.        | Firestore and production repositories belong to later infrastructure phases.    | Tests can prove contracts without external services.                       |

## Security Considerations

- `.env` files are ignored; `.env.example` contains placeholders only.
- Logger redaction covers authorization headers, cookies, OAuth tokens, auth codes, API keys, and
  PKCE verifiers.
- `DEFAULT_DEV_MODE` defaults to `mock`.
- `live_transaction` mode requires `ENABLE_LIVE_TRANSACTIONS=true`.
- Order placement and booking flags cannot be enabled unless live transactions are enabled.

## Known Limits

- Readiness does not call external providers yet; it reports local config and module boundaries only.
- No production persistence adapters exist in Phase 2.
- No webhook signature verification exists until Phase 3.
- No OAuth token handling exists until Phase 5.
- No commerce actions exist until the domain implementation phases.

## Change History

### 2026-07-28 - Phase 1 Foundation

Created the bootable TypeScript backend scaffold with config validation, structured logging,
health/readiness endpoints, safety flags, and baseline tests.

### 2026-07-28 - Phase 2 Conversation Core

Added typed conversation states, transition validation, session lifecycle handling, pending-action
confirmation service, duplicate-message protection, in-memory contract stores, and focused unit
tests.
