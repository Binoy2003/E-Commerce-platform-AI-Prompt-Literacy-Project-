# BOOT.md — Zero-Reminder Cold-Start Guide for Any AI Agent

> **Opening this repo in a brand-new session or on a new AI model?** Read this 1-page cheat sheet + [`HANDOFF.md`](./HANDOFF.md) + [`TODO.md`](./TODO.md) and you know everything you need — the human should **never** have to repeat project rules or context.

---

## 1. What We Are Building

- **Project:** **Haat (হাট)** — a full-stack, multi-vendor e-commerce platform for Bangladeshi makers & independent brands (*Aarong meets Linear*, bilingual Bangla/English, light/dark mode).
- **Goal:** Win the Fall 2026 *AI Prompt Literacy* award for **most beautiful, most smashable, and best-documented AI-built project**.
- **Headline Feature:** **Haat Concierge** (multimodal AI shopping agent with visual photo search, comparison, human-approved cart diffs, human handoff) + **Agent-Ready Storefront** (`/.well-known/ucp`-style manifest, `/llms.txt`, JSON-LD, `/api/agent/v1`).
- **Stack:** Next.js App Router (TypeScript strict) · Tailwind + shadcn/ui + Motion · Supabase (Postgres, Auth, Realtime, Storage, `pgvector`, `pg_trgm`) · Drizzle ORM · Stripe (test) + SSLCommerz (sandbox) + COD · Gemini API via Vercel AI SDK · Vercel · Vitest + Playwright + axe + Lighthouse CI + k6.

---

## 2. Where Everything Lives

| Path | What it is |
|---|---|
| [`HANDOFF.md`](./HANDOFF.md) | **START HERE:** Exact stop point, completed work, blockers, and next commands |
| [`LESSONS_LEARNED.md`](./LESSONS_LEARNED.md) | **AI Mistake Log & Learning Memory** — real past errors (`L-001`–`L-009`+) and strict never-again rules (auto-injected on `SessionStart`; append every new failure!) |
| [`BRAND_ASSETS.md`](./BRAND_ASSETS.md) | **Canonical Brand Colors & Anti-AI-Slop Bible** — exact light/dark hex tokens, 60/25/10/5 balance, typography, human voice, Gemini/Flow media rules (mandatory for all agents) |
| [`REMAINING.md`](./REMAINING.md) | **Exact remaining backlog** — ONLY what is NOT done yet (with burn-down counts; prune completed items immediately) |
| [`TODO.md`](./TODO.md) | Master historical checklist across Phases 0–6, all `FR-*`/`NFR-*`/`XF-*` IDs, benchmarks, autoresearch |
| [`STATUS.md`](./STATUS.md) | Phase & parallel branch merge-gate tracker |
| [`AGENTS.md`](../../AGENTS.md) | Mandatory rules for every AI agent & model |
| [`agents/`](../agents/README.md) | **12 ready-to-use specialist agent blueprints** (Orchestrator, Builders, Verifier, Tester, Bug Finder, Feature Finder, Autoresearch, Benchmark, Adversarial Council) |
| [`docs/plan/01`–`26`](../../README.md) | Full architecture, BD spec (`21`), Gemini/Flow visual research (`22`), 4-seat Council Eval & Docker Guide (`23`), Zero-GPU Mind-Bending Features (`24`), Commercial API Platform (`25`), Production Performance & Visual Craft Charter (`26` + `app/lighthouserc.json`), plus Council verdict [`DEC-001`](../decisions/DEC-001-plan-eval-and-docker-portability.md) |
| [`security/`](../security/rls-matrix.md) & [`SECURITY.md`](./SECURITY.md) | RLS security matrix (`SEC-05`), 20 OWASP LLM red-team tests (`SEC-10`), financial/webhook security cases (`SEC-07`), and `scripts/security/check-headers.mjs` |
| Deployment & Docker (`$0` free tier + pull-and-run) | [`.env.example`](../../app/.env.example), [`Dockerfile`](../../app/Dockerfile), [`Dockerfile.allinone`](../../app/Dockerfile.allinone), [`docker-compose.yml`](../../docker-compose.yml), [`docker-compose.ghcr.yml`](../../docker-compose.ghcr.yml), [`vercel.json`](../../app/vercel.json), [`render.yaml`](../../app/render.yaml), `.github/workflows/{ci,security,keepalive-and-backup,docker-publish}.yml` |
| [`autoresearch/`](../autoresearch/README.md) | 3 Karpathy-style autonomous optimization tracks (`search-relevance`, `concierge-prompt`, `storefront-perf`) |
| [`prompts/`](../prompts/README.md) | Verbatim prompt log (`PROMPTS_LOG.md`), reusable templates (`templates.md`), exported session transcripts (`sessions/`) |
| [`.agents/skills/`](../../.agents/skills/) | 7 installed workspace skills (`log-ai-session`, `orchestrator-workflow`, `adversarial-council`, `session-handoff`, `autoresearch-loop`, `benchmark-runner`, `design-review`) |
| [`.agents/hooks.json`](../../.agents/hooks.json) & [`.githooks/`](../../.githooks/) | Automated session-start injection, prompt-log reminder, session-limit guard, safety guard, stop auto-checkpoint, secret pre-commit block, and Git auto-push hook |

