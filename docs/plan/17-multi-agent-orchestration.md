# 17 — Multi-Agent Orchestration, Verification, Hooks & Handoff Protocol

This document defines **how AI agents collaborate to build Haat** — dividing work by model tier, isolating verification in clean sessions, preventing guesswork via human escalation and adversarial debate, auto-pushing progress to GitHub, and surviving session limits with zero lost work.

---

## 1. Orchestration Topology

**Gemini Neon** is the **Main Orchestrator Agent**. It plans sprints, decomposes work into independent units, routes tasks to the right model tier, enforces branch isolation, runs merge gates, and manages handoffs.

```mermaid
flowchart TD
    Human(["Human (ShahriarHasan)<br/>Final authority on ambiguity"])
    Orch["Main Orchestrator<br/>Gemini Neon"]

    subgraph Builders["Builder Pool (isolated branches)"]
        BL["Lower-Tier Builders<br/>(flash_lite / flash)<br/>Boilerplate, CRUD, tokens, seeds"]
        BS["Standard Builders<br/>(Mid-tier)<br/>Feature integration, APIs, UI flows"]
    end

    subgraph Independent["Independent Verification & Discovery (CLEAN SESSIONS)"]
        Ver["Higher-Model Verifier<br/>(pro / XHigh / Opus)<br/>Code, architecture & spec review"]
        Test["Tester Sub-Agent<br/>(NEW clean session)<br/>Unit, integration, E2E, a11y"]
        Bug["Bug Finder Sub-Agent<br/>(NEW clean session)<br/>Adversarial edge-case & security hunt"]
        Feat["New Feature Finder<br/>(DIFFERENT model + NEW clean session)<br/>Market trends & high-value feature discovery"]
    end

    subgraph Council["Adversarial Decision Council ('No Yes Guys')"]
        C1["Architect"]
        C2["Devil's Advocate"]
        C3["Pragmatist"]
        C4["Security Critic"]
    end

    Human <-->|"Rule: Ask human first on any uncertainty"| Orch
    Orch -->|"Only if human cannot decide"| Council
    Council -->|"Grilled verdict + dissent ADR"| Orch

    Orch -->|"Assign task + branch"| BL & BS
    BL & BS -->|"Branch ready"| Ver
    Ver -->|"Pass"| Test
    Ver -->|"Pass"| Bug
    Test & Bug -->|"All green + 0 P0/P1"| Merge["Merge Gate → main"]
    Orch -.->|"Periodic discovery"| Feat
    Feat -.->|"Proposals to backlog"| Orch
```

---

## 2. Model Tiering Policy (OpenCode DeepSeek Free → Cline CLI Free → Antigravity Failover → Verify Strong)

To maximize quality per quota budget (`P-019`, `P-021`), **easy and capability-matched tasks run FIRST on free OpenCode DeepSeek** (`opencode/deepseek-v4.1-flash-free`), then **fail over SECOND to free Cline CLI** (`cline -P cline`), and **THIRD to Antigravity lower models** (`flash_lite`/`flash`). **Every delegated prompt is logged verbatim in [`docs/prompts/SUBAGENT_PROMPTS_LOG.md`](../prompts/SUBAGENT_PROMPTS_LOG.md) (`P-022`).** **ALL higher-standard work and ALL evaluations/verifications** MUST use Antigravity's higher/capable models (`pro` / Gemini Neon XHigh / Claude Opus).

