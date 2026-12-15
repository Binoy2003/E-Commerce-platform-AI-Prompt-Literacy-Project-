# Specialist AI Agents Roster (`agents/`)

This folder contains **every specialized AI agent needed to build, test, secure, optimize, benchmark, and ship Haat** — ready for the Main Orchestrator (**Gemini Neon**) to spawn with zero guesswork and zero repeated instructions.

## How to Use These Agents

1. **Orchestrator (`define_subagent` + `invoke_subagent`):** Read the agent's `.md` file below, copy its **System Prompt** block into `define_subagent` (or pass its instructions directly in `invoke_subagent`), and respect its **Model Tier**, **Session Policy**, and **Workspace Mode**.
2. **Parallel execution:** Builders (`02`–`05`) work on **separate branches** in isolated workspaces (`workspace: "branch"` or `"share"`).
3. **Clean-session verification:** Verification and discovery agents (`06`–`09`, `12`) MUST ALWAYS launch in **brand-new clean sessions** — never reuse a builder's conversation context.

---

## Complete Agent Directory (12 Agents)

| # | Agent File | Role | Model Tier | Session Policy | Workspace | When Used |
|---|---|---|---|---|---|---|
| 01 | [01-orchestrator-gemini-neon.md](./01-orchestrator-gemini-neon.md) | **Main Orchestrator** | Frontier (`Gemini Neon`) | Persistent per phase | `main` / coordinator | Plans sprints, routes tasks, runs merge gates, escalates to human |
| 02 | [02-builder-lite.md](./02-builder-lite.md) | **Fast Builder (DeepSeek Free → Cline Free → Lower Antigravity)** | **Tier 0A** (`opencode/deepseek-v4.1-flash-free`) → **0B** (`cline` free) → **Tier 1** (`flash_lite`/`flash`) | Dedicated per task | Isolated worktree / branch | Boilerplate, Zod schemas, pure token components, seed fixtures, i18n JSON, unit test stubs (never high-standard/eval work; all prompts auto-logged!) |
| 03 | [03-builder-fullstack.md](./03-builder-fullstack.md) | **Full-Stack Commerce Builder** | **Tier 2** (`inherit` / standard) | Dedicated per task | Isolated branch | Next.js RSC/Server Actions, Drizzle/Supabase queries, Stripe/SSLCommerz, Realtime chat, Seller/Admin |
| 04 | [04-ui-craftsman.md](./04-ui-craftsman.md) | **Design System & UI Craftsman** | **Tier 2** (`inherit` / standard) | Dedicated per task | Isolated branch | "Modern Haat" design system, Motion micro-interactions, View Transitions, responsive 360–1440px, Bangla/English, light/dark |
| 05 | [05-ai-concierge-engineer.md](./05-ai-concierge-engineer.md) | **AI & Agentic Commerce Engineer** | **Tier 2–3** (`inherit` / `pro`) | Dedicated per task | Isolated branch | Haat Concierge (Vercel AI SDK + Gemini), 8 tools, generative UI, visual search (`pgvector`), `/api/agent/v1` + `/.well-known/ucp` |
| 06 | [06-verifier-senior.md](./06-verifier-senior.md) | **Higher-Model Verifier** | **Tier 3** (`pro` / Frontier) | **NEW clean session** | Read-only / inspect | Mandatory review of EVERY Tier 1–2 branch before merge (`VERIFIER: PASS/BLOCKED`) |
| 07 | [07-tester-qa.md](./07-tester-qa.md) | **Independent QA Tester** | **Tier 2–3** | **NEW clean session** | Task branch | Writes & runs Vitest, RLS integration, Playwright E2E, mobile/Bangla visual & `@axe-core` tests (`TESTER: PASS/FAIL`) |
| 08 | [08-bug-finder-security.md](./08-bug-finder-security.md) | **Adversarial Bug & Security Hunter** | **Tier 3** (`pro` / Frontier) | **NEW clean session** | Read-only / inspect | Hunts race conditions, RLS/IDOR bypasses, payment math flaws, prompt injection, hydration bugs (`0 P0/P1` required) |
| 09 | [09-feature-finder.md](./09-feature-finder.md) | **New Feature Finder Scout** | **Different AI model** (e.g. Claude / alt frontier) | **NEW clean session** | Read-only + web | Scouts live 2026 e-commerce trends & competitors; writes evidence-backed proposals to `docs/proposals/` |
| 10 | [10-autoresearch-scientist.md](./10-autoresearch-scientist.md) | **Autoresearch Scientist (Karpathy Loop)** | **Tier 2–3** | Dedicated per run | `autoresearch/<track>-<tag>` | Runs overnight autonomous loops for `search-relevance`, `concierge-prompt`, `storefront-perf` per `program.md` |
| 11 | [11-benchmark-perf-engineer.md](./11-benchmark-perf-engineer.md) | **Benchmarking & Perf Engineer** | **Tier 2** | Dedicated per run | Task branch | Runs reproducible benchmarks `B1–B11` (Lighthouse CI, Daraz/Aarong/Etsy PSI, k6 load/scale, ZAP, bundle analyzer) |
| 12 | [12-adversarial-council.md](./12-adversarial-council.md) | **Adversarial Decision Council ("No Yes Guys")** | **Tier 3** (4 diverse seats) | **4 NEW clean sessions** | Read-only | Triggered ONLY when human delegates ambiguity: 4 opposing seats (Architect, Devil's Advocate, Pragmatist, Security Critic) grill each other to a verdict + dissent ADR |

---

## Handoff Pipeline Diagram

```mermaid
flowchart LR
    O["01 Orchestrator<br/>(Gemini Neon)"] -->|"Easy"| B1["02 Builder Lite<br/>(flash_lite/flash)"]
    O -->|"Core / UI / AI"| B2["03 Fullstack / 04 UI / 05 AI"]
    B1 & B2 -->|"Branch ready"| V["06 Higher-Model Verifier<br/>(clean session, pro)"]
    V -->|PASS| T["07 QA Tester<br/>(clean session)"]
    V -->|PASS| BF["08 Bug Finder<br/>(clean session, pro)"]
    T & BF -->|"PASS + 0 P0/P1"| M["Merge → main"]
    O -.->|"Each phase"| FF["09 Feature Finder<br/>(different model, clean)"]
    O -.->|"Phase 5"| AR["10 Autoresearch &<br/>11 Benchmarks"]
    O -.->|"Only if human delegates"| AC["12 Adversarial Council<br/>(4 seats, no yes guys)"]
```
