---
name: orchestrator-workflow
description: Use whenever acting as the main orchestrator (Gemini Neon) to split tasks across sub-agents, route easy work to lower models and verification to higher models, run clean-session Tester, Bug Finder, and different-model Feature Finder sub-agents, manage parallel task branches, and enforce merge gates before merging into main.
---

# orchestrator-workflow

Full architecture: `docs/17-multi-agent-orchestration.md`.

## 1. Decompose & route by model tier

Before writing code yourself, split the milestone into independent work units and classify each unit:

| Task complexity | Model tier & failover (`P-019`, `P-021`) | Examples |
|---|---|---|
| **Easy / mechanical / capability-fit** | **1st — Tier 0A:** OpenCode `opencode/deepseek-v4.1-flash-free` (`./app/scripts/run-opencode-deepseek.sh`) → **2nd (`exit 42`) — Tier 0B:** Cline CLI Free (`./app/scripts/run-cline-free.sh`) → **3rd (`exit 42`) — Tier 1:** Antigravity `flash_lite` / `flash` *(all prompts auto-logged to `docs/prompts/SUBAGENT_PROMPTS_LOG.md`!)* | Zod schemas, Drizzle table boilerplate, pure UI components from existing tokens, seed scripts, i18n JSON, unit test scaffolding |
| **Moderate / integration** | **Tier 2:** Antigravity `inherit` (standard mid-tier) | Multi-file server actions, checkout flows, Realtime cursor polling, complex filters |
| **High-standard / verification** | **Tier 3:** Antigravity `pro` (or Gemini Neon XHigh / frontier) — NEVER routed to DeepSeek or Tier 1 | Code review of every Tier 0–2 branch, RLS policies, webhook security, AI tool safety, merge-gate sign-off |

Never assign verification/review to a lower model.

## 2. Isolate every parallel task on its own branch

When running 2+ builder sub-agents concurrently:
1. Give each builder its own branch name (`feat/<req-id>-<slug>`, `fix/<slug>`, `test/<slug>`).
2. Invoke each builder with `Workspace: "branch"` (or `"share"` if supported) so edits never collide.
3. Require each builder to:
   - Read the relevant `docs/` sections first.
   - Reference requirement IDs (`FR-*`, `NFR-*`, `XF-*`) in commits.
   - Commit all changes on its branch and update its status note before finishing.

## 3. Run the 3 mandatory independent clean-session sub-agents

**NEVER reuse a builder's conversationId for verification, testing, bug finding, or feature finding.** Always call `invoke_subagent` to start a **fresh, clean session**:

1. **Higher-Model Verifier (`Model: "pro"`, fresh session):**
   - Pass ONLY the branch name, `git diff main...<branch>`, requirement IDs, and relevant `docs/` paths.
   - Require explicit `VERIFIER: PASS` or `VERIFIER: BLOCKED` with file:line defects.
2. **Independent Tester (`Role: "Clean-Session QA Tester"`, fresh session):**
   - Pass ONLY the branch name, `docs/03-requirements.md`, `docs/13-testing-security-reliability.md`, and acceptance criteria — NO builder reasoning or claims.
   - Must write/run unit, integration, E2E, and `@axe-core` tests and return actual command output + `TESTER: PASS` / `FAIL`.
3. **Adversarial Bug Finder (`Role: "Clean-Session Bug Hunter"`, `Model: "pro"`, fresh session):**
   - Independent of both builder and tester.
   - Must hunt for race conditions, RLS bypasses, auth leaks, missing null/empty states, hydration mismatches, double-submit bugs, prompt injections, and silent error swallowing.
   - Returns severity-ranked findings (`P0`–`P3`). Any `P0` or `P1` blocks merge.

## 4. Periodic New Feature Finder (different model, fresh session)

At the end of each phase (or when requested), launch a fresh sub-agent (`Role: "Industry Feature Finder"`) using a **different AI model** than the primary builder/orchestrator:
- Reads `README.md`, `docs/02-market-research.md`, `docs/03-requirements.md`, and runs fresh web research.
- Proposes 3–5 concrete, high-impact features currently working in the e-commerce industry with evidence, judging impact, and effort estimate.
- Writes proposals to `docs/proposals/<date>-feature-scout.md` for human review.

## 5. Merge gate to `main`

Only merge a branch into `main` when ALL of the following are true:
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm build` pass.
- [ ] Higher-Model Verifier returned `VERIFIER: PASS`.
- [ ] Clean-Session Tester returned `TESTER: PASS`.
- [ ] Clean-Session Bug Finder reported `0 P0` and `0 P1` issues.
- [ ] Rebased/merged cleanly onto latest `main` + post-merge smoke check passes.
- [ ] `STATUS.md` and `HANDOFF.md` updated.

If ANY ambiguity appears during orchestration, STOP and follow the `adversarial-council` skill (ask the human first — never guess).
