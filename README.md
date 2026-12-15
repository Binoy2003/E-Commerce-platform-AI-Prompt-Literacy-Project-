# Haat — the marketplace that shops with you

> **Working name.** *Haat* (হাট) is the Bengali word for a traditional open-air village market.
> Haat is a full-stack, multi-vendor e-commerce platform for Bangladeshi makers and independent brands.
> Its headline feature is **Haat Concierge**, an AI shopping agent that builds a cart for you, plus an **agent-ready storefront** that outside AI agents (Gemini, ChatGPT and others) can browse and buy from.

**Course:** AI Prompt Literacy, Fall 2026
**Brief:** [E-Commerce_Platform_Project_Proposal-v2.md](./E-Commerce_Platform_Project_Proposal-v2.md) (original PDF alongside)
**Status:** 🟡 Phase 0 — Planning (this repo currently contains the plan only, no application code yet)

---

## Why this project should win

| Award criterion | How Haat answers it |
|---|---|
| **Beautiful** | A custom design system inspired by Bangladeshi textiles (nakshi kantha, jamdani), motion-rich UI, dark mode, Bangla/English. See [09-design-system.md](./docs/09-design-system.md) |
| **Smashable** (impressive, demo-ready) | An agentic AI concierge, visual (photo) search, real-time chat, live order tracking, and an agent-commerce API. See [04-headline-feature.md](./docs/04-headline-feature.md) |
| **Shows how it was built** | Every prompt and AI session is logged in [`prompts/`](./prompts/). Decisions are recorded as ADRs, and a Karpathy-style **autoresearch** loop leaves a traceable experiment log. See [12-autoresearch-plan.md](./docs/12-autoresearch-plan.md) |
| **Measured, not claimed** | Benchmarked against Daraz, Aarong, Etsy and a Shopify reference store on Core Web Vitals, accessibility, search relevance and load. See [11-benchmarking-plan.md](./docs/11-benchmarking-plan.md) |

---

## 📚 Planning documents (read in order)

| # | Document | What it covers |
|---|---|---|
| 01 | [Vision & Concept](./docs/01-vision-and-concept.md) | Problem, audience, positioning, personas, success metrics |
| 02 | [Market & Industry Research](./docs/02-market-research.md) | 2026 e-commerce trends, competitors, which features the industry needs, sources |
| 03 | [Requirements & Feature Backlog](./docs/03-requirements.md) | Required FR/NFR traceability, extra features, MoSCoW priorities |
| 04 | [Headline Feature: Concierge + Agent-Ready Store](./docs/04-headline-feature.md) | Deep spec of the differentiator |
| 05 | [System Architecture](./docs/05-architecture.md) | C4 diagrams, request flows, deployment, realtime, AI pipeline |
| 06 | [Data Model](./docs/06-data-model.md) | ERD, tables, indexes, row-level security |
| 07 | [API Design](./docs/07-api-design.md) | Internal API, server actions, agent-commerce endpoints, webhooks |
| 08 | [Sitemap & Information Architecture](./docs/08-sitemap-and-ia.md) | Page tree, user flows, URL scheme, SEO sitemap |
| 09 | [Design System](./docs/09-design-system.md) | Brand, tokens, typography, motion, components, accessibility |
| 10 | [Tech Stack & ADRs](./docs/10-tech-stack-and-adrs.md) | Stack choices and architecture decision records |
| 11 | [Benchmarking Plan](./docs/11-benchmarking-plan.md) | Metrics, targets, tools, competitor benchmark protocol |
| 12 | [Autoresearch Plan](./docs/12-autoresearch-plan.md) | Applying Karpathy's `autoresearch` to this project |
| 13 | [Testing, Security & Reliability](./docs/13-testing-security-reliability.md) | Test pyramid, OWASP, backups, error handling |
| 14 | [Roadmap & Milestones](./docs/14-roadmap.md) | Phases, deliverables, definition of done |
| 15 | [AI Workflow, Skills & Tools](./docs/15-ai-workflow-and-skills.md) | Skills used and needed, plugins, MCP servers, the prompt-logging protocol |
| 16 | [Risks & Open Decisions](./docs/16-risks-and-open-decisions.md) | What needs your input, risk register |
| 17 | [Multi-Agent Orchestration, Hooks & Handoffs](./docs/17-multi-agent-orchestration.md) | Gemini Neon orchestrator, model tiering, clean-session QA/bug/feature sub-agents, adversarial council ("no yes guys"), Git & Antigravity hooks, handoff continuity |
| 18 | [Guardrails & Cybersecurity Test Suite](./docs/18-guardrails-and-cybersecurity.md) | AI/OWASP/cost/dev guardrails (`G-*`) and 11-suite free cybersecurity test program (`SEC-01`–`SEC-11`) |
| 19 | [Free-Tier-Only Deployment Guide](./docs/19-free-tier-deployment.md) | \$0 stack (Vercel Hobby, Supabase Free + 5-day keep-alive, Gemini Free, GitHub Actions CI/Security/Backups, Render/Docker fallback) |
| 20 | [Master Website Test Case Suite (Senior QA)](./docs/20-master-test-cases.md) | 126 numbered end-to-end/edge-case/race/a11y/perf test cases (`TC-AUTH`–`TC-NFR`), paired with 20 LLM red-team + 10 financial + 14-table RLS security matrices |
| 21 | [Bangladesh Market Specification](./docs/21-bangladesh-market-spec.md) | Locked BD-first localization: BDT (`৳`), COD + SSLCommerz (bKash/Nagad/Rocket), 8 divisions / 64 districts / 495 upazilas, Banglish search, BD couriers, Eid/Boishakh calendar |
| 22 | [Visual Media Market Research (Gemini & Flow)](./docs/22-visual-media-market-research.md) | Live research on Aarong/Aranya/Sailor & 2026 human-editorial authenticity, anti-AI-slop rules, Gemini photo + Google Flow (Veo) video shot list, prompt blueprints & `ffmpeg` web compression |
| 23 | [Plan Evaluation & Portable Docker/GHCR Guide](./docs/23-plan-evaluation-and-docker-guide.md) | 4-seat Adversarial Council audit (`DEC-001`), stakeholder UX/security/schema fixes, and pull-and-run Docker (`docker compose up` & single-command `ghcr.io/shtasin/haat-demo:latest`) |
| 24 | [Mind-Bending 2026 Features (Zero-GPU & \$0 Free Cloud)](./docs/24-mind-bending-features-research.md) | Live 2026 research + architecture for AI Virtual Dress Trial (HF ZeroGPU `CatVTON`), AI *Dor-Dam* Negotiator, Bangla Voice Shopping (`bn-BD`), 60fps Dhaka Room Visualizer, and South Asian Smart Fit |

