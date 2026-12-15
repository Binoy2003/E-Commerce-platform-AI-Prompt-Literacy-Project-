# AGENTS.md — Rules for every AI agent working in this repository

This project is graded partly on **how it was built with AI**. Faculty will read the prompt log, session transcripts, and handoff history. These rules are **mandatory** for every AI agent and model (Gemini Neon, Flash, Pro, Claude, Codex, Copilot, and any sub-agent).

## 1. Log every prompt (non-negotiable)

1. At the **start of every turn**, append the user's prompt **verbatim** to [`prompts/PROMPTS_LOG.md`](./prompts/PROMPTS_LOG.md) using the template in that file. Do not fix typos or paraphrase.
2. At the **end of every turn**, add a 1–3 line "Outcome" under that entry: what was produced or changed, with file links.
3. At the **end of every session** (or when the user asks), export the full session transcript:
   ```bash
   python3 scripts/export_ai_session.py --latest
   ```
   This writes `prompts/sessions/<date>_<conversation-id>.md` and a raw `.jsonl` copy.
4. Never delete or rewrite earlier log entries. Corrections go in a new entry.
5. Never log secrets. If a prompt contains an API key or password, replace it with `[REDACTED]` and note that you did.

## 2. Multi-agent orchestration & model tiering

Full spec: [`docs/17-multi-agent-orchestration.md`](./docs/17-multi-agent-orchestration.md) · Ready-to-use agent roster: [`agents/README.md`](./agents/README.md) · Cold-start cheat sheet: [`BOOT.md`](./BOOT.md).

1. **Main Orchestrator:** **Gemini Neon** is the primary orchestrator. It decomposes tasks, assigns model tiers, manages branches, and enforces merge gates.
2. **Build cheap, verify strong:**
   - Assign easier / well-scoped tasks (scaffolding, boilerplate, simple components, seed data, basic fixtures) to **lower AI models** (`flash_lite` / `flash`).
   - **Every check / review / sign-off** MUST be done by a **higher AI model** (`pro`, Gemini Neon XHigh, or equivalent frontier model).
3. **Dedicated clean-session sub-agents** (NEVER reuse the builder's session/context):
   - **Tester:** separate sub-agent with a **brand-new clean session**; tests strictly against specs and acceptance criteria.
   - **Bug Finder:** separate sub-agent with a **brand-new clean session**; hunts edge cases, security flaws, RLS gaps, and race conditions.
   - **New Feature Finder:** separate sub-agent with a **different AI model** and a **brand-new clean session**; scouts high-impact industry features and gaps.
4. **Parallel work = separate branches:**
   - Whenever multiple agents work on separate tasks, each MUST work on its own branch (`feat/<id>-<slug>`, `fix/<slug>`, etc.) in an isolated workspace.
   - Merge to `main` ONLY after **all gates pass**: lint + typecheck + build + Higher-Model Verifier + Clean-Session Tester + Clean-Session Bug Finder (0 P0/P1).

## 3. Zero-guessing rule & Adversarial Decision Council ("no yes guys")

1. **Never guess.** If anything is unclear, missing, contradictory, or risky — **STOP and ask the human first** with concrete options and trade-offs.
2. **Adversarial Council fallback:** Only if the human says they don't know / cannot decide / delegates the decision, spawn a 4-agent Adversarial Council (Architect, Devil's Advocate, Pragmatist, Security Critic) using `.agents/skills/adversarial-council/SKILL.md`:
   - **No yes guys:** sycophantic agreement is banned; every agent must grill opposing proposals and identify ≥ 2 concrete failure modes.
   - Run blind proposals → cross-grilling → defense → evidence-based verdict with dissent logged in `docs/decisions/DEC-NNN.md`.

## 4. Session-limit protection, Git commits & Handoff continuity

