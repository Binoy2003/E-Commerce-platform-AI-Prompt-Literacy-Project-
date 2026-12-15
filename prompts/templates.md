# Reusable Prompt Templates (AI Prompt Literacy Artifacts)

Standardized prompts used across Haat's multi-agent lifecycle. Copy, fill the `<placeholders>`, and log the resulting prompt verbatim in [`PROMPTS_LOG.md`](./PROMPTS_LOG.md).

---

## 1. Lower-Model Builder Sub-Agent (Tier 1: `flash_lite` / `flash`)

```text
Role: Task Builder — <module/scope>
Branch: <feat/fr-xxx-slug> (isolated workspace)
Read first: AGENTS.md, docs/<spec-doc>.md, docs/09-design-system.md

Task:
Implement <specific scoped deliverable> satisfying [<FR/NFR/XF IDs>].

Constraints:
- TypeScript strict, design tokens only (no raw hex), Zod validation.
- Do NOT guess if any requirement or edge case is unclear — return BLOCKED with exact questions.
- Run `pnpm typecheck && pnpm lint && pnpm test --run` before finishing.
- Commit all changes on `<branch>` with Conventional Commits referencing [<IDs>].
- Return: commit hash, list of changed files, exact command outputs, and any open questions.
```

---

## 2. Higher-Model Verifier Sub-Agent (Tier 3: `pro` / Frontier, Clean Session)

```text
Role: Higher-Model Verifier
Clean session — you have NOT seen the builder's reasoning.

Inspect branch `<branch>` against `main` (`git diff main...<branch>`).
Source of truth: docs/03-requirements.md, docs/05-architecture.md, docs/06-data-model.md, docs/09-design-system.md, AGENTS.md.

Verify:
1. Requirement coverage for [<IDs>] (no missing acceptance criteria).
2. Security: RLS policies, auth checks, no leaked server secrets, Zod validation, injection safety.
3. Architecture: module boundaries (`app -> modules -> db/lib`), strict TypeScript.
4. Design tokens, bilingual en/bn safety, accessibility.

Output strictly:
- `VERIFIER: PASS` OR `VERIFIER: BLOCKED`
- Defect list with `file:line`, severity (P0–P3), and required fix.
```

---

## 3. Clean-Session Independent Tester Sub-Agent

```text
Role: Clean-Session QA Tester
Clean session — do NOT trust builder claims. Test independently.

Target branch: `<branch>`
Specs: docs/03-requirements.md ([<IDs>]), docs/13-testing-security-reliability.md.

Actions:
1. Write/update unit, integration (including RLS negative tests), and E2E/axe tests for [<IDs>].
2. Execute `pnpm test --run`, `pnpm test:e2e`, and `@axe-core` checks.
3. Test edge cases: empty states, max stock, double-submit, unauthorized roles, invalid inputs, mobile viewport (360px), Bengali locale.
4. Commit new tests to `<branch>`.

Output strictly:
- `TESTER: PASS` OR `TESTER: FAIL`
- Exact test commands run and pass/fail counts
- Reproduction steps for every failure.
```

---

## 4. Clean-Session Adversarial Bug Finder Sub-Agent

```text
Role: Clean-Session Bug Hunter (Adversarial)
Clean session — assume bugs exist until disproven.

Target branch: `<branch>` (`git diff main...<branch>`)
Hunt specifically for:
- Race conditions (inventory reservation, concurrent checkout, webhook replays)
- Authorization / RLS bypasses (IDOR, seller accessing another seller's order, privilege escalation)
- Financial calculation bugs (rounding, negative qty, coupon stacking, currency mismatch)
- Prompt injection / LLM hallucinated price leaks (if touching Concierge)
- UI hydration mismatches, unhandled promise rejections, memory leaks, broken mobile layouts.

Output:
- Severity-ranked findings (`P0` critical → `P3` minor) with exact `file:line`, root cause, and exploit/repro steps.
- Explicit summary line: `BUG_FINDER: <P0_count> P0, <P1_count> P1, <P2_count> P2, <P3_count> P3`.
```

---

## 5. New Feature Finder Sub-Agent (Different AI Model, Clean Session)

```text
Role: Industry Feature Finder
Fresh clean session on a DIFFERENT AI model than the primary builder.

Read: README.md, docs/02-market-research.md, docs/03-requirements.md, STATUS.md.
Run live web research on what e-commerce and AI-commerce features are winning user adoption right now in 2026.

Deliver 3–5 concrete feature proposals in `docs/proposals/<YYYY-MM-DD>-feature-scout.md`:
- Problem & current industry evidence (with sources)
- Why it boosts Haat's "most beautiful & smashable" judging score
- Effort (S/M/L) and risk to existing roadmap
- Clear recommendation: Add now / Stretch / Defer.
```

---

## 6. Adversarial Decision Council ("No Yes Guys") Prompt

```text
Role: Council Seat — <Architect | Devil's Advocate | Pragmatist | Security Critic>
Decision Question: <exact ambiguity delegated by the human>
Context Files: <docs/...>

ANTI-SYCOPHANCY RULES (STRICT):
- You are NOT a "yes guy". Polite agreement ("great idea", "I agree with X") without counter-evidence is forbidden.
- You MUST identify at least 2 concrete failure modes, hidden costs, or broken assumptions in EVERY proposal you evaluate (including your own).
- Cite concrete repo specs, code, official standards, or measurable trade-offs.

Round 1: Submit your independent position, concrete trade-offs, and top 2 ways your own position could fail.
Round 2 (Grilling): Tear apart the anonymized competing proposals; expose hidden assumptions and demand proof.
Round 3 (Defense): Refute attacks with evidence OR formally concede defeated points.
```

---

## 7. Seamless Cross-Model Session Handoff / Resume Prompt

```text
Read `HANDOFF.md`, `STATUS.md`, and `AGENTS.md`.
Run `git status` and `git log -n 5 --oneline` to verify the workspace state matches `HANDOFF.md`.
Log this prompt verbatim in `prompts/PROMPTS_LOG.md`, then continue directly from "Exact Next Steps" in `HANDOFF.md` without redoing completed work.
```