---

## 3. Non-Negotiable Operating Rules (Never Forget)

0. **Skill-First Rule (`P-020`):** Before starting ANY new task, ALWAYS look for an existing matching skill first (workspace `.agents/skills/`, installed skills, **Superpowers**, or Marketplace via `search_marketplace`). If a proper skill exists, read its `SKILL.md` and use it!
1. **Log every prompt verbatim** in [`prompts/PROMPTS_LOG.md`](../prompts/PROMPTS_LOG.md) at turn start, record the outcome at turn end, and export sessions via `python3 app/scripts/export_ai_session.py --latest`.
2. **Gemini Neon orchestrates; 4-tier quota-smart routing (`P-019`):**
   - Easy/capability-fit tasks → **FIRST** free OpenCode DeepSeek (`opencode/deepseek-v4.1-flash-free` via `app/scripts/run-opencode-deepseek.sh`) → once free limit hits (`exit 42`), fail over to Antigravity lower models (`flash_lite`/`flash`) via [`02-builder-lite.md`](../agents/02-builder-lite.md).
   - **ALL higher-standard work & verification/review** → Antigravity higher models (`pro`/frontier) via [`06-verifier-senior.md`](../agents/06-verifier-senior.md).
3. **Clean-session independent checks (NEVER reuse builder's session):**
   - Tester ([`agents/07-tester-qa.md`](../agents/07-tester-qa.md)) — brand-new clean session.
   - Bug Finder ([`agents/08-bug-finder-security.md`](../agents/08-bug-finder-security.md)) — brand-new clean session.
   - New Feature Finder ([`agents/09-feature-finder.md`](../agents/09-feature-finder.md)) — **different AI model** + brand-new clean session.
4. **Parallel work = separate branches.** Merge to `main` ONLY when lint + typecheck + build + Higher-Model Verifier + Clean-Session Tester + Clean-Session Bug Finder (0 P0/P1) all pass.
5. **Zero guessing:** Ask the human first on ANY ambiguity. Only if the human delegates it, convene the 4-seat "No Yes Guys" Adversarial Council ([`agents/12-adversarial-council.md`](../agents/12-adversarial-council.md)).
6. **Commit + Handoff before stopping:** Update `HANDOFF.md`, `STATUS.md`, `TODO.md`, and `prompts/PROMPTS_LOG.md`, and commit on your branch (`[push]` triggers auto-push via `.githooks/post-commit`).

---

## 4. Startup Sequence (First 30 Seconds of Any Session)

```bash
git status && git log -n 5 --oneline
# 1. Read HANDOFF.md + TODO.md (already injected by SessionStart hook in Antigravity)
# 2. Log the user's new prompt verbatim in prompts/PROMPTS_LOG.md
# 3. Pick the next unblocked task from HANDOFF.md / TODO.md and spawn the matching agent from agents/
```
