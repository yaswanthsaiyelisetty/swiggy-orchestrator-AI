# Application Source

This module contains the Phase 1 runtime foundation and Phase 2 core conversation framework for
Swiggy AI Concierge. It establishes configuration loading, logging, HTTP bootstrapping, health
checks, error envelopes, typed conversation states, transition validation, pending confirmations,
duplicate-message protection, session lifecycle helpers, and named module boundaries for the later
Food, Instamart, Dineout, WhatsApp, Gemini, OAuth, and MCP work.

## Overview

The source tree is a modular monolith. Phase 2 intentionally avoids live WhatsApp, Gemini, Swiggy
MCP, OAuth, checkout, order placement, booking, and tracking behavior.

## Core Responsibilities

- Load and validate environment configuration with safe defaults.
- Provide structured logging with secret redaction paths.
- Expose `/healthz` and `/readyz` endpoints.
- Define shared domain names, runtime modes, and safe error taxonomy.
- Define shared and domain-specific conversation states.
- Validate state transitions and confirmation-bound destructive transitions.
- Provide session expiration helpers, duplicate-message protection, pending-action stores, and
  confirmation service contracts.
- Preserve clear folder boundaries for future application and infrastructure modules.

## Non-Responsibilities

- No Swiggy MCP tool calls.
- No WhatsApp webhook processing.
- No Gemini prompt or model invocation.
- No OAuth token exchange or persistence.
- No cart, checkout, order, or booking execution.

## Dependencies

Runtime dependencies:

- `express` for the HTTP app.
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
| `getSwiggyMcpEndpoints()` | Returns configured domain MCP endpoints. |

## Directory Structure

```text
src/
  application/
    authentication/
    commerce/
    conversation/
    tracking/
  bootstrap/
  config/
  domain/
    confirmation/
    conversation/
    shared/
    users/
  infrastructure/
    observability/
    persistence/
    swiggy/
  transport/
    http/
```

## Related Documents

- [Source Design](DESIGN.md)
- [System Design](../docs/SYSTEM_DESIGN.md)
- [Implementation Plan](../docs/IMPLEMENTATION_PLAN.md)