| Tier | Execution Engine & Model | Assigned Work (Capability Fit) | Failover & Logging Rule |
|---|---|---|---|
| **Tier 0A — 1st Choice Free Worker** | **OpenCode CLI (`v2.5.1`) → `opencode/deepseek-v4.1-flash-free`** ([`app/scripts/run-opencode-deepseek.sh`](../../app/scripts/run-opencode-deepseek.sh)) | Well-scoped, capability-fit tasks: scaffolding, Zod schemas, Drizzle boilerplate, pure `BRAND_ASSETS.md` token UI, `en`/`bn` i18n JSON, seed fixtures, unit test boilerplate | Auto-logs every prompt to `SUBAGENT_PROMPTS_LOG.md`. On limit (`exit 42`), **fail over to Tier 0B (Cline CLI Free)**. Never used for high-standard work or evaluation. |
| **Tier 0B — 2nd Choice Free Worker** | **Cline CLI (`v3.0.76`) → Free Cline AI Model** ([`app/scripts/run-cline-free.sh`](../../app/scripts/run-cline-free.sh)) | Takes over Tier-0 capability-fit tasks once OpenCode DeepSeek's free limit is crossed | Auto-logs every prompt to `SUBAGENT_PROMPTS_LOG.md`. On limit (`exit 42`), **fail over to Tier 1 (Antigravity `flash_lite`/`flash`)**. Never used for high-standard work or evaluation. |
| **Tier 1 — 3rd Choice Antigravity Lower** | Antigravity `Model: "flash_lite"` or `"flash"` | Takes over once both OpenCode DeepSeek and Cline CLI free limits are exhausted | Auto-logged via `PostToolUse` hook; mandatory Tier 3 verification |
| **Tier 2 — Antigravity Standard** | Antigravity `Model: "inherit"` (standard) | Multi-file commerce integration, server actions, Drizzle/RLS queries, checkout & webhooks, editorial UI polish (`03`, `04`, `05`) | Auto-logged via `PostToolUse` hook; mandatory Tier 3 verification |
| **Tier 3 — Antigravity Higher / Frontier (Evaluation & High-Standard)** | **Gemini Neon (Orchestrator)** & `Model: "pro"` / Claude Opus | **ALL high-standard work & evaluations:** Architecture, **every evaluation/verification pass (`06-verifier-senior`)**, RLS/security & payment audit, adversarial bug hunting (`08-bug-finder-security`), different-model feature scouting (`09`), Concierge safety, Adversarial Council (`12`), merge-gate sign-off | Final merge gate to `main` |

> [!IMPORTANT]
> **Mandatory Rule:** No code written by Tier 0A (OpenCode DeepSeek), Tier 0B (Cline CLI), or Tier 1–2 builders may be merged to `main` without passing a Tier 3 Higher-Model Verifier (`06-verifier-senior`) **and** a brand-new clean-session Tester (`07-tester-qa`) + Bug Finder (`08-bug-finder-security`, 0 P0/P1).

---

## 3. Clean-Session Sub-Agent Roster

