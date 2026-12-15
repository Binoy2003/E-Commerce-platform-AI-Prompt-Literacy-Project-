# Decisions Log (Adversarial Decision Council)

Decisions made when the human delegates an ambiguous question to the 4-agent **Adversarial Decision Council ("No Yes Guys")** are recorded here as `DEC-NNN-<slug>.md`. Architectural decisions are also mirrored into [`docs/10-tech-stack-and-adrs.md`](../plan/10-tech-stack-and-adrs.md).

## Template (`DEC-NNN-<slug>.md`)

```markdown
# DEC-NNN: <Title>

- **Date:** YYYY-MM-DD
- **Triggered by:** Human delegated ambiguity after Step 1 escalation
- **Council seats & models:** Architect (...), Devil's Advocate (...), Pragmatist (...), Security Critic (...)

## 1. Question & Constraints
...

## 2. Round 1 — Blind Proposals
- **Proposal A (Architect):** ...
- **Proposal B (Devil's Advocate):** ...
- **Proposal C (Pragmatist):** ...
- **Proposal D (Security Critic):** ...

## 3. Round 2–3 — Grilling Highlights & Concessions
- Attack on A: ... → Refuted / Conceded because ...

## 4. Verdict & Rationale
Chosen option and why its core arguments survived grilling.

## 5. Recorded Dissent & Revisit Trigger
Strongest surviving objection(s) and what condition would cause us to reverse this decision.
```