**Other folders & root files**

- [`BOOT.md`](./BOOT.md) — 1-page zero-reminder cold-start guide for any new AI session or model (paired with auto-loaded [`AGENTS.md`](./AGENTS.md), [`GEMINI.md`](./GEMINI.md), [`CLAUDE.md`](./CLAUDE.md), and [`.github/copilot-instructions.md`](./.github/copilot-instructions.md))
- [`agents/`](./agents/README.md) — **12 specialist AI agent blueprints** (Orchestrator, Builders, UI Craftsman, AI Concierge Engineer, Verifier, Clean-Session Tester, Bug Finder, Different-Model Feature Finder, Autoresearch, Benchmark, and Adversarial Council)
- [`LESSONS_LEARNED.md`](./LESSONS_LEARNED.md) — **AI mistake log & learning memory** (`L-001`–`L-009`+, auto-injected at startup so future AI agents never repeat past errors)
- [`BRAND_ASSETS.md`](./BRAND_ASSETS.md) — **mandatory brand color palette, typography, human-to-human copy, media directory, and Anti-AI-Slop rules** followed by every AI agent
- [`REMAINING.md`](./REMAINING.md) — **live "what is left to do" record** (contains ONLY unfinished tasks + burn-down count; remove items as you finish them)
- [`TODO.md`](./TODO.md) — complete historical checklist (both done `[x]` and pending `[ ]`) across every phase, blocker, QA gate, autoresearch track, benchmark, and submission deliverable
- [`HANDOFF.md`](./HANDOFF.md) & [`STATUS.md`](./STATUS.md) — live continuity state so any new AI agent or model can resume immediately
- [`prompts/`](./prompts/) — verbatim prompt log, reusable prompt templates, and full AI session transcripts for faculty review
- [`autoresearch/`](./autoresearch/) — `program.md` files for each autonomous optimization track
- [`.agents/skills/`](./.agents/skills/) — 7 project-specific agent skills installed in this workspace
- [`.agents/hooks.json`](./.agents/hooks.json) & [`.githooks/`](./.githooks/) — automated `SessionStart` context injection, `PreInvocation` prompt-log & session-limit guards, `PreToolUse` safety guard, `Stop` auto-checkpoint, Git `pre-commit` secret block, and Git `post-commit` auto-push hook
- [`SECURITY.md`](./SECURITY.md) & [`security/`](./security/rls-matrix.md) — security policy, RLS access matrix (`SEC-05`), 20 LLM red-team attack cases (`SEC-10`), financial/webhook security specs (`SEC-07`), and HTTP header verifier ([`scripts/security/check-headers.mjs`](./scripts/security/check-headers.mjs))
- Deployment & Docker files (100% free tier + pull-and-run anywhere): [`.env.example`](./.env.example), [`Dockerfile`](./Dockerfile), [`Dockerfile.allinone`](./Dockerfile.allinone), [`docker-compose.yml`](./docker-compose.yml), [`docker-compose.ghcr.yml`](./docker-compose.ghcr.yml), [`vercel.json`](./vercel.json), [`render.yaml`](./render.yaml), [`.github/workflows/`](./.github/workflows/ci.yml) (`ci.yml`, `security.yml`, `keepalive-and-backup.yml`, `docker-publish.yml`), and [`.github/dependabot.yml`](./.github/dependabot.yml)
- [`scripts/`](./scripts/) — session export (`export_ai_session.py`), Git/hook setup (`setup-git.sh`), and security header checker (`security/check-headers.mjs`)

---

## Quick summary of the plan

```mermaid
flowchart LR
    P0["Phase 0<br/>Planning ✅"] --> P1["Phase 1<br/>Foundation"]
    P1 --> P2["Phase 2<br/>Core commerce"]
    P2 --> P3["Phase 3<br/>Messaging + Seller"]
    P3 --> P4["Phase 4<br/>Concierge + Agent API"]
    P4 --> P5["Phase 5<br/>Autoresearch + Benchmarks"]
    P5 --> P6["Phase 6<br/>Polish, Demo, Submit"]
```

**Stack (proposed):** Next.js (App Router, TypeScript) · Tailwind CSS + shadcn/ui + Motion · Supabase (Postgres, Auth, Realtime, Storage, pgvector) · Drizzle ORM · Stripe (test mode) + SSLCommerz sandbox (bKash/Nagad/cards) · Gemini API (chat, vision, embeddings) · Vercel · Vitest + Playwright + Lighthouse CI + k6.

## Submission deliverables (from the brief)

- [ ] GitHub repository with full source and a clear README (setup + headline feature) → this file will grow into it
- [ ] Prompts log → [`prompts/PROMPTS_LOG.md`](./prompts/PROMPTS_LOG.md) + [`prompts/sessions/`](./prompts/sessions/)
