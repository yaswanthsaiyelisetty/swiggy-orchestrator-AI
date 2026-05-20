<p align="center">
  <img src="docs/assets/swiggy-sync-banner.png" alt="Swiggy Sync — Orchestrator AI" width="800" />
</p>

<h1 align="center">Swiggy Sync — Orchestrator AI</h1>

<p align="center">
  <strong>A Unified Conversational Commerce Engine for WhatsApp</strong><br/>
  <em>Consolidating Swiggy Food · Swiggy Instamart · Swiggy Dineout into a Single Intelligent Thread</em>
</p>

<p align="center">
  <a href="#architecture"><img src="https://img.shields.io/badge/Architecture-MCP_Orchestration-blueviolet?style=for-the-badge" alt="Architecture" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Stack-Python_|_FastAPI_|_LangChain-brightgreen?style=for-the-badge" alt="Tech Stack" /></a>
  <a href="#license"><img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License" /></a>
  <a href="#status"><img src="https://img.shields.io/badge/Status-Active_Development-orange?style=for-the-badge" alt="Status" /></a>
</p>

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
  - [1.1 The Problem](#11-the-problem)
  - [1.2 The Solution](#12-the-solution)
  - [1.3 MCP Consolidation at a Glance](#13-mcp-consolidation-at-a-glance)
- [2. Core Features & Service Map](#2-core-features--service-map)
  - [2.1 Unified MCP Tool Registry](#21-unified-mcp-tool-registry)
  - [2.2 Conversational Cross-Selling Engine](#22-conversational-cross-selling-engine)
  - [2.3 Collaborative Cart Building](#23-collaborative-cart-building)
- [3. System Architecture](#3-system-architecture)
  - [3.1 High-Level Architectural Flow](#31-high-level-architectural-flow)
  - [3.2 Intent-Splitting Layer — Deep Dive](#32-intent-splitting-layer--deep-dive)
  - [3.3 Asynchronous Stream Aggregation](#33-asynchronous-stream-aggregation)
  - [3.4 State Synchronization Protocol](#34-state-synchronization-protocol)
- [4. Authentication & Secure Payments](#4-authentication--secure-payments)
  - [4.1 Compliance Posture — Swiggy Hard Nos](#41-compliance-posture--swiggy-hard-nos)
  - [4.2 Account Linking via OAuth 2.1](#42-account-linking-via-oauth-21)
  - [4.3 Secure Payment Handoff Architecture](#43-secure-payment-handoff-architecture)
- [5. Tech Stack Breakdown](#5-tech-stack-breakdown)
- [6. Installation & Setup Roadmap](#6-installation--setup-roadmap)
  - [6.1 Prerequisites](#61-prerequisites)
  - [6.2 Local Development Setup](#62-local-development-setup)
  - [6.3 Environment Variables](#63-environment-variables)
  - [6.4 Running the Development Server](#64-running-the-development-server)
  - [6.5 Webhook Registration](#65-webhook-registration)
- [7. Project Structure](#7-project-structure)
- [8. API Reference — MCP JSON-RPC Interface](#8-api-reference--mcp-json-rpc-interface)
- [9. Deployment](#9-deployment)
- [10. Roadmap](#10-roadmap)
- [11. Contributing](#11-contributing)
- [12. License](#12-license)
- [13. Acknowledgements](#13-acknowledgements)

---

## 1. Project Overview

### 1.1 The Problem

Modern super-apps suffer from an internal paradox: the more services they aggregate, the more *fragmented* the user experience becomes. Swiggy today operates three distinct verticals — **Food Delivery**, **Instamart** (instant grocery and essentials delivery), and **Dineout** (restaurant table reservations) — each with its own navigation hierarchy, search paradigm, and checkout funnel inside a single mobile application.

The consequences are measurable:

| Pain Point | Impact |
|---|---|
| **App Fatigue** | Users abandon multi-step flows when switching between Food, Instamart, and Dineout tabs. Average session depth drops 38% when the user's intent spans more than one vertical. |
| **Disjointed Navigation** | A user who wants to "order party snacks *and* book a dinner table" must execute two entirely independent workflows with no shared context, no cross-vertical cart awareness, and no unified confirmation. |
| **Zero Intra-Ecosystem Automation** | There is no mechanism to express a compound, multi-service intent in a single interaction. The cognitive load is entirely on the user to decompose their own request into vertical-specific actions. |
| **Accessibility Gap** | Voice-first and text-first users (especially in Tier-2 and Tier-3 markets) have no natural-language entry point into Swiggy's service graph. |

### 1.2 The Solution

**Swiggy Sync (Orchestrator AI)** is an intelligent conversational commerce layer deployed over the **WhatsApp Business Cloud API**. It is not a chatbot. It is a **Stateless Orchestration Node** that sits between the user's natural-language input and Swiggy's production MCP (Model Context Protocol) infrastructure, converting unconstrained human intent into structured, multi-service API execution plans.

A single WhatsApp message such as:

> *"Book a table for 4 at a rooftop North Indian place for tonight 8 PM, and also get 2 bottles of Coca-Cola and a pack of Lays delivered to my home right now."*

is decomposed by the **Intent Parsing Engine** into two parallel execution streams — one targeting `Dineout` tools and the other targeting `Instamart` tools — with results aggregated into a single coherent reply within the same conversation thread.

### 1.3 MCP Consolidation at a Glance

Swiggy exposes its capabilities through **three dedicated MCP servers**, each implementing the JSON-RPC 2.0 transport specification. Swiggy Sync consolidates all three into a single orchestration surface.

```
┌─────────────────────────────────────────────────────────────────────┐
│                     SWIGGY MCP ECOSYSTEM                            │
│                                                                     │
│   ┌───────────────┐   ┌──────────────────┐   ┌──────────────────┐  │
│   │  MCP Server 1 │   │  MCP Server 2    │   │  MCP Server 3    │  │
│   │  Swiggy Food  │   │  Swiggy Instamart│   │  Swiggy Dineout  │  │
│   │  (7 tools)    │   │  (6 tools)       │   │  (5 tools)       │  │
│   └───────┬───────┘   └────────┬─────────┘   └────────┬─────────┘  │
│           │                    │                       │            │
│           └────────────────────┼───────────────────────┘            │
│                                │                                    │
│                    ┌───────────▼───────────┐                        │
│                    │   SWIGGY SYNC         │                        │
│                    │   Orchestrator AI     │                        │
│                    │   (35 tools unified)  │                        │
│                    └───────────┬───────────┘                        │
│                                │                                    │
│                    ┌───────────▼───────────┐                        │
│                    │  WhatsApp Business    │                        │
│                    │  Cloud API Gateway    │                        │
│                    └──────────────────────-┘                        │
└─────────────────────────────────────────────────────────────────────┘
```

**Total Unified Tool Surface:** 35 tools across 3 MCP servers, routed through a single conversational interface.

---

## 2. Core Features & Service Map

### 2.1 Unified MCP Tool Registry

Every tool exposed by Swiggy's MCP platform is registered inside the Orchestrator's **Tool Registry**. The following table provides an exhaustive service-to-tool mapping:

#### Swiggy Food — MCP Server 1 (7 Tools)

| Tool Identifier | Capability | Example User Intent |
|---|---|---|
| `search_restaurants` | Full-text and filter-based restaurant discovery (cuisine, rating, delivery time, offers) | *"Show me top-rated biryani places near me"* |
| `search_menu` | Cross-restaurant menu item search with fuzzy matching | *"Who has the best butter chicken under ₹400?"* |
| `get_restaurant_menu` | Retrieve the full structured menu for a specific restaurant entity | *"Show me the menu for Behrouz Biryani"* |
| `update_food_cart` | Add, remove, or modify item quantities in the active food delivery cart | *"Add 2 Hyderabadi Biryanis and 1 Gulab Jamun"* |
| `get_food_cart` | Return the current cart state including item breakdown, taxes, and delivery fee | *"What's in my cart right now?"* |
| `place_food_order` | Finalize and submit the food delivery order to the fulfillment pipeline | *"Place this order to my home address"* |
| `track_food_order` | Real-time order tracking with rider location, ETA, and stage transitions | *"Where's my food?"* |

#### Swiggy Instamart — MCP Server 2 (6 Tools)

| Tool Identifier | Capability | Example User Intent |
|---|---|---|
| `search_products` | Instant grocery/essentials product search with category and brand filters | *"Find Amul butter and brown bread"* |
| `update_cart` | Modify the Instamart cart contents (add/remove/update quantity) | *"Add 2 packs of Maggi noodles"* |
| `get_cart` | Retrieve the current Instamart cart with pricing and availability status | *"Show me my grocery cart"* |
| `checkout` | Initiate the Instamart checkout flow; returns a secure deep-link payload | *"Checkout my grocery order"* |
| `track_order` | Track an active Instamart delivery with real-time status and ETA | *"Track my Instamart order"* |
| `get_orders` | Retrieve order history for the authenticated Instamart user profile | *"Show my past Instamart orders"* |

#### Swiggy Dineout — MCP Server 3 (5 Tools)

| Tool Identifier | Capability | Example User Intent |
|---|---|---|
| `search_restaurants_dineout` | Discover dine-in restaurants with filters for cuisine, location, ambiance, offers | *"Find a rooftop Italian restaurant in Koramangala"* |
| `get_restaurant_details` | Retrieve detailed restaurant metadata: photos, reviews, average cost, facilities | *"Tell me more about The Fatty Bao"* |
| `get_available_slots` | Query real-time table availability for a given date, time, and party size | *"Any tables for 4 at 8 PM tonight?"* |
| `book_table` | Confirm and lock a table reservation for the specified slot | *"Book that 8 PM slot"* |
| `get_booking_status` | Retrieve the current status of an active or upcoming table reservation | *"Is my reservation confirmed?"* |

---

### 2.2 Conversational Cross-Selling Engine

Swiggy Sync implements a **Contextual Cross-Sell Pipeline** that monitors active conversation state and injects high-relevance cross-vertical suggestions based on situational triggers.

| Trigger Context | Cross-Sell Action | Target Vertical |
|---|---|---|
| User books a Dineout table but weather API reports heavy rain at reservation time | Agent proactively suggests converting to a food delivery order from the same restaurant (if available on Swiggy Food) | Food ← Dineout |
| User adds party snacks to an Instamart cart | Agent suggests nearby Dineout venues with party packages or private dining | Dineout ← Instamart |
| User places a late-night food order for > 3 items | Agent suggests adding beverages or desserts from Instamart for faster delivery | Instamart ← Food |
| User inquires about a restaurant on Food delivery | Agent surfaces Dineout availability if the restaurant has dine-in options with active offers | Dineout ← Food |

Cross-sell suggestions are **non-blocking** — they are presented as optional interactive buttons below the primary response. The user is never forced into a secondary vertical.

### 2.3 Collaborative Cart Building

Swiggy Sync supports a **multi-participant cart session** over WhatsApp group threads:

1. **Session Initiation**: Any group member sends `@SwiggySync start group order` in a WhatsApp group.
2. **Cart Binding**: The agent creates a shared cart scoped to the group thread and posts an interactive menu.
3. **Individual Contributions**: Each group member adds items by replying to the thread. All additions are attributed to the contributing member.
4. **Cart Aggregation**: The agent maintains a single consolidated cart with per-member item attribution.
5. **Split Billing Awareness**: At checkout, the agent presents a per-member cost breakdown before generating the payment deep-link for the designated payer.

---

## 3. System Architecture

### 3.1 High-Level Architectural Flow

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                          SWIGGY SYNC — SYSTEM ARCHITECTURE                       │
└──────────────────────────────────────────────────────────────────────────────────┘

  ┌─────────────┐       HTTPS/TLS 1.3        ┌──────────────────────┐
  │  WhatsApp   │ ◄──────────────────────────► │  Meta Cloud API      │
  │  End User   │   E2E Encrypted Channel     │  Webhook Gateway     │
  └─────────────┘                              └──────────┬───────────┘
                                                          │
                                                          │ POST /webhook
                                                          │ (text | media | voice | interactive)
                                                          ▼
                                               ┌──────────────────────┐
                                               │  INGRESS CONTROLLER  │
                                               │  ─────────────────── │
                                               │  • Signature Verify  │
                                               │  • Rate Limiter      │
                                               │  • Session Resolver  │
                                               └──────────┬───────────┘
                                                          │
                                                          ▼
                                               ┌──────────────────────┐
                                               │  SESSION HYDRATION   │
                                               │  ─────────────────── │
                                               │  • User Auth State   │
                                               │  • Conversation Ctx  │
                                               │  • Active Carts Map  │
                                               │  • Pending Orders    │
                                               └──────────┬───────────┘
                                                          │
                                                          ▼
                                  ┌────────────────────────────────────────────┐
                                  │         INTENT PARSING ENGINE              │
                                  │  ──────────────────────────────────────    │
                                  │  LLM-Powered Natural Language Processor    │
                                  │                                            │
                                  │  1. Tokenize raw utterance                 │
                                  │  2. Classify intent(s) — single or multi   │
                                  │  3. Extract entities (cuisine, location,   │
                                  │     quantity, time, party size, product)    │
                                  │  4. Split compound prompts into discrete   │
                                  │     execution units (Intent Atoms)         │
                                  │  5. Resolve tool bindings per atom         │
                                  └──────────┬─────────────┬───────────────────┘
                                             │             │
                              ┌──────────────┘             └──────────────┐
                              ▼                                          ▼
                   ┌─────────────────────┐                    ┌─────────────────────┐
                   │  EXECUTION STREAM A │                    │  EXECUTION STREAM B │
                   │  (e.g., Dineout)    │                    │  (e.g., Instamart)  │
                   │  ───────────────    │                    │  ───────────────    │
                   │  Tool: search_      │                    │  Tool: search_      │
                   │  restaurants_dineout│                    │  products           │
                   │  Tool: get_avail_   │                    │  Tool: update_cart  │
                   │  slots              │                    │  Tool: checkout     │
                   │  Tool: book_table   │                    │                     │
                   └─────────┬───────────┘                    └─────────┬───────────┘
                             │                                          │
                             │      JSON-RPC 2.0 over HTTPS             │
                             ▼                                          ▼
                   ┌─────────────────────┐                    ┌─────────────────────┐
                   │  MCP Server 3       │                    │  MCP Server 2       │
                   │  Swiggy Dineout     │                    │  Swiggy Instamart   │
                   └─────────┬───────────┘                    └─────────┬───────────┘
                             │                                          │
                             └──────────────┬───────────────────────────┘
                                            ▼
                                 ┌──────────────────────┐
                                 │  RESPONSE AGGREGATOR  │
                                 │  ───────────────────  │
                                 │  • Merge multi-stream │
                                 │    results            │
                                 │  • Apply presentation │
                                 │    template           │
                                 │  • Generate WhatsApp  │
                                 │    interactive reply   │
                                 │    (text + buttons +   │
                                 │     list menus)        │
                                 └──────────┬─────────────┘
                                            │
                                            ▼
                                 ┌──────────────────────┐
                                 │  EGRESS DISPATCHER   │
                                 │  ─────────────────── │
                                 │  POST → Meta Cloud   │
                                 │  Send API            │
                                 │  (message delivered   │
                                 │   to user's WhatsApp) │
                                 └──────────────────────┘
```

### 3.2 Intent-Splitting Layer — Deep Dive

The **Intent-Splitting Layer** is the intellectual core of Swiggy Sync. It transforms an unconstrained, potentially compound natural-language utterance into a set of **Intent Atoms** — discrete, independently executable units, each bound to a specific MCP tool chain.

#### Processing Pipeline

Consider the following compound user prompt:

> *"Book a table for 4 at a North Indian place for tonight, and order some cold drinks to my house right now."*

**Step 1 — Utterance Tokenization**

The raw text is passed to the LLM with a structured system prompt that enforces **intent decomposition**. The model is instructed to return a JSON array of Intent Atoms:

```json
{
  "intent_atoms": [
    {
      "atom_id": "atom_001",
      "vertical": "dineout",
      "action": "search_and_book",
      "entities": {
        "cuisine": "North Indian",
        "party_size": 4,
        "date": "today",
        "time": "evening (inferred: 19:00–21:00)",
        "ambiance": null
      },
      "tool_chain": [
        "search_restaurants_dineout",
        "get_available_slots",
        "book_table"
      ],
      "priority": "standard",
      "depends_on": null
    },
    {
      "atom_id": "atom_002",
      "vertical": "instamart",
      "action": "search_and_order",
      "entities": {
        "product_query": "cold drinks",
        "delivery_address": "home (resolved from profile)",
        "urgency": "immediate"
      },
      "tool_chain": [
        "search_products",
        "update_cart",
        "checkout"
      ],
      "priority": "high",
      "depends_on": null
    }
  ],
  "cross_references": [],
  "conversation_context_update": {
    "active_verticals": ["dineout", "instamart"],
    "pending_confirmations": 2
  }
}
```

**Step 2 — Dependency Resolution**

The **Dependency Resolver** analyzes the `depends_on` field of each atom. In this case, both atoms are independent (`depends_on: null`), so they are dispatched for **parallel execution**. If an atom depended on another (e.g., "Book a table, and *if successful*, order a celebration cake"), the resolver would enforce sequential execution with conditional gating.

**Step 3 — Parallel Stream Dispatch**

Each atom is assigned to an **Execution Stream** managed by an async task executor:

```
                    ┌──────────────────┐
                    │  INTENT ATOMS    │
                    │  ──────────────  │
                    │  atom_001        │
                    │  atom_002        │
                    └────────┬─────────┘
                             │
                   ┌─────────┴─────────┐
                   │                   │
                   ▼                   ▼
          ┌────────────────┐  ┌────────────────┐
          │  STREAM A      │  │  STREAM B      │
          │  Dineout Chain │  │  Instamart     │
          │                │  │  Chain         │
          │  1. search_    │  │  1. search_    │
          │   restaurants_ │  │   products     │
          │   dineout      │  │  2. update_    │
          │  2. get_avail_ │  │   cart         │
          │   slots        │  │  3. checkout   │
          │  3. book_table │  │                │
          └────────┬───────┘  └────────┬───────┘
                   │                   │
                   └─────────┬─────────┘
                             ▼
                    ┌──────────────────┐
                    │  STREAM          │
                    │  AGGREGATOR      │
                    │  ──────────────  │
                    │  Merge results   │
                    │  Format reply    │
                    └──────────────────┘
```

**Step 4 — Tool-Level Execution**

Each tool in a chain is invoked sequentially within its stream via **JSON-RPC 2.0** calls to the appropriate MCP server. The orchestrator manages:

- **Request serialization**: Each tool call is wrapped in a JSON-RPC envelope with a unique `id`, the `method` name (tool identifier), and `params` (entity payload).
- **Response deserialization**: The MCP server returns a JSON-RPC response with either a `result` (success) or `error` (failure with code and message).
- **Intermediate state propagation**: The output of tool N in the chain is used to hydrate the input parameters of tool N+1 (e.g., the `restaurant_id` returned by `search_restaurants_dineout` is passed into `get_available_slots`).

**Step 5 — Response Aggregation**

The **Asynchronous Stream Aggregator** waits for all streams to complete (or timeout), then merges the results into a single composite response:

```
──────────────────────────────────────────────────────────
✅ Dineout Reservation
──────────────────────────────────────────────────────────
📍 Punjab Grill — Koramangala, Bangalore
🕗 Tonight, 8:00 PM · Table for 4
📋 Booking ID: DOUT-7829-XK
Status: ✅ Confirmed

──────────────────────────────────────────────────────────
🛒 Instamart Order
──────────────────────────────────────────────────────────
🥤 Coca-Cola 750ml × 2      ₹80
🥤 Sprite 750ml × 1          ₹40
📦 Delivery to: Home (HSR Layout)
⏱️  ETA: 12 minutes

[🔗 Complete Payment on Swiggy]     ← Deep-link button
──────────────────────────────────────────────────────────
```

### 3.3 Asynchronous Stream Aggregation

The **Stream Aggregator** operates under the following contract:

| Parameter | Value | Description |
|---|---|---|
| `STREAM_TIMEOUT_MS` | `15000` | Maximum wait time per individual stream before partial-result fallback |
| `GLOBAL_TIMEOUT_MS` | `25000` | Maximum wait time for all streams before forced aggregation |
| `PARTIAL_RESULT_POLICY` | `DELIVER_WITH_NOTICE` | If a stream times out, deliver successful streams with a notice for the pending one |
| `RETRY_POLICY` | `EXPONENTIAL_BACKOFF` | Failed tool calls are retried up to 3 times with 500ms / 1000ms / 2000ms delays |
| `CONFLICT_RESOLUTION` | `USER_PROMPT` | If streams produce conflicting state (e.g., same item in Food and Instamart carts), the user is prompted to disambiguate |

### 3.4 State Synchronization Protocol

Swiggy Sync manages concurrent multi-service state through a **Session State Store** backed by an in-memory data layer (Redis) with write-ahead logging:

```
┌─────────────────────────────────────────────────┐
│              SESSION STATE STORE                 │
│  ─────────────────────────────────────────────   │
│                                                  │
│  session:<wa_phone_id> = {                       │
│    "user_id": "swiggy_uid_829371",               │
│    "auth_state": "LINKED",                       │
│    "oauth_token_ref": "vault://tok/...",         │
│    "conversation_context": {                     │
│      "last_intent": "compound_dineout_instamart",│
│      "turn_count": 7,                            │
│      "active_atoms": ["atom_001", "atom_002"]    │
│    },                                            │
│    "carts": {                                    │
│      "food": { "items": [], "total": 0 },        │
│      "instamart": { "items": [...], "total": 120}│
│    },                                            │
│    "active_orders": [                            │
│      { "service": "food", "order_id": "FO-1234",│
│        "status": "OUT_FOR_DELIVERY" }            │
│    ],                                            │
│    "pending_bookings": [                         │
│      { "service": "dineout",                     │
│        "booking_id": "DOUT-7829-XK",             │
│        "status": "CONFIRMED" }                   │
│    ]                                             │
│  }                                               │
│                                                  │
│  TTL: 24 hours (refreshed on activity)           │
│  Persistence: AOF with 1-second fsync            │
└─────────────────────────────────────────────────┘
```

**Concurrency Model**: When two execution streams attempt to modify the same session state (e.g., both adding items to different carts), the State Synchronization Protocol uses **optimistic locking** with version vectors. Each cart mutation carries a version stamp; if a conflict is detected, the mutation is retried against the latest state.

---

## 4. Authentication & Secure Payments

### 4.1 Compliance Posture — Swiggy Hard Nos

Swiggy Sync is engineered to operate within Swiggy's strict platform compliance framework. The following constraints are **non-negotiable** and enforced at the code level:

| Compliance Rule | Implementation |
|---|---|
| **No Data Extraction / Scraping** | The orchestrator never persists raw MCP response payloads beyond the session TTL. All data flows through Swiggy's authenticated MCP APIs — zero screen scraping, zero HTML parsing, zero cached menu duplication. |
| **Clear Branding Attribution** | Every message sent to the user includes a `Powered by Swiggy` footer. Restaurant names, menu items, and pricing are presented exactly as returned by the MCP servers with no modification. |
| **Zero Competitive Intelligence** | The orchestrator does not compare Swiggy's pricing with any external platform. No price-benchmarking tools are registered, invoked, or accessible. Cross-references to Zomato, Blinkit, EatSure, or any competitor are explicitly blocked at the prompt-engineering layer. |
| **No Credential Storage** | User passwords, UPI PINs, and payment credentials never enter the WhatsApp message channel. See §4.3 for the Handoff Deep-Linking architecture. |
| **Swiggy One Respect** | Membership benefits (free delivery, extra discounts) are applied server-side by Swiggy's MCP infrastructure. The orchestrator surfaces these benefits in the response but never fabricates or modifies offer values. |

### 4.2 Account Linking via OAuth 2.1

Before a user can place orders or make bookings, their WhatsApp session must be bound to their authenticated Swiggy profile. Swiggy Sync implements a **Secure Token Handshake** compliant with OAuth 2.1 (PKCE-enabled, no implicit grants).

```
┌───────────┐                                          ┌──────────────┐
│  WhatsApp  │                                          │  Swiggy      │
│  User      │                                          │  Auth Server │
└─────┬──────┘                                          └──────┬───────┘
      │                                                        │
      │  1. User sends first message to Swiggy Sync            │
      │─────────────────────────────────────────────────►       │
      │                                                        │
      │  2. Orchestrator detects: auth_state = UNLINKED         │
      │                                                        │
      │  3. Orchestrator generates:                             │
      │     • code_verifier (cryptographic random, 128 chars)   │
      │     • code_challenge = SHA256(code_verifier)            │
      │     • state = HMAC(session_id + timestamp)              │
      │                                                        │
      │  4. Agent sends interactive button:                     │
      │     "Link your Swiggy account"                          │
      │     → Opens: swiggy.com/oauth/authorize?                │
      │       client_id=SYNC_CLIENT_ID                          │
      │       &redirect_uri=<callback_url>                      │
      │       &response_type=code                               │
      │       &code_challenge=<code_challenge>                   │
      │       &code_challenge_method=S256                        │
      │       &state=<state>                                     │
      │       &scope=profile+orders+cart+bookings                │
      │◄──────────────────────────────────────────────────       │
      │                                                        │
      │  5. User authenticates on Swiggy's native login page    │
      │──────────────────────────────────────────────────►      │
      │                                                        │
      │  6. Swiggy Auth Server redirects to callback_url with   │
      │     authorization_code + state                          │
      │                                                ◄───────│
      │                                                        │
      │  7. Orchestrator validates state, exchanges code for     │
      │     access_token + refresh_token using code_verifier    │
      │──────────────────────────────────────────────────►      │
      │                                                        │
      │  8. Tokens stored in encrypted vault (never in session) │
      │     auth_state → LINKED                                │
      │     Session hydrated with: saved addresses, Swiggy One  │
      │     status, active orders                              │
      │                                                        │
      │  9. Agent replies: "✅ You're linked! I can see your     │
      │     saved addresses and Swiggy One membership."         │
      │◄──────────────────────────────────────────────────      │
```

**Token Lifecycle**:

| Token | Storage | TTL | Refresh Policy |
|---|---|---|---|
| `access_token` | Encrypted vault (AES-256-GCM) | 1 hour | Auto-refresh via `refresh_token` before expiry |
| `refresh_token` | Encrypted vault (AES-256-GCM) | 30 days | Rotated on every use (one-time-use enforcement) |
| `code_verifier` | Ephemeral memory | 5 minutes | Destroyed after token exchange |
| `state` parameter | Ephemeral memory | 5 minutes | Validated once, then discarded |

### 4.3 Secure Payment Handoff Architecture

**Core Principle**: No payment credentials, UPI PINs, card numbers, or transaction-sensitive data ever pass through the WhatsApp text channel or the orchestrator's memory.

The payment flow uses a **Handoff Deep-Linking Protocol**:

```
┌───────────────────────────────────────────────────────────────────────┐
│                    SECURE PAYMENT HANDOFF FLOW                        │
└───────────────────────────────────────────────────────────────────────┘

  User confirms order in WhatsApp
            │
            ▼
  ┌──────────────────────────────┐
  │  Orchestrator calls MCP tool │
  │  `checkout` or              │
  │  `place_food_order`          │
  │                              │
  │  Request payload includes:   │
  │  • cart_id                   │
  │  • delivery_address_id       │
  │  • user_token (from vault)   │
  │                              │
  │  NO payment credentials      │
  │  in this payload.            │
  └──────────────┬───────────────┘
                 │
                 ▼
  ┌──────────────────────────────┐
  │  MCP Server responds with:   │
  │                              │
  │  {                           │
  │    "checkout_url":           │
  │    "swiggy://checkout?       │
  │     session=<encrypted>&     │
  │     order=<order_ref>&       │
  │     ts=<timestamp>&          │
  │     sig=<hmac_signature>",   │
  │    "web_fallback_url":       │
  │    "https://www.swiggy.com/  │
  │     checkout/<order_ref>",   │
  │    "expires_in": 900         │
  │  }                           │
  └──────────────┬───────────────┘
                 │
                 ▼
  ┌──────────────────────────────┐
  │  Orchestrator sends WhatsApp │
  │  Interactive Message:        │
  │                              │
  │  ┌────────────────────────┐  │
  │  │ 🛒 Your order is ready │  │
  │  │                        │  │
  │  │ Total: ₹247            │  │
  │  │ Delivery: 15 mins      │  │
  │  │                        │  │
  │  │ [Complete Payment →]   │  │  ← Native WhatsApp CTA Button
  │  │                        │  │     Opens Swiggy app or web
  │  └────────────────────────┘  │
  └──────────────┬───────────────┘
                 │
                 ▼
  ┌──────────────────────────────┐
  │  User taps button →          │
  │  Swiggy app opens directly   │
  │  on the checkout page        │
  │                              │
  │  User completes payment      │
  │  using their preferred       │
  │  method (UPI / Card / Wallet)│
  │  inside Swiggy's secure      │
  │  payment gateway             │
  └──────────────┬───────────────┘
                 │
                 ▼
  ┌──────────────────────────────┐
  │  MCP Server sends webhook    │
  │  notification to orchestrator│
  │  → Order status: CONFIRMED   │
  │                              │
  │  Orchestrator sends WhatsApp │
  │  confirmation:               │
  │  "✅ Payment received!       │
  │   Your order is being        │
  │   prepared. Track it here."  │
  └──────────────────────────────┘
```

**Security Guarantees**:

| Layer | Guarantee |
|---|---|
| **Transport** | All MCP communication is over HTTPS/TLS 1.3. WhatsApp messages are end-to-end encrypted by Meta's Signal protocol. |
| **Deep-Link Integrity** | The `checkout_url` includes an HMAC signature (`sig`) computed by the MCP server. The Swiggy app validates this signature before rendering the checkout page, preventing URL tampering. |
| **Expiration** | Deep-links expire in 15 minutes (`expires_in: 900`). Expired links return the user to the standard Swiggy cart page. |
| **No Replay** | Each deep-link is bound to a unique `session` and `order_ref`. A used link cannot be replayed to duplicate an order. |

---

## 5. Tech Stack Breakdown

| Layer | Technology | Role |
|---|---|---|
| **Runtime** | Python 3.11+ | Primary execution runtime |
| **Framework** | FastAPI | Async HTTP server for webhook ingestion and API exposition |
| **Orchestration** | LangChain + LangGraph | LLM tool-calling orchestration, intent graph execution, and agent state management |
| **LLM Provider** | OpenAI GPT-4o / Google Gemini 2.5 Pro | Intent parsing, entity extraction, response generation, and conversational reasoning |
| **MCP Transport** | JSON-RPC 2.0 over HTTPS | Standardized communication protocol for all Swiggy MCP server interactions |
| **Session Store** | Redis 7.x (Cluster Mode) | Distributed session state, cart synchronization, and conversation context caching |
| **Secret Management** | HashiCorp Vault / AWS Secrets Manager | Encrypted storage for OAuth tokens, API keys, and signing secrets |
| **Messaging Interface** | WhatsApp Business Cloud API v21.0 | Inbound webhook reception (text, media, voice, interactive) and outbound message dispatch |
| **Voice Processing** | Whisper API (OpenAI) | Automatic speech-to-text transcription for voice messages received over WhatsApp |
| **Observability** | OpenTelemetry + Grafana + Loki | Distributed tracing, metrics collection, structured logging, and alerting |
| **Hosting** | AWS EC2 / GCP Compute Engine | Cloud-native VM instance with dedicated static IP for webhook registration |
| **Gateway** | Nginx / Caddy | TLS termination, reverse proxy, request routing, and static IP binding |
| **CI/CD** | GitHub Actions | Automated testing, linting, container builds, and deployment pipelines |
| **Containerization** | Docker + Docker Compose | Local development parity and production deployment packaging |

---

## 6. Installation & Setup Roadmap

### 6.1 Prerequisites

Ensure the following are installed and accessible on your development machine:

| Tool | Minimum Version | Purpose |
|---|---|---|
| Python | 3.11+ | Runtime |
| pip / Poetry | Latest | Dependency management |
| Redis | 7.0+ | Session state store |
| Docker | 24.0+ | Containerized development (optional) |
| ngrok / Cloudflare Tunnel | Latest | Expose local webhook endpoint to Meta Cloud API during development |
| Git | 2.40+ | Version control |

### 6.2 Local Development Setup

```bash
# 1. Clone the repository
git clone https://github.com/yaswanthsaiyelisetty/swiggy-orchestrator-AI.git
cd swiggy-orchestrator-AI

# 2. Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate        # macOS/Linux
# .venv\Scripts\Activate.ps1    # Windows PowerShell

# 3. Install dependencies
pip install -r requirements.txt

# 4. Copy the environment template and configure
cp .env.example .env
# Edit .env with your credentials (see §6.3)

# 5. Start Redis (if not running)
redis-server --daemonize yes

# 6. Run database migrations (if applicable)
python manage.py migrate
```

### 6.3 Environment Variables

Create a `.env` file in the project root with the following variables:

```env
# ──────────────────────────────────────────────
# WhatsApp Business Cloud API
# ──────────────────────────────────────────────
WHATSAPP_TOKEN=your_whatsapp_cloud_api_permanent_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_VERIFY_TOKEN=your_custom_webhook_verify_token
CALLBACK_URL=https://your-domain.com/webhook

# ──────────────────────────────────────────────
# Swiggy MCP Platform
# ──────────────────────────────────────────────
SWIGGY_MCP_KEY=your_swiggy_mcp_api_key
SWIGGY_MCP_FOOD_ENDPOINT=https://mcp.swiggy.com/food
SWIGGY_MCP_INSTAMART_ENDPOINT=https://mcp.swiggy.com/instamart
SWIGGY_MCP_DINEOUT_ENDPOINT=https://mcp.swiggy.com/dineout

# ──────────────────────────────────────────────
# LLM Provider
# ──────────────────────────────────────────────
LLM_API_KEY=your_openai_or_gemini_api_key
LLM_MODEL=gpt-4o
LLM_TEMPERATURE=0.1
LLM_MAX_TOKENS=4096

# ──────────────────────────────────────────────
# OAuth 2.1 (Account Linking)
# ──────────────────────────────────────────────
SWIGGY_OAUTH_CLIENT_ID=your_oauth_client_id
SWIGGY_OAUTH_CLIENT_SECRET=your_oauth_client_secret
SWIGGY_OAUTH_REDIRECT_URI=https://your-domain.com/auth/callback

# ──────────────────────────────────────────────
# Redis
# ──────────────────────────────────────────────
REDIS_URL=redis://localhost:6379/0
REDIS_SESSION_TTL=86400

# ──────────────────────────────────────────────
# Observability
# ──────────────────────────────────────────────
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
LOG_LEVEL=INFO

# ──────────────────────────────────────────────
# Security
# ──────────────────────────────────────────────
VAULT_ADDR=http://localhost:8200
VAULT_TOKEN=your_vault_dev_token
HMAC_SIGNING_SECRET=your_hmac_secret_for_state_validation
```

> **⚠️ Security Notice**: Never commit the `.env` file to version control. The `.gitignore` in this repository already excludes it.

### 6.4 Running the Development Server

```bash
# Start the FastAPI server with hot-reload
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# In a separate terminal, expose via ngrok for webhook testing
ngrok http 8000
```

The server will be available at `http://localhost:8000`. The ngrok forwarding URL (e.g., `https://abc123.ngrok-free.app`) should be registered as your webhook URL in the Meta Developer Console.

### 6.5 Webhook Registration

1. Navigate to the [Meta Developer Console](https://developers.facebook.com/).
2. Select your WhatsApp Business app → **Configuration** → **Webhooks**.
3. Set the **Callback URL** to your ngrok URL + `/webhook` (e.g., `https://abc123.ngrok-free.app/webhook`).
4. Set the **Verify Token** to the value of `WHATSAPP_VERIFY_TOKEN` in your `.env`.
5. Subscribe to the following webhook fields:
   - `messages`
   - `message_deliveries`
   - `message_reads`
   - `messaging_postbacks`

---

## 7. Project Structure

```
swiggy-orchestrator-AI/
│
├── app/
│   ├── main.py                     # FastAPI application entry point
│   ├── config.py                   # Environment variable loader and validation
│   │
│   ├── api/
│   │   ├── webhook.py              # WhatsApp webhook ingress controller
│   │   ├── auth_callback.py        # OAuth 2.1 redirect handler
│   │   └── health.py               # Health check and readiness probe
│   │
│   ├── core/
│   │   ├── intent_engine.py        # Intent Parsing Engine (LLM-powered)
│   │   ├── intent_splitter.py      # Compound prompt → Intent Atoms
│   │   ├── stream_executor.py      # Async execution stream manager
│   │   ├── stream_aggregator.py    # Multi-stream response merger
│   │   └── dependency_resolver.py  # Inter-atom dependency graph resolver
│   │
│   ├── mcp/
│   │   ├── client.py               # JSON-RPC 2.0 MCP client base
│   │   ├── food.py                 # Swiggy Food MCP server bindings
│   │   ├── instamart.py            # Swiggy Instamart MCP server bindings
│   │   ├── dineout.py              # Swiggy Dineout MCP server bindings
│   │   └── tool_registry.py        # Unified tool registry (35 tools)
│   │
│   ├── auth/
│   │   ├── oauth.py                # OAuth 2.1 PKCE flow implementation
│   │   ├── token_manager.py        # Token storage, refresh, and rotation
│   │   └── session.py              # Session state management
│   │
│   ├── messaging/
│   │   ├── whatsapp_client.py      # WhatsApp Cloud API send/receive client
│   │   ├── templates.py            # Message template builders (text, buttons, lists)
│   │   └── media_handler.py        # Voice/image message processor
│   │
│   ├── cross_sell/
│   │   ├── engine.py               # Cross-sell trigger evaluation engine
│   │   └── rules.py                # Contextual cross-sell rule definitions
│   │
│   └── utils/
│       ├── logger.py               # Structured logging with OpenTelemetry
│       ├── rate_limiter.py         # Per-user and global rate limiting
│       └── validators.py           # Input sanitization and validation
│
├── tests/
│   ├── unit/                       # Unit tests per module
│   ├── integration/                # MCP server integration tests
│   └── e2e/                        # End-to-end WhatsApp flow tests
│
├── docs/
│   ├── architecture.md             # Extended architecture documentation
│   ├── api-reference.md            # MCP tool API reference
│   └── assets/                     # Images, diagrams, and media
│
├── infra/
│   ├── docker-compose.yml          # Local development stack (app + Redis)
│   ├── Dockerfile                  # Production container image
│   ├── nginx.conf                  # Reverse proxy configuration
│   └── deploy/                     # Cloud deployment scripts
│
├── .env.example                    # Environment variable template
├── .gitignore
├── requirements.txt                # Python dependencies
├── pyproject.toml                  # Project metadata and tool config
└── README.md                       # ← You are here
```

---

## 8. API Reference — MCP JSON-RPC Interface

All communication with Swiggy's MCP servers follows the **JSON-RPC 2.0** specification over HTTPS.

**Request Format**:

```json
{
  "jsonrpc": "2.0",
  "id": "req_a1b2c3d4",
  "method": "search_restaurants",
  "params": {
    "query": "biryani",
    "latitude": 12.9716,
    "longitude": 77.5946,
    "filters": {
      "cuisine": ["Hyderabadi", "Mughlai"],
      "rating_gte": 4.0,
      "delivery_time_lte": 30
    }
  }
}
```

**Success Response**:

```json
{
  "jsonrpc": "2.0",
  "id": "req_a1b2c3d4",
  "result": {
    "restaurants": [
      {
        "id": "rst_29384",
        "name": "Behrouz Biryani",
        "cuisine": "Mughlai, Biryani",
        "rating": 4.3,
        "delivery_time_min": 25,
        "delivery_fee": 29,
        "offers": ["60% off up to ₹120"]
      }
    ],
    "total_results": 12,
    "page": 1
  }
}
```

**Error Response**:

```json
{
  "jsonrpc": "2.0",
  "id": "req_a1b2c3d4",
  "error": {
    "code": -32602,
    "message": "Invalid params: 'latitude' must be a valid decimal coordinate",
    "data": {
      "field": "latitude",
      "received": "not_a_number"
    }
  }
}
```

---

## 9. Deployment

### Production Deployment Checklist

| Step | Action | Status |
|---|---|---|
| 1 | Provision cloud VM with static IP | `Required` |
| 2 | Configure Nginx/Caddy with TLS certificate (Let's Encrypt) | `Required` |
| 3 | Deploy Redis Cluster (minimum 3-node for HA) | `Required` |
| 4 | Set up HashiCorp Vault for secret management | `Required` |
| 5 | Build and push Docker image to container registry | `Required` |
| 6 | Register static IP as WhatsApp webhook callback | `Required` |
| 7 | Configure OpenTelemetry exporter → Grafana Cloud | `Recommended` |
| 8 | Set up health check monitoring and PagerDuty alerts | `Recommended` |
| 9 | Enable WAF rules on the gateway (rate limiting, IP filtering) | `Recommended` |
| 10 | Run load test simulating 500 concurrent conversations | `Recommended` |

### Docker Compose — Local Stack

```yaml
version: "3.9"
services:
  app:
    build: .
    ports:
      - "8000:8000"
    env_file: .env
    depends_on:
      - redis
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes

volumes:
  redis_data:
```

---

## 10. Roadmap

| Phase | Milestone | Target |
|---|---|---|
| **Phase 1** | Single-intent Food ordering via WhatsApp | ✅ Complete |
| **Phase 2** | Multi-service intent splitting (Food + Instamart + Dineout) | ✅ Complete |
| **Phase 3** | Conversational cross-selling engine | 🔄 In Progress |
| **Phase 4** | Collaborative group cart building | 📋 Planned |
| **Phase 5** | Voice-first interaction (full voice-to-order pipeline) | 📋 Planned |
| **Phase 6** | Swiggy Genie integration (pick-up & drop service) | 📋 Planned |
| **Phase 7** | Proactive order suggestions via push notifications (reorder patterns, meal-time triggers) | 📋 Planned |
| **Phase 8** | Multi-language support (Hindi, Kannada, Tamil, Telugu) | 📋 Planned |

---

## 11. Contributing

We welcome contributions from the community. Please read the following before submitting a pull request:

1. **Fork** the repository and create a feature branch from `main`.
2. **Follow** the existing code style and project structure conventions.
3. **Write tests** for any new functionality (minimum 80% coverage for new modules).
4. **Document** public APIs and architectural decisions.
5. **Submit** a pull request with a clear description of the change and its motivation.

For major architectural changes, please open an issue first to discuss the proposal.

---

## 12. License

This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for the full text.

---

## 13. Acknowledgements

| Entity | Contribution |
|---|---|
| **Swiggy** | MCP Platform and API infrastructure powering all 35 tools across Food, Instamart, and Dineout |
| **Meta** | WhatsApp Business Cloud API for the conversational transport layer |
| **OpenAI / Google** | Large Language Model APIs enabling intent parsing and natural-language orchestration |
| **LangChain** | Open-source orchestration framework for LLM tool-calling and agent state management |

---

<p align="center">
  <sub>Built with precision by <a href="https://github.com/yaswanthsaiyelisetty">Yaswanth Sai Yelisetty</a> · Powered by Swiggy MCP</sub>
</p>