Every verification and discovery role runs as a **separate sub-agent with a brand-new, clean session** (never reusing the builder's conversation history or inheriting its assumptions).

| Sub-Agent Role | Session Policy | Model Policy | Input Given | Output Required |
|---|---|---|---|---|
| **Builder (`worker-lite` / `worker-std`)** | Dedicated per task | Tier 1 (easy) / Tier 2 (medium) | Spec section (`docs/`), requirement IDs, target branch name | Commits on task branch + self-check output + handoff note |
| **Higher-Model Verifier (`verifier`)** | Fresh session per PR/branch | **Tier 3 (Higher model)** | Git diff vs `main`, requirement IDs, `docs/` spec | Line-by-line review: PASS or BLOCKED with concrete defects |
| **Tester (`tester`)** | **Mandatory NEW clean session** | Tier 2 / Tier 3 | Branch name, `docs/03-requirements.md`, `docs/13-testing-security-reliability.md` (NO builder chat history) | New/updated tests + exact command logs (`vitest`, `playwright`, `axe`) + PASS/FAIL verdict |
| **Bug Finder (`bug-finder`)** | **Mandatory NEW clean session** | Tier 3 (Higher model) | Branch diff + target routes/modules (NO builder or tester chat history) | Severity-ranked bug report (`P0`–`P3`) with exact repro steps; tests race conditions, RLS bypasses, null/empty states, prompt injection, auth edges |
| **New Feature Finder (`feature-finder`)** | **Mandatory NEW clean session** | **Different AI model** from the primary builder/orchestrator | Current repo `README.md`, `docs/02-market-research.md`, `docs/03-requirements.md`, live web search | Prioritized proposals (evidence-backed industry features + judging impact + estimated effort) written to `docs/proposals/` |

---

## 4. Parallel Branching & Merge Gate Protocol

When multiple agents work simultaneously on separate tasks, **every agent works on its own branch** (using isolated workspaces `workspace: "branch"` / `share` or `git worktree`):

### Branch Naming
- `feat/<req-id>-<short-slug>` — new feature work (e.g. `feat/fr-cart-01-guest-cart`)
- `fix/<short-slug>` — bug fix from `bug-finder`
- `test/<short-slug>` — standalone test suite additions
- `docs/<short-slug>` — planning/documentation updates
- `autoresearch/<track>-<tag>` — autonomous optimization runs (never pushed automatically; PR reviewed manually)

### Merge Gate to `main` (All Must Pass)

A branch can be merged into `main` **only** when **every single gate** below is green:

1. **Static checks:** `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0.
2. **Higher-Model Verifier:** Reviews full diff (`git diff main...HEAD`) and issues `VERIFIER: PASS`.
3. **Clean-Session Tester:** Runs in a brand-new session and issues `TESTER: PASS` with test output attached.
4. **Clean-Session Bug Finder:** Runs in a brand-new session and reports `0 P0` and `0 P1` bugs.
5. **Parallel Integration Check:** If multiple branches were built in parallel, rebase/merge onto latest `main` in order, re-run full test suite after merging each branch, and only then advance `main`.
6. **Prompt & Handoff Hygiene:** `prompts/PROMPTS_LOG.md` updated and `STATUS.md` reflects the merged task.

```mermaid
flowchart LR
    B1["Branch A<br/>(Agent 1)"] --> G1["Checks + Verifier +<br/>Clean Tester + Clean Bug Finder"]
    B2["Branch B<br/>(Agent 2)"] --> G2["Checks + Verifier +<br/>Clean Tester + Clean Bug Finder"]
    G1 -->|all pass| M["Rebase & Merge → main"]
    G2 -->|all pass| M
    M --> SM["Post-merge smoke test + Push"]
```

---

## 5. Zero-Guessing Policy: Human-First Escalation + Adversarial Agent Council ("No Yes Guys")

> **Golden Rule:** If ANY AI agent encounters ambiguity, missing info, conflicting specs, unexpected failures, or an unverified assumption — **DO NOT GUESS.**

### Step 1 — Ask the Human First (Always)
Stop and ask the user directly with:
1. **What is uncertain** (exact file/requirement/blocker).
2. **Why it matters** (what breaks or diverges if guessed wrong).
3. **2–4 concrete options** with concise trade-offs.
4. A clear question requesting their decision.

### Step 2 — Adversarial Decision Council ("No Yes Guys")
**Trigger:** ONLY when the human replies that they don't know, aren't sure, or explicitly asks the AI team to decide.

The Orchestrator convenes a **4-agent pool** (each in a fresh sub-agent session, using diverse models where available):

| Seat | Mandatory Stance | Forbidden Behavior |
|---|---|---|
| **1. Systems Architect** | Optimizes for clean boundaries, data integrity, maintainability, scalability | Never hand-waves schema or concurrency risks |
| **2. Devil's Advocate (Skeptic)** | Actively attacks every proposal; assumes hidden failure modes exist until disproven | **Strictly forbidden from agreeing** without attacking ≥ 2 assumptions first |
| **3. Pragmatist / Product Lead** | Optimizes for user UX, demo impact, award criteria, and semester timeline | Never approves over-engineered gold-plating |
| **4. Security & Reliability Critic** | Optimizes for OWASP, RLS, payment safety, AI guardrails, failure recovery | Never accepts "we'll secure it later" |

#### Anti-Sycophancy Rules (Enforced in Every Council Prompt)
- **Zero "Yes Guys":** Phrases like *"Great point"*, *"I completely agree"*, or *"That sounds good"* without substantive counter-evidence are forbidden.
- Every agent **must** surface at least **2 concrete failure modes or objections** against any proposal it reviews.
- Claims must cite either repo docs/code, official specs, or benchmark numbers — not vibes.

#### 4-Round Grilling Protocol
1. **Round 1 — Blind Proposals:** All 4 agents receive the exact problem statement independently (without seeing each other's responses) and submit a position + rationale + top risks.
2. **Round 2 — Cross-Grilling:** Each agent receives the other 3 positions (labeled Option A/B/C, anonymized) and aggressively interrogates them: finding logical flaws, edge cases, hidden costs, and unstated assumptions.
3. **Round 3 — Defense & Revision:** Each agent answers the attacks directed at its proposal, conceding points defeated by evidence and defending surviving points.
4. **Round 4 — Synthesis & Verdict:** The Higher-Model Orchestrator weighs surviving arguments (not majority vote — strongest unrefuted evidence wins), records the decision + **explicit dissenting views** in `docs/decisions/DEC-NNN.md` (and an ADR in `docs/10-tech-stack-and-adrs.md` if architectural), and reports the verdict to the human.

See the executable playbook: [`.agents/skills/adversarial-council/SKILL.md`](../../.agents/skills/adversarial-council/SKILL.md).

---

## 6. Auto-Push Hook (Git + Antigravity)

Changes should reach GitHub automatically after a small batch of additions so progress is continuously backed up and visible.

### Mechanism 1: Git `post-commit` Hook (`.githooks/post-commit`)
Activated via `git config core.hooksPath .githooks` (run `./scripts/setup-git.sh`):
- Tracks unpushed commits ahead of `origin/<branch>`.
- **Auto-pushes automatically** when ANY of these is true:
  1. Unpushed commit count reaches `HAAT_AUTOPUSH_EVERY` (default: **3 commits**).
  2. The commit message contains a milestone/handoff marker: `handoff`, `checkpoint`, `milestone`, or `[push]`.
- **Safety rules:**
  - Skips auto-push on `autoresearch/*` experimental branches (so discarded/reverted commits never pollute remote history).
  - Never force-pushes.
  - If `origin` is not configured yet or network/auth fails, prints a clear non-blocking warning so local commits still succeed.
  - Can be paused temporarily with `HAAT_AUTOPUSH=0 git commit ...`.

### Mechanism 2: Antigravity Lifecycle Hooks (`.agents/hooks.json`)
Installed directly in the workspace for automatic agent safety:

| Event | Script | What it does |
|---|---|---|
| `SessionStart` | `.agents/hooks/session-start.py` | Reads `HANDOFF.md`, `STATUS.md`, and current git branch/status and injects them as startup context so any new agent or model resumes seamlessly. |
| `PreInvocation` | `.agents/hooks/session-limit-guard.py` | Tracks `initialNumSteps`; when approaching session limits (debounced at thresholds 40 and 55 steps), injects an urgent instruction to wrap up, run a checkpoint commit, and update `HANDOFF.md` before hitting the wall. |
| `Stop` | `.agents/hooks/stop-checkpoint.py` | On normal stop (`NO_TOOL_CALL`, `!continuationActive`), if uncommitted tracked/untracked changes exist or `HANDOFF.md` hasn't been updated, returns `{"decision": "continue"}` telling the agent to commit and update `HANDOFF.md`. On hard stop (`MAX_INVOCATIONS` / `MAX_TOKEN_BUDGET_EXCEEDED`), automatically runs a failsafe `git commit` (`wip(auto-checkpoint): ...`) and appends an emergency status block to `HANDOFF.md` so zero work is lost! |

---

## 7. Session-Limit & Cross-Model Handoff Continuity

Any agent (regardless of model: Gemini Neon, Claude Opus, Flash, Codex, etc.) must be able to stop mid-project and let a completely different agent/model pick up immediately without repeating work.

### Required Continuity Files
1. **[`HANDOFF.md`](../trackers/HANDOFF.md)** — Live handover state for the next agent:
   - Current phase, active branch(es), latest commit hash & push state
   - Exact list of what was finished since last handoff
   - Exact list of what is partially done (files + line numbers if mid-edit)
   - Exact test/check status (what passed, what is failing)
   - Exact next 1–3 actions (with commands to run first)
   - Open questions awaiting the human
2. **[`STATUS.md`](../trackers/STATUS.md)** — High-level tracker of phases, active branches, assigned sub-agents, and merge-gate states.
3. **`docs/handoffs/<YYYY-MM-DD>_<session-short-id>.md`** — Immutable archived handoff snapshot for every completed session.

### Pre-Stop Checklist (Mandatory Before Session Limit Ends)
1. Save all file edits; verify nothing half-written breaks parsing if avoidable.
2. Update `HANDOFF.md` and `STATUS.md`.
3. Update `prompts/PROMPTS_LOG.md` with the turn outcome.
4. Run `python3 scripts/export_ai_session.py --latest` (when finishing a session).
5. Create a git commit on the active branch (`wip(handoff): <summary>` or conventional commit with `[push]` so the auto-push hook syncs it to GitHub).

See the executable playbook: [`.agents/skills/session-handoff/SKILL.md`](../../.agents/skills/session-handoff/SKILL.md).
