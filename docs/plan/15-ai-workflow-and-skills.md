# 15 — AI Workflow, Skills & Tools

This course is *AI Prompt Literacy*, so **how** we use AI is part of the product. This document lists every skill, tool and plugin involved, and the protocol that makes the process visible to faculty.

## 1. Development workflow with AI

```mermaid
flowchart LR
    S["Spec<br/>(docs/ + OpenSpec change)"] --> P["Prompt<br/>(logged verbatim)"]
    P --> A["Agent implements<br/>(skills + MCP tools)"]
    A --> V["Verify<br/>(tests, evals, benchmarks)"]
    V -->|fail| P
    V -->|pass| R["Review + commit<br/>(req IDs)"]
    R --> X["Export session<br/>(prompts/sessions/)"]
    X --> O["Autoresearch<br/>(overnight optimization)"]
    O --> R
```

1. **Spec first:** each feature starts as an OpenSpec change proposal (`openspec-propose`) linked to requirement IDs.
2. **Prompt:** the human prompt is logged verbatim (AGENTS.md rule 1).
3. **Implement:** the agent uses the relevant skills and MCP tools (below).
4. **Verify:** tests, evals and benchmarks, never "looks fine".
5. **Archive:** `openspec-archive-change` when done; export the session.
6. **Optimize:** autoresearch loops improve measurable parts overnight.

## 2. Skills and tools used so far (Session 1: planning, 2026-12-15)

| Tool / skill | Used for |
|---|---|
| `read_file` (PDF reading) + `pdftotext` | Converting the project brief PDF to Markdown, verbatim |
| `search_web` | Agentic-commerce trends, UCP/ACP protocols, CWV thresholds, conversion and abandonment benchmarks, feature demand, headless-commerce comparison |
| Firecrawl MCP (`firecrawl_scrape`) | Reading the karpathy/autoresearch README and `program.md` directly from GitHub |
| `search_marketplace` | Finding plugins needed for the build (section 5) |
| `agy-customizations` skill & `docs/hooks.md` | Confirming `AGENTS.md` / `.agents/skills/` discovery and implementing protojson-compliant Antigravity lifecycle hooks in `.agents/hooks.json` |
| GitHub MCP (`get_me`, `search_repositories`) | Verifying connected GitHub account (`hacksawn` vs `ShahriarHasan`) before configuring remote so we never push to the wrong account |
| `run_command` | Checking local dev specs (Node 22, pnpm, Docker, Python, no NVIDIA GPU, ~7 GB RAM), initializing Git + `.githooks/post-commit`, smoke-testing all hooks and `export_ai_session.py`, and checking 0 broken internal Markdown links |
| Subagents | None in Phase 0 planning (multi-agent pool begins in Phase 1 per [17-multi-agent-orchestration.md](./17-multi-agent-orchestration.md)) |

## 3. Skills needed for the build (already installed globally ✅)

| Phase | Skill | Purpose |
|---|---|---|
| All | `openspec-propose`, `openspec-apply-change`, `openspec-archive-change`, `openspec-explore` (+ OpenSpec MCP) | Spec-driven development; a visible trail of every feature for faculty |
| All | `graphify` | Generate a knowledge graph of the codebase for the "how we built it" page and onboarding |
| 1 | `site-architecture` | Validate the sitemap and URL structure |
| 1, 6 | `product-marketing` | `.agents/product-marketing.md` positioning context for copy |
| 2 | `cro`, `signup` | Checkout and registration conversion best practices |
| 2 | `schema` | JSON-LD Product/Offer/Review markup |
| 2–4 | `image` + `image-generator` subagent | Product photography, illustrations, logo exploration |
| 3 | `onboarding` | Seller onboarding flow |
| 4 | `generative_ui` | Concierge generative UI cards and diagram widgets |
| 4 | `ai-seo` | Agent/LLM discoverability (`llms.txt`, structured data) |
| 5 | `analytics`, `ab-testing` | PostHog funnel and Concierge A/B experiment design |
| 5 | `firecrawl-qa` | Live-site QA: broken links, forms, mobile layout, console errors |
| 5 | `firecrawl-seo-audit`, `seo-audit` | On-page and technical SEO audit |
| 5 | `firecrawl-competitive-intel`, `firecrawl-market-research`, `firecrawl-deep-research` | Automated competitor and market research refresh |
| 5 | `firecrawl-website-design-clone` | Extract design systems of Daraz, Aarong and Etsy for comparison (study only, no copying) |
| 5 | `run-workflow` | Fan-out workflows (e.g. parallel page audits, multi-track eval runs) |
| 6 | `video` | Demo video production |
| 6 | `copywriting`, `copy-editing`, `launch` | Final copy, README polish, presentation |
| 6 | `xlsx` | Benchmark data workbook for the report (optional) |

## 4. Project skills installed in this workspace (new, in `.agents/skills/`)

