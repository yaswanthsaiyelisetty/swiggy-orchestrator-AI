# ADR 0001: Implementation Language and Core Runtime Stack

## Title

Adopt Node.js + TypeScript (strict) for the MVP backend implementation.

## Status

Accepted

## Context

The repository is currently specification-first and has no runtime code.
The project requires:

- deterministic conversation state transitions
- webhook-centric request handling
- strict validation at transport and application boundaries
- controlled orchestration between Gemini and Swiggy MCP
- strong safety controls for destructive operations

The official Swiggy Builders Club docs are language-agnostic and support MCP-compatible clients across multiple ecosystems.

## Decision

Use the following implementation stack for MVP:

- Node.js runtime
- TypeScript with strict compiler settings
- Express for HTTP endpoints (webhook, OAuth callback, health)
- Gemini JavaScript/TypeScript SDK integration adapter
- TypeScript MCP-compatible client/gateway for Swiggy MCP
- Zod for schema validation
- Firestore behind repository interfaces
- Structured logging and audit events
- Vitest for testing

## Reasons

1. **Type-safe state machine and plans**: strong typing for conversation states, pending actions, and execution plans.
2. **Webhook ergonomics**: Node.js + Express fits event-driven HTTP webhook pipelines.
3. **Async orchestration**: native async model is well-suited for MCP calls, retries, locks, and confirmation checks.
4. **Validation-first architecture**: Zod supports strict boundary validation for transport payloads and model proposals.
5. **Single-language consistency**: shared types across transport, application, domain, and infrastructure layers.
6. **MCP ecosystem fit**: official docs and examples include robust TypeScript client patterns.

## Alternatives Considered

### 1) Python + FastAPI

- Pros: strong API ergonomics, mature async support.
- Cons: current phase prioritizes a TypeScript-first architecture with shared typed contracts across layers and webhook-heavy control flow.

### 2) LangGraph-first orchestration

- Pros: graph orchestration abstraction.
- Cons: introduces orchestration complexity before deterministic backend controls are established.

### 3) OpenAI Agents SDK-first runtime

- Pros: fast prototyping for tool orchestration.
- Cons: risks over-coupling state transitions and safety policy to agent runtime decisions rather than deterministic backend policy enforcement.

### 4) Workflow-engine-based architecture

- Pros: advanced orchestration and retries.
- Cons: premature for MVP; adds operational and design overhead without immediate value.

## Positive Consequences

- Clear typed domain model and state machine
- Better compile-time safety for action routing and policy checks
- Predictable modular-monolith structure
- Faster consistency checks across application modules

## Negative Consequences

- Team must maintain strict TypeScript discipline
- Additional upfront schema/type modeling effort
- Requires careful runtime validation despite static typing

## Security Implications

- Type-safe contracts reduce accidental unsafe flows.
- Zod validation reduces malformed request and prompt-output risks.
- Explicit interfaces help isolate secrets/tokens in infrastructure adapters.
- No language-level mechanism replaces required token redaction and confirmation policy controls.

## Conditions for Future Review

Revisit this ADR if any of the following occurs:

1. Swiggy SDK/client support materially changes in favor of another runtime.
2. Team staffing constraints require Python-first implementation.
3. Operational constraints of target hosting platform strongly favor a different runtime.
4. MVP complexity evolves into workflow patterns that justify alternate orchestration architecture.
