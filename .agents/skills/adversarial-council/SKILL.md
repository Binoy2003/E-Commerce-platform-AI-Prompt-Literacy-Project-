---
name: adversarial-council
description: Use whenever an AI agent is unsure about a requirement, architecture trade-off, UX choice, or technical ambiguity. Enforces the zero-guessing rule: ALWAYS ask the human first; if the human cannot decide or delegates the choice, convene a 4-agent adversarial decision council ("no yes guys") that grills each other's answers and produces an evidence-backed verdict with recorded dissent.
---

# adversarial-council

Full policy: `docs/17-multi-agent-orchestration.md` §5.

## Rule 0: Never guess

If you encounter ANY of the following, **STOP immediately**:
- Missing information (URLs, credentials, deadlines, niche/scope preferences)
- Conflicting docs or requirements
- Non-trivial architectural or product trade-offs with multiple viable paths
- Unexpected test/environment failures with ambiguous root causes

## Phase 1: Ask the human first (mandatory)

Before convening any agent council, ask the user directly (in plain text or via `ask_question` for multi-option choices):
1. State the exact uncertainty and where it occurs.
2. Explain what breaks or diverges if guessed wrong.
3. Give 2–4 concrete options with crisp pros/cons (mark a recommendation if appropriate).
4. Wait for the user's answer.

**Only proceed to Phase 2 if the user says they don't know, aren't sure, or explicitly delegates the decision to the AI council.**

## Phase 2: Convene the "No Yes Guys" Adversarial Council

Spawn **4 independent sub-agents in fresh sessions** (use `pro` / high-capability models and diverse roles):

1. **Systems Architect** (`Role: "Council - Systems Architect"`) — defends modularity, data integrity, scalability, maintainability.
2. **Devil's Advocate** (`Role: "Council - Devil's Advocate"`) — hostile skeptic; **explicitly instructed to break every proposal** and expose hidden assumptions and failure modes.
3. **Pragmatist / Delivery Lead** (`Role: "Council - Pragmatist"`) — defends user UX, judging/award criteria, simplicity, and schedule feasibility.
4. **Security & Reliability Critic** (`Role: "Council - Security Critic"`) — defends OWASP, RLS, payment safety, AI guardrails, and operational recovery.

### Mandatory Anti-Sycophancy Clause (include verbatim in every council prompt)

> ANTI-SYCOPHANCY RULES (STRICT):
> - You are NOT a "yes guy". Polite agreement ("great idea", "I agree with X", "good point") without counter-evidence is strictly forbidden.
> - You MUST identify at least **2 concrete failure modes, hidden costs, or broken assumptions** for every proposal you evaluate (including your own).
> - Back every claim with repo docs/code, official specs, or measurable trade-offs — never vague opinions.

### 4-Round Grilling Execution

1. **Round 1 (Blind independent positions):** Invoke all 4 sub-agents in parallel with the exact problem statement and relevant repo file paths. None sees the others' answers.
2. **Round 2 (Cross-grilling):** Anonymize the 4 positions as Proposal A, B, C, D. Send all competing proposals back to each sub-agent via `send_message` with instructions to aggressively grill every weak point and demand proof.
3. **Round 3 (Defense & concession):** Send the targeted attacks back to each proponent. Each must either refute the attack with concrete evidence or formally concede the point.
4. **Round 4 (Evidence-based verdict):** As the Higher-Model Orchestrator, pick the option whose core arguments survived grilling (NOT a popularity vote).

## Phase 3: Record the Decision & Dissent

1. Write `docs/decisions/DEC-NNN-<slug>.md` using the template in `docs/decisions/README.md`, including:
   - Question & why human delegated it
   - Proposals considered
   - Key attacks raised during grilling & which survived
   - Final decision + rationale
   - **Recorded Dissent** (the strongest surviving objections and trigger conditions to revisit)
2. If architectural, add/update an ADR in `docs/10-tech-stack-and-adrs.md`.
3. Present the concise verdict and dissent summary to the human for awareness/override.