| Skill | File | What it does |
|---|---|---|
| `log-ai-session` | [SKILL.md](../../.agents/skills/log-ai-session/SKILL.md) | Enforces verbatim prompt logging and session export |
| `orchestrator-workflow` | [SKILL.md](../../.agents/skills/orchestrator-workflow/SKILL.md) | Gemini Neon orchestration: model tiering (lower builders, higher checkers), parallel branches, clean-session tester/bug-finder/feature-finder, merge gate |
| `adversarial-council` | [SKILL.md](../../.agents/skills/adversarial-council/SKILL.md) | Zero-guessing rule: human-first escalation, and 4-agent "no yes guys" grilling council when delegated |
| `session-handoff` | [SKILL.md](../../.agents/skills/session-handoff/SKILL.md) | Session-limit checkpoint commits, `HANDOFF.md` / `STATUS.md` updates, and seamless cross-model resumption |
| `autoresearch-loop` | [SKILL.md](../../.agents/skills/autoresearch-loop/SKILL.md) | Starts, supervises and summarizes Karpathy-style loops |
| `benchmark-runner` | [SKILL.md](../../.agents/skills/benchmark-runner/SKILL.md) | Runs the B1–B11 benchmarks reproducibly and records baselines |
| `design-review` | [SKILL.md](../../.agents/skills/design-review/SKILL.md) | Visual quality and accessibility checklist for every UI change |

### Workspace lifecycle hooks & Git hooks

| Hook | Location | Purpose |
|---|---|---|
| Antigravity `SessionStart` | [`.agents/hooks/session-start.py`](../../.agents/hooks/session-start.py) | Injects `HANDOFF.md`, `STATUS.md`, `TODO.md`, `agents/` roster, and git status whenever any new agent or model starts |
| Antigravity `PreInvocation` (turn start) | [`.agents/hooks/prompt-log-guard.py`](../../.agents/hooks/prompt-log-guard.py) | Fires once per turn (`invocationNum == 0`) to remind the agent if the new user prompt isn't logged in `prompts/PROMPTS_LOG.md` yet |
| Antigravity `PreInvocation` (limit guard) | [`.agents/hooks/session-limit-guard.py`](../../.agents/hooks/session-limit-guard.py) | Debounced step-threshold warning so agents commit and write handoffs before hitting session limits |
| Antigravity `PreToolUse` | [`.agents/hooks/pre-tool-safety.py`](../../.agents/hooks/pre-tool-safety.py) | Blocks force-pushes, `.env` staging, and tampering with frozen `evals/` / `benchmarks/` / `program.md` on `autoresearch/*` branches |
| Antigravity `Stop` | [`.agents/hooks/stop-checkpoint.py`](../../.agents/hooks/stop-checkpoint.py) | Ensures uncommitted work is committed + documented on normal stop; failsafe emergency WIP commit on `MAX_INVOCATIONS` / `MAX_TOKEN_BUDGET_EXCEEDED` |
| Git `pre-commit` | [`.githooks/pre-commit`](../../.githooks/pre-commit) | Blocks committing `.env*` files or raw API keys / private keys |
| Git `post-commit` | [`.githooks/post-commit`](../../.githooks/post-commit) | Automatically pushes to GitHub every 3 commits (or immediately on `handoff` / `checkpoint` / `[push]` commits), skipping `autoresearch/*` scratch branches |

## 5. MCP servers and plugins

**Already connected (MCP):**

| Server | Use |
|---|---|
| `context7` | Up-to-date docs for Next.js, Supabase, Drizzle, Stripe, AI SDK (avoids outdated APIs) |
| `github` | Create the repo, branches, PRs, issues for the backlog |
| `openspec` | Spec-driven change management |
| `firecrawl` | Web research, competitor pages, QA |
| `goshawk` / browser subagent | Visual checks of the running app |

**Recommended marketplace plugins (you add them from the Marketplace cards; agents never install Marketplace plugins directly):**

| Plugin | Catalog ID | Why | Priority |
|---|---|---|---|
| **Superpowers** | `antigravity-plugins-partners/plugin/superpowers` | Adds disciplined engineering skills (brainstorming, planning, TDD, systematic debugging, verification-before-completion, parallel agents, worktrees) for all tasks (`P-020`) | **Must** |
| **Supabase** | `antigravity-plugins-partners/plugin/supabase` | Postgres, RLS, and storage tooling plus Postgres best-practice skills | Must |
| **Stripe** | `antigravity-plugins-partners/plugin/stripe` | Products, test payments, subscriptions, webhooks and docs search via MCP | Must |
| **Vercel** | `antigravity-plugins-partners/plugin/vercel-plugin` | Deployments, env vars, Next.js and AI SDK skills | Must |
| **Chrome DevTools** | `antigravity-plugins-official/plugin/chrome-devtools-plugin` | Performance traces, Lighthouse-style analysis, debugging (supports benchmarks and perf track) | Should |
| **Gemini API** | `antigravity-plugins-official/plugin/gemini-api` | Skills for building on the Gemini API (Concierge, embeddings) | Should |
| **Mobbin** | `antigravity-plugins-partners/plugin/mobbin` | Real app screen references for design inspiration | Could |
| **SonarQube** | `antigravity-plugins-partners/plugin/sonarqube` | Code quality and security scanning in the agent loop | Could |

## 6. Prompt-logging protocol (for faculty)

- `prompts/PROMPTS_LOG.md`: every human prompt, **verbatim**, with timestamp, model, session ID and outcome.
- `prompts/sessions/`: the full exported transcript of every AI session (Markdown for reading, JSONL raw for authenticity), produced by `scripts/export_ai_session.py`.
- `prompts/templates.md`: reusable prompt templates we developed (prompt-literacy artifacts).
- Autoresearch runs are sessions too, and their transcripts plus `results.tsv` are exported the same way.
- Secrets are redacted; nothing else is edited.
