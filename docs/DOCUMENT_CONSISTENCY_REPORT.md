# Document Consistency Report (Phase 0)

## Scope Reviewed

Compared these documents:

- [README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md)
- [IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md)
- [SYSTEM_DESIGN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/SYSTEM_DESIGN.md)
- [0001-implementation-language.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/adr/0001-implementation-language.md)

Also validated Swiggy-sensitive claims against official docs (`llms.txt`, `llms-full.txt`, and relevant `.md` pages for auth, Food, Instamart, Dineout, combined flows, retries, and errors).

---

## Consistency Matrix

| Dimension | README | Implementation Plan | System Design | ADR 0001 | Status |
|---|---|---|---|---|---|
| Project name | Swiggy AI Concierge for WhatsApp (Swiggy Sync) | Swiggy AI Concierge for WhatsApp | Swiggy AI Concierge for WhatsApp | Swiggy AI Concierge context | Consistent |
| Product scope | Food + Instamart + Dineout conversational commerce | Food + Instamart + Dineout with phased implementation | Food + Instamart + Dineout with phased implementation | runtime choice only | Consistent |
| MVP definition | Platform MVP + Food Module MVP; no runtime implemented | Platform foundation first, Food module first vertical | Platform MVP + Food Module MVP | supports MVP | Consistent |
| Implementation language | Node.js + TypeScript strict | Node.js + TypeScript plan | implementation-neutral + TS mapping | Node.js + TypeScript accepted | Consistent |
| Framework | Express + Gemini + MCP + Zod + Firestore references | same target stack | logical neutral + TS mapping section | same | Consistent |
| Layer names | Transport/Application/Domain/Infrastructure intent | same via dependency map | explicit four-layer architecture | N/A | Consistent |
| Conversation states | shared + domain-specific state model | shared + domain-specific state model | expanded domain-specific state catalogue | N/A | Consistent |
| Authentication flow | OAuth2.1 PKCE + DCR + 401 reauth | same | same with boundaries | same | Consistent |
| MCP responsibilities | authoritative commerce | same | same | N/A | Consistent |
| Gemini responsibilities | proposal/summarization only | same | explicit authority boundary | N/A | Consistent |
| Storage strategy | repository abstraction | entity inventory | MVP persistence model | Firestore via interfaces | Consistent |
| Phases | Phase 0-10 roadmap | Phase 0-10 plan | Phase 0-10 model | N/A | Consistent |
| Planned core vs future enhancements | Instamart/Dineout are planned core modules | Instamart/Dineout are planned core phases | explicit status table | N/A | Consistent |
| Access assumptions | developer-track baseline | developer-track baseline | open-question table + boundary | N/A | Consistent |

---

## Inconsistencies Found and Resolved

| Location | Conflicting statements | Correct authoritative statement | Required correction | File changed |
|---|---|---|---|---|
| README title vs project prompt | README previously centered on â€œSwiggy Syncâ€ only | Working project name in phase prompts is â€œSwiggy AI Concierge for WhatsAppâ€; Swiggy Sync can remain alias | Updated title to include both | Yes ([README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md)) |
| Runtime stack | README/plan previously referenced Python-first stack | Phase 0 requires final language ADR; ADR 0001 accepts Node.js + TypeScript | Updated stack sections and language assumptions | Yes ([README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md), [IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md)) |
| Product scope vs implementation sequence | Prior QA wording incorrectly narrowed product scope to the first implementation vertical | Product scope is Food + Instamart + Dineout; Food is the first implementation vertical | Separated Platform MVP, Food Module MVP, planned core modules, and future enhancements | Yes ([README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md), [IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md), [SYSTEM_DESIGN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/SYSTEM_DESIGN.md)) |
| Domain state model | Earlier state table was Food-shaped and generic | Shared states plus Food, Instamart, and Dineout states are required | Added domain-specific states and independent confirmation/cart rules | Yes ([README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md), [IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md), [SYSTEM_DESIGN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/SYSTEM_DESIGN.md)) |
| Phase naming | Plan mixed milestone numbering with phase terminology | Use Phase 0 through Phase 10 consistently | Replaced milestone ladder with phase plan and acceptance criteria | Yes ([README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md), [IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md), [SYSTEM_DESIGN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/SYSTEM_DESIGN.md)) |
| Folder structure style | README/plan previously used `app/*` Python-style structure | ADR/System Design adopts TypeScript modular layout under `src/*` | Updated planned directory structures and interaction rules | Yes ([README.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/README.md), [IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md)) |
| Dependency direction detail | plan had component-specific map from earlier structure | phase 0 architecture mandates layered dependency rules | Updated plan dependency map to layered format | Yes ([IMPLEMENTATION_PLAN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/IMPLEMENTATION_PLAN.md)) |

---

## Verified Swiggy Contract Notes Used in Corrections

1. OAuth 2.1 + PKCE and DCR (`POST /auth/register`) are documented.
2. Access token lifetime is 5 days; refresh-token issuance not wired in v1.0.
3. Food, Instamart, and Dineout tools and endpoints are documented and authoritative.
4. Non-idempotent handling for `place_food_order`, `checkout`, and `book_table` is explicitly documented.
5. Official recipes document Food, Instamart, Dineout, and combined-domain flows.
6. Error handling is currently message-led with planned symbolic registry.

No undocumented Swiggy tool or parameter was introduced in any correction.

---

## Remaining Unresolved Items (Moved to Open Questions, Not Silent Assumptions)

1. Transaction permissions for demo account in staging.
2. Exact WhatsApp test-user and policy constraints for target number/account.
3. Production approval timing and redirect URI allowlist confirmation.
4. Final token-storage operational posture (Firestore + secret manager pattern details).

These remain tracked in [SYSTEM_DESIGN.md](C:/Users/yaswa/OneDrive/Desktop/projects/swiggy/docs/SYSTEM_DESIGN.md) open questions.
