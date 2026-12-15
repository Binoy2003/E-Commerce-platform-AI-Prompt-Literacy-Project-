# STATUS.md — Haat Project Dashboard

> Single glance view of phases, active parallel branches, sub-agent assignments, and merge-gate health. Granular checklist: [`TODO.md`](./TODO.md).

## Phase Progress

| Phase | Name | Status | Owner / Orchestrator | Exit Criteria |
|---|---|---|---|---|
| 0 | Planning, Architecture, Skills, Hooks & Prompts Setup | ✅ Complete (awaiting GitHub URL & plan sign-off) | Gemini 4 Neon | 17 docs, 7 skills, hooks, prompts log, local git ready |
| 1 | Foundation (Next.js, Tokens, i18n, Supabase, Drizzle, Auth, CI) | ⏳ Waiting for Phase 0 sign-off | Gemini Neon | Login live on prod URL; CI green; Lighthouse ≥ 90 |
| 2 | Core Commerce (Catalog, PDP, Cart, Checkout, Orders, Reviews) | ⬜ Not started | Gemini Neon | E2E journeys 1–2 pass |
| 3 | Messaging & Seller Dashboard + Admin | ⬜ Not started | Gemini Neon | All 7 required FRs complete |
| 4 | Headline Feature (Haat Concierge + Visual Search + Agent API) | ⬜ Not started | Gemini Neon | E2E journeys 4, 6, 8 pass; eval ≥ 75 % |
| 5 | Autoresearch (Tracks A/B/C) & Benchmarking | ⬜ Not started | Gemini Neon | NFR targets met; competitor benchmark complete |
| 6 | Polish, Demo Video, Slides & Submission | ⬜ Not started | Gemini Neon | All submission deliverables complete |

## Active Parallel Branches & Merge Gate

| Branch | Task / Req ID | Builder Model | Static (Lint/TS/Build) | Higher-Model Verifier | Clean-Session Tester | Clean-Session Bug Finder | Merged to `main`? |
|---|---|---|---|---|---|---|---|
| `main` | Phase 0 Planning | Gemini Neon + Claude Opus | N/A (docs/scripts) | ✅ Verified | ✅ Hook & script smoke-tested | N/A (no app code yet) | Base branch |

## Scheduled Independent Scouts

| Role | Model Policy | Last Run | Output |
|---|---|---|---|
| New Feature Finder (clean session) | Different AI model from primary builder | Scheduled end of Phase 1 | `docs/proposals/` |
| Adversarial Decision Council ("No Yes Guys") | 4 diverse seats (triggered only when human delegates ambiguity) | Not yet triggered | `docs/decisions/` |