1. **Commit before stopping:** Before any session limit ends (or before pausing/handing off), EVERY active agent MUST make a git commit on its branch (e.g. `wip(handoff): <summary> [push]`). Never leave completed or in-progress work uncommitted.
2. **Write the handoff & update trackers + mistake memory:** Update [`HANDOFF.md`](./HANDOFF.md), [`STATUS.md`](./STATUS.md), [`TODO.md`](./TODO.md), [`REMAINING.md`](./REMAINING.md) (remove completed items and update burn-down counts), and whenever ANY bug, hook failure, doc drift, security flaw, or mistake occurs, log an `L-NNN` entry in [`LESSONS_LEARNED.md`](./LESSONS_LEARNED.md) so no future AI agent repeats it:
   - What was completed (files, commit hashes, passing checks)
   - What is in progress or blocked
   - Exact next steps and verification commands so a **new AI agent or different model** can continue immediately from where you stopped.
3. **Git identity & auto-push hook:**
   - Repository commits use `user.name = ShahriarHasan` and `user.email = shahriarhasantasin85@gmail.com` (configured via `./scripts/setup-git.sh`).
   - `.githooks/post-commit` automatically pushes to GitHub every 3 commits (or immediately on `handoff` / `checkpoint` / `[push]` commits), skipping `autoresearch/*` branches.
   - `.agents/hooks.json` enforces `SessionStart` context injection, `PreInvocation` session-limit warnings, and `Stop` checkpoint verification.

## 5. Follow the plan

- The source of truth is `docs/`. Read the relevant doc before implementing a feature.
- If an implementation must deviate from the plan, add or update an ADR in [`docs/10-tech-stack-and-adrs.md`](./docs/10-tech-stack-and-adrs.md) **in the same change**.
- Requirement IDs (`FR-*`, `NFR-*`, `XF-*`) from [`docs/03-requirements.md`](./docs/03-requirements.md) must appear in commit messages and PR descriptions, e.g. `feat(cart): quantity stepper [FR-CART-02]`.

## 6. Engineering rules

- TypeScript strict mode. No `any` without a comment explaining why.
- Server-only secrets never reach client bundles (`server-only` import, `NEXT_PUBLIC_` only for public values).
- Every database table has row-level security (RLS) enabled with explicit policies.
- Every new page must pass: Lighthouse mobile performance ≥ 90, accessibility ≥ 95, and axe with 0 critical issues (see [`docs/11-benchmarking-plan.md`](./docs/11-benchmarking-plan.md)).
- Follow [`BRAND_ASSETS.md`](./BRAND_ASSETS.md) and [`docs/22-visual-media-market-research.md`](./docs/22-visual-media-market-research.md) strictly: **zero generic AI design** (no neon purple/cyan gradients or AI-slop copy), CSS tokens only (no hard-coded colors), and build + get human approval on the **Pre-Frontend Visual Demo** before implementing the full multi-page frontend.
- Conventional Commits. Small PRs.

## 7. Autoresearch runs

- Autoresearch loops live in [`autoresearch/`](./autoresearch/). Each track's `program.md` is the only instruction set for that loop.
- Run each loop on its own branch, `autoresearch/<track>-<tag>`. Never run a loop on `main`.
- Results go to `autoresearch/<track>/results.tsv` (tab-separated). Copy a summary into `docs/benchmarks/` at the end of a run.

## 8. Skills available in this workspace

Project skills live in [`.agents/skills/`](./.agents/skills/):

| Skill | Use it when |
|---|---|
| `log-ai-session` | Starting or ending any turn or session (prompt logging) |
| `orchestrator-workflow` | Dividing tasks across model tiers, spawning clean-session tester/bug-finder/feature-finder, managing parallel branches and merge gates |
| `adversarial-council` | Handling ambiguity: asking human first, or running the "no yes guys" 4-agent grilling council when delegated |
| `session-handoff` | Saving commits, updating `HANDOFF.md` / `STATUS.md` before session limits end, or resuming from a previous model/agent |
| `autoresearch-loop` | Running an autonomous optimize-measure-keep/discard loop |
| `benchmark-runner` | Measuring performance, accessibility, load or relevance |
| `design-review` | Reviewing any UI change for visual quality and accessibility |
