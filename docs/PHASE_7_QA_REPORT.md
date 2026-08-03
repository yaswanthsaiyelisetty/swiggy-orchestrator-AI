# Phase 7 QA Report - Instamart Domain Implementation

## Summary

Phase 7 implements the Instamart commerce module behind the existing OAuth, MCP, confirmation,
and HTTP boundaries. The implementation covers address handling, product discovery, go-to items,
cart updates, cart review, coupon listing/application, payment-option checks, explicit checkout
confirmation, non-idempotent checkout recovery, and order tracking.

No Dineout booking, multi-domain orchestration, production persistence, or Gemini-backed WhatsApp
turn execution was implemented in this phase.

## Source References

- Instamart reference: `https://mcp.swiggy.com/builders/docs/reference/instamart/`
- `search_products`: `https://mcp.swiggy.com/builders/docs/reference/instamart/search_products/`
- `update_cart`: `https://mcp.swiggy.com/builders/docs/reference/instamart/update_cart/`
- `get_cart`: `https://mcp.swiggy.com/builders/docs/reference/instamart/get_cart/`
- `list_coupons`: `https://mcp.swiggy.com/builders/docs/reference/instamart/list_coupons/`
- `get_payment_options`: `https://mcp.swiggy.com/builders/docs/reference/instamart/get_payment_options/`
- `checkout`: `https://mcp.swiggy.com/builders/docs/reference/instamart/checkout/`
- `track_order`: `https://mcp.swiggy.com/builders/docs/reference/instamart/track_order/`
- Production retry guidance: `https://mcp.swiggy.com/builders/docs/build/ship-to-production/`
- OAuth guidance: `https://mcp.swiggy.com/builders/docs/start/authenticate/`

## Implemented Runtime Surface

- `src/domain/instamart/policies.ts`
- `src/application/instamart/*`
- `src/infrastructure/swiggy/instamartMcpGateway.ts`
- `src/transport/http/instamartRoutes.ts`

Mounted HTTP routes:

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

## Safety Controls

| Control | Phase 7 result |
|---|---|
| Domain allowlist | Instamart tools are routed only through `src/domain/swiggy/mcpTools.ts`. |
| Cart authority | Checkout confirmation and placement both re-read `get_cart`. |
| Confirmation binding | Checkout requires a pending Instamart `checkout` confirmation bound to the cart snapshot. |
| Order minimum | Checkout is blocked below INR 99. |
| Order cap | Checkout is blocked above INR 1000. |
| Payment method | The current checkout path uses `Cash` only when reported by `get_payment_options`. |
| Non-idempotent recovery | On uncertain checkout failure, the service checks recent Instamart orders before reporting uncertainty. |
| Tracking throttle | Instamart tracking requests are throttled to no more than once every 10 seconds per user/order. |
| Destructive consent | Address deletion and cart clearing require explicit acknowledgement flags. |

## Test Coverage

- Unit tests for Instamart policy guards.
- Unit tests for cart snapshot hashing and cart/payment extraction helpers.
- Unit tests for `InstamartOrderingService` confirmation, checkout, recovery, consent, and tracking behavior.
- Unit tests for the Swiggy Instamart MCP gateway tool/parameter mapping.
- HTTP integration tests for OAuth-gated Instamart routes.
- Existing health/readiness and MCP allowlist tests updated for Phase 7 metadata and tool coverage.

## Verification Results

| Check | Result |
|---|---|
| `npm run format` | PASS |
| `npm run build` | PASS |
| `npm test` | PASS - 119 tests, 35 suites |
| `npm run lint` | PASS |
| `npm audit --json` | PASS - 0 vulnerabilities |
| module scanner over `src/` | PASS - 0 errors, 1 expected warning because tests live at repository root |
| secret-pattern scan | PASS - placeholders, docs, redaction paths, and test fixtures only |
| `/healthz` smoke | PASS |
| `/readyz` smoke | PASS - reports Instamart implemented, Phase 7, INR 99 minimum, INR 1000 cap, Cash payment path |
| `/instamart/addresses` without token | PASS - returns 401 `SWIGGY_OAUTH_TOKEN_MISSING` |

Final local smoke server was restarted from rebuilt output on `http://127.0.0.1:3000`.

## Remaining Scope

- Phase 8 Dineout domain implementation.
- Phase 9 multi-domain orchestration with separate confirmations for each destructive action.
- Production persistence, CI, tracing, metrics, audit storage, and live transaction approval checks.
