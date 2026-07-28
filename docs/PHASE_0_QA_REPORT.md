# Phase 0 QA Report

QA date: 2026-07-28

## Result

PASS - Phase 1 may begin after Phase 0 documentation is reviewed/committed.

Runtime implementation was not started during this QA correction.

---

## Scope Reviewed

Read and updated:

- `README.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `docs/SYSTEM_DESIGN.md`
- `docs/DOCUMENT_CONSISTENCY_REPORT.md`

Read for consistency:

- `docs/adr/0001-implementation-language.md`

Official Swiggy Builders Club sources checked:

- `https://mcp.swiggy.com/builders/llms.txt`
- `https://mcp.swiggy.com/builders/docs/start/authenticate/`
- `https://mcp.swiggy.com/builders/docs/reference/food/`
- `https://mcp.swiggy.com/builders/docs/reference/instamart/`
- `https://mcp.swiggy.com/builders/docs/reference/dineout/`
- `https://mcp.swiggy.com/builders/docs/build/recipes/order-food/`
- `https://mcp.swiggy.com/builders/docs/build/recipes/order-groceries/`
- `https://mcp.swiggy.com/builders/docs/build/recipes/book-a-table/`
- `https://mcp.swiggy.com/builders/docs/build/recipes/combined/`
- `https://mcp.swiggy.com/builders/docs/build/ship-to-production/`
- `https://mcp.swiggy.com/builders/docs/reference/errors/`

---

## Corrected QA Finding

Earlier QA wording incorrectly treated multi-vertical product scope as an overstatement. The corrected finding is:

> README correctly describes the full multi-vertical product vision, but must clearly distinguish currently implemented modules, planned core modules, and future enhancements.

The documents now use these status concepts:

- Designed
- Planned
- Not implemented
- Future enhancement
- Requires external approval

No domain is labelled as currently implemented.

---

## Product Scope Verification

The project scope is:

- Food ordering
- Instamart grocery ordering
- Dineout table booking
- Tracking
- Address and location handling
- Cart management
- User confirmation
- WhatsApp interaction
- Multi-domain orchestration after single-domain reliability

Food is the first implementation vertical, not the entire product.

Instamart and Dineout are planned core product modules, not optional future ideas.

Future enhancements remain separate:

- voice-note ordering
- multilingual speech
- group ordering
- collaborative carts
- proactive recommendations
- advanced memory
- autonomous event planning

---

## Official Tool Verification

### Food

Food endpoint: `POST mcp.swiggy.com/food`

Verified Food tools:

| Tool | Required parameters | Optional parameters | Behaviour |
|---|---|---|---|
| `get_addresses` | none | none | read-only |
| `search_restaurants` | `addressId`, `query` | `offset` | read-only |
| `search_menu` | `addressId`, `query` | `restaurantIdOfAddedItem`, `vegFilter`, `offset` | read-only |
| `get_restaurant_menu` | `addressId`, `restaurantId` | `page`, `pageSize` | read-only |
| `update_food_cart` | `restaurantId`, `cartItems`, `addressId` | `restaurantName` | mutating |
| `get_food_cart` | `addressId` | `restaurantName` | read-only |
| `fetch_food_coupons` | `restaurantId`, `addressId` | `couponCode` | read-only |
| `apply_food_coupon` | `couponCode`, `addressId` | `cartId` | mutating |
| `flush_food_cart` | none | none | mutating |
| `place_food_order` | `addressId` | `paymentMethod` | mutating, non-idempotent |
| `get_food_orders` | `addressId` | `orderCount` | read-only |
| `get_food_order_details` | `orderId` | none | read-only |
| `track_food_order` | none | `orderId` | read-only |
| `report_error` | `tool`, `errorMessage` | `domain`, `flowDescription`, `toolContext`, `userNotes` | support/reporting |

Food-specific constraints documented:

- recommend only `availabilityStatus: "OPEN"` restaurants.
- enforce the documented INR 1000 Builders Club cap.
- filter unsupported coupon/payment combinations.
- do not claim future-scheduled Food delivery.
- do not blind-retry `place_food_order`.
- poll tracking no faster than every 10 seconds.

### Instamart

Instamart endpoint: `POST mcp.swiggy.com/im`

Verified Instamart tools:

| Tool | Required parameters | Optional parameters | Behaviour |
|---|---|---|---|
| `get_addresses` | none | none | read-only |
| `create_address` | `fullAddress`, `addressLine`, `addressLine2`, `city`, `postalCode`, `latitude`, `longitude`, `addressCategory`, `userName`, `userPhone` | `locality`, `addressTag`, `receiverName`, `receiverPhone` | mutating |
| `delete_address` | `addressId` | none | mutating |
| `search_products` | `addressId`, `query` | `offset` | read-only |
| `your_go_to_items` | `addressId` | `offset` | read-only |
| `update_cart` | `selectedAddressId`, `items` | none | mutating |
| `get_cart` | none | none | read-only |
| `clear_cart` | none | none | mutating |
| `checkout` | `addressId` | `paymentMethod` | mutating, non-idempotent |
| `get_orders` | none | `count`, `orderType`, `activeOnly` | read-only |
| `get_order_details` | `orderId` | none | read-only |
| `track_order` | `orderId`, `lat`, `lng` | none | read-only |
| `report_error` | `tool`, `errorMessage` | `domain`, `flowDescription`, `toolContext`, `userNotes` | support/reporting |

Instamart-specific constraints documented:

- products and variants are address-sensitive.
- selected variants must use verified `spinId`.
- `update_cart` replaces the Instamart cart with the provided items.
- Food and Instamart carts are independent.
- refresh `get_cart` before confirmation and checkout.
- show only `availablePaymentMethods` from `get_cart`.
- handle serviceability, stock, minimum-order, and checkout cap restrictions.
- do not blind-retry `checkout`.
- poll tracking no faster than every 10 seconds.

### Dineout

Dineout endpoint: `POST mcp.swiggy.com/dineout`

Verified Dineout tools:

| Tool | Required parameters | Optional parameters | Behaviour |
|---|---|---|---|
| `get_saved_locations` | none | none | read-only |
| `search_restaurants_dineout` | `query` | `entityType`, `addressId`, `latitude`, `longitude` | read-only |
| `get_restaurant_details` | `restaurantId`, `latitude`, `longitude` | none | read-only |
| `get_available_slots` | `restaurantId`, `date`, `latitude`, `longitude` | none | read-only |
| `create_cart` | `restaurantId`, `cartType`, `latitude`, `longitude` | `slotId`, `itemId`, `reservationTime`, `guestCount`, `billAmount`, `source` | mutating |
| `book_table` | `restaurantId`, `slotId`, `itemId`, `reservationTime`, `guestCount`, `latitude`, `longitude` | none | mutating, non-idempotent |
| `get_booking_status` | `orderId` | none | read-only |
| `report_error` | `tool`, `errorMessage` | `domain`, `flowDescription`, `toolContext`, `userNotes` | support/reporting |

Dineout-specific constraints documented:

- use saved locations or coordinates according to the official search guidance.
- require restaurant, date, time slot, party size, and location before booking.
- current booking flow supports free reservations only.
- use free slot deals (`isFree=true`, `bookingPrice=0`) for table booking.
- do not blind-retry `book_table`.
- do not document cancellation behaviour unless officially supported.

---

## Architecture Corrections Verified

- All three Swiggy domains are part of product scope.
- Food remains first in implementation order.
- No domain is falsely marked implemented.
- Instamart and Dineout are planned core modules, not future enhancements.
- Multi-domain execution is planned after individual domain flows.
- Future enhancements are separated from planned core modules.
- Domain-specific states are documented for Food, Instamart, and Dineout.
- Food and Instamart carts are documented as independent.
- Dineout booking state is documented separately from cart state.
- Multi-domain transactions require independent confirmations per domain.
- Gemini may propose domains but cannot choose arbitrary MCP tool names.
- Backend allowlisted routing owns MCP execution.

---

## Validation Results

Final local validation:

- `git status --short`: README modified; `docs/` files visible as intent-to-add.
- `git diff --check`: clean. Git only reported LF-to-CRLF working-copy warnings.
- stale scope scan: clean for obsolete single-domain-scope phrases and old milestone labels.
- secret scan: only placeholder environment variable names were found (`WA_VERIFY_TOKEN`, `WA_APP_SECRET`, `WA_ACCESS_TOKEN`, `GEMINI_API_KEY`, `TOKEN_ENCRYPTION_KEY`).
- Mermaid validation: all 20 diagrams rendered successfully with `@mermaid-js/mermaid-cli`.
- runtime implementation: not started.

---

## Final Decision

PASS - Phase 1 may begin after the Phase 0 documentation diff is reviewed/committed.

Phase 1 should still be limited to repository foundation only. It must not implement live Swiggy transactions, WhatsApp behaviour, Gemini calls, or domain flows yet.
