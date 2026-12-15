# STATUS.md — Haat Project Dashboard

> Single glance view of phases, active parallel branches, sub-agent assignments, and merge-gate health. Granular checklist: [`TODO.md`](./TODO.md).

## Phase Progress

| Phase | Name | Status | Owner / Orchestrator | Exit Criteria |
|---|---|---|---|---|
| 0 | Planning, Architecture, Skills, Hooks & Prompts Setup | ✅ Complete (`docs/plan/01`–`26`, Council `DEC-001`, 12 agents, 7 skills, 6 hooks) | Gemini 4 Neon | 26 plan docs, 139 `TC-*` tests, 5-tier routing, Docker/GHCR configs, prompt logs |
| 1 | Foundation (Next.js, Tokens, i18n, BD Geo, Postgres 16 RLS, Auth.js v5, Docker) | 🔄 In Progress | Gemini Neon | App builds, RLS tests pass, Auth + BD address live, `docker compose up` healthy |
| 1.5 | Pre-Frontend Visual Demo & Bespoke BD Editorial Media Gate (`P-012`) | 🔄 Next (Hard Visual Gate) | `04-ui-craftsman` + Gemini Neon | Interactive anti-AI-slop Demo with bespoke BD editorial media approved by human BEFORE Phase 2 |
| 2 | Core Commerce (BD Catalog, PDP, Cart, COD/SSLCommerz/Stripe, `/track`, Orders) | ⬜ Waiting on Phase 1.5 Visual Sign-Off | Gemini Neon | E2E journeys 1–2 pass, `FIN-01..10` pass |
| 3 | Messaging, Seller Portal & Consolidated Tabbed Admin Console | ⬜ Not started | Gemini Neon | All 7 required FRs complete |
| 4 | Headline, Mind-Bending Features (`XF-17..21`) & Commercial API (`XF-22..25`) | ⬜ Not started | Gemini Neon | E2E journeys 4, 6, 8 pass; eval ≥ 75 %; 23/23 `RT-*` pass |
| 5 | Autoresearch (Tracks A/B/C), Competitor Benchmarks & Cybersecurity (`SEC-01..11`) | ⬜ Not started | Gemini Neon | NFR targets met; competitor benchmark complete |
| 6 | Polish, Full QA Sign-Off (`TC-*`), Demo Video, GHCR Pull-Test & Submission | ⬜ Not started | Gemini Neon | All submission deliverables & fresh GHCR pull-run verified |

## Active Parallel Branches & Merge Gate

| Branch | Task / Req ID | Builder Model | Static (Lint/TS/Build) | Higher-Model Verifier | Clean-Session Tester | Clean-Session Bug Finder | Merged to `main`? |
|---|---|---|---|---|---|---|---|
| `main` | Phase 0 Planning | Gemini Neon + 4-Seat Council | N/A (docs/scripts) | ✅ Verified | ✅ Hook & script smoke-tested | ✅ 0 broken links / 0 `.md` in `app/` | Base branch |

## Scheduled Independent Scouts

| Role | Model Policy | Last Run | Output |
|---|---|---|---|
| New Feature Finder (clean session) | Different AI model from primary builder | Scheduled end of Phase 1 | `docs/proposals/` |
| Adversarial Decision Council ("No Yes Guys") | 4 diverse seats (triggered when human delegates ambiguity or major plan eval) | 2026-12-15 (`DEC-001` — 2 rounds, 4 seats) | [`docs/decisions/DEC-001-plan-eval-and-docker-portability.md`](../decisions/DEC-001-plan-eval-and-docker-portability.md) |
