# Phase 5 QA Report

## Result

PASS - Phase 5 Swiggy OAuth and shared MCP infrastructure foundation is implemented.

## Scope Verified

Phase 5 is limited to authentication and shared tool-transport foundations:

- OAuth PKCE S256 verifier/challenge generation
- one-time OAuth state issuance, expiry, validation, and replay rejection
- Swiggy OAuth connect, callback, status, reauth, and logout route handlers
- Swiggy OAuth provider adapter for authorization URL creation, token exchange, logout, and optional dynamic public-client registration
- token-store boundary with AES-256-GCM support when `TOKEN_ENCRYPTION_KEY` is configured
- local-only reversible token wrapper for no-key local/test runs
- shared Swiggy MCP JSON-RPC `tools/call` client
- Food, Instamart, and Dineout MCP tool allowlists matching documented tool counts
- confirmation requirement before shared client calls non-idempotent tools
- reauth-required mapping for HTTP 401 and JSON-RPC `-32001`
- readiness metadata for OAuth and MCP configuration

No Food ordering flow, Instamart checkout flow, Dineout booking flow, production persistence,
live OAuth credentials, or live Swiggy MCP calls were implemented.

## Official Contract References

- Swiggy Builders Club Authenticate docs describe OAuth 2.1 + PKCE, `/auth/authorize`,
  `/auth/token`, `/auth/logout`, 5-day access tokens, and dynamic registration guidance.
- Swiggy Builders Club MCP reference docs identify Food, Instamart, and Dineout MCP endpoints and
  tool counts.
- Swiggy Builders Club developer/production docs identify HTTP 401 and JSON-RPC `-32001` as
  reauth triggers, and mark order placement, checkout, and booking as non-idempotent operations.

## Validation Commands

| Check | Result |
|---|---|
| `npm run build` | PASS |
| `npm test` | PASS - 78 tests |
| `npm run lint` | PASS |
| `npm run format` | PASS |
| `npm audit --json` | PASS - 0 vulnerabilities |
| `git diff --check` | PASS |
| `node scripts/module_scanner.js src` | PASS with one warning: tests live in top-level `tests/`, matching the project structure |
| secret-pattern scan | PASS - placeholders, docs, redaction paths, and test fixtures only |
| `/healthz` smoke check | PASS - server reports `status: "ok"` |
| `/readyz` smoke check | PASS - OAuth and MCP readiness metadata present |
| `/oauth/swiggy/connect` unconfigured smoke check | PASS - returns safe 400 until redirect URI is configured |

## Behavior Verified

- OAuth connect returns an authorization URL with PKCE challenge and state
- OAuth callback validates one-time state and stores token metadata without returning access tokens
- OAuth state replay is rejected
- OAuth status reports connected and reauth-required state
- OAuth logout calls the provider boundary and deletes the local token
- missing OAuth redirect configuration produces a safe 400 response
- dynamic client registration sends a public PKCE client payload and caches the returned client id
- shared MCP client sends allowlisted tools through JSON-RPC `tools/call`
- shared MCP client rejects cross-domain or unknown tools before network access
- shared MCP client requires confirmation before non-idempotent tools
- shared MCP client maps auth failures to reauth-required errors
