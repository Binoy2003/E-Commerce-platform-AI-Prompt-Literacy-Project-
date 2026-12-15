# 16 — Risks & Open Decisions

## 1. Decisions that need your input

| # | Decision | Recommended default (used in the plan) | Alternatives |
|---|---|---|---|
| D1 | **Submission deadline** | ~6 weeks assumed | Tell us the date; the roadmap will be re-planned |
| D2 | **Target Market & Niche** | **LOCKED (P-010): Bangladesh market** — multi-vendor marketplace for Bangladeshi makers & brands (`docs/21-bangladesh-market-spec.md`) | Confirmed by user |
| D3 | **Project name** | *Haat* (হাট) | Anything you like; the name only touches branding |
| D4 | **Headline feature** | Haat Concierge (agentic AI + visual search) + agent-ready storefront | Only Concierge (simpler); AR try-on; live shopping; group buying |
| D5 | **Solo or team?** | Solo | Team: split by module (commerce / seller+messaging / AI) |
| D6 | **Payments & Currency** | **LOCKED (P-010): BDT (`৳`) primary** + **COD (Must)** + **SSLCommerz sandbox (bKash/Nagad/BD cards, Must)** + Stripe test fallback | Confirmed for Bangladesh market (`docs/21-bangladesh-market-spec.md`) |
| D7 | **AI provider** | Gemini (free tier, multimodal) through the AI SDK | OpenAI, Anthropic (swap by config) |
| D8 | **Backend & Auth** | **LOCKED (`DEC-001` / `ADR-008`):** Custom modular monolith on unified PostgreSQL 16 (`pgvector`, `pg_trgm`, `citext`) + **Auth.js v5** + portable RLS (`db.asUser()` + `haat_anon` read pool) + cursor-poll realtime | Identical in Docker & Supabase Free Postgres |
| D9 | **Accounts** | Supabase, Vercel, Stripe, SSLCommerz sandbox, Google AI Studio, Resend, Sentry, PostHog (all free tiers) | Need you to create or confirm these in Phase 1 |
| D10 | **GitHub remote & push auth** | `origin` set to `https://github.com/SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-.git`; commits authored as `ShahriarHasan <shahriarhasantasin85@gmail.com>` | **Needs `SHTasin` GitHub auth** (`gh auth login` + `gh auth switch --user SHTasin`, or add `hacksawn` as collaborator) — local `gh` is currently logged in only as `hacksawn` (HTTP 403 on push) |
| D11 | **Auto-push cadence** | Auto-push every **3 commits** (`HAAT_AUTOPUSH_EVERY=3`) or immediately on `[push]` / `handoff` commits | Change to every 1, 2, or 5 commits in `.githooks/post-commit` |

## 2. Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Scope too large for the timeline | High | High | Required FRs first (Phases 1–3); scope-cut ladder in [14](./14-roadmap.md) |
| Laptop RAM (~7 GB) struggles with local Docker, builds and Lighthouse together | Medium | Medium | Cloud Supabase for dev; close other apps during perf runs; run heavy benchmarks in GitHub Actions |
| No NVIDIA GPU for original autoresearch | Certain | Low | Adapted CPU tracks (ADR-007); optional Kaggle/Colab appendix |
| AI free-tier quota or rate limits during evals | Medium | Medium | Cache tool results in evals; budget file; smaller judge model; run off-peak |
| LLM hallucinated prices or stock | Medium | High | Prices rendered only from DB-backed cards; eval penalty; groundedness checks |
| Prompt injection via product text | Medium | High | Delimiters, no payment tools, red-team eval scenarios |
| SSLCommerz sandbox onboarding delays | Medium | Low | Local offline Docker webhook simulator (`/api/sandbox/sslcommerz`) + COD + Stripe test cover dev/demo until sandbox credentials are issued; SSLCommerz Sandbox remains **Must** for Bangladesh launch (`D6`, `docs/plan/21-bangladesh-market-spec.md`) |
| Autoresearch overfits the eval set | Medium | Medium | Held-out split, anti-special-casing rule, human PR review |
| Benchmark numbers vary between runs | High | Low | Median of 5, fixed settings, record environment, report ranges |
| Protocol specs (UCP/ACP) change | Medium | Low | Label the API "inspired by"; verify spec in Phase 4 |
| Market statistics from vendor blogs are inaccurate | Medium | Medium | ⚠️-marked; verify against primary sources before the final report |
| Forgetting to log prompts | Medium | High (grading) | AGENTS.md rule, `log-ai-session` skill, end-of-session export checklist |
| Multi-agent merge conflicts or lower-model subtle bugs | Medium | High | Strict 1-branch-per-task isolation, Higher-Model Verifier gate, clean-session Tester & Bug Finder before merging to `main` |
| Mid-task session/context cutoff losing progress | Medium | High | `.agents/hooks.json` `PreInvocation` limit warning + `Stop` auto-checkpoint commit + mandatory `HANDOFF.md` |
| Agent sycophancy ("yes guys") in group decisions | Medium | Medium | Adversarial Council protocol with blind Round 1, mandatory ≥ 2 objections per review, and recorded dissent (`docs/decisions/`) |
