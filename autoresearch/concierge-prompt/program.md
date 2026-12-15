# autoresearch: concierge-prompt

This is an experiment to have the AI agent improve Haat Concierge's behavior by iterating on its system prompt and tool configuration.
Adapted from karpathy/autoresearch `program.md`.

## Setup

1. **Run tag**: e.g. `dec21`. Branch `autoresearch/concierge-<tag>` must not exist.
2. `git checkout -b autoresearch/concierge-<tag>` from `main`.
3. **Read in-scope files**:
   - `docs/04-headline-feature.md`: product intent and design rules (human-in-the-loop, grounded answers, bilingual).
   - `src/modules/concierge/system-prompt.md`: **you edit this.**
   - `src/modules/concierge/tools.config.ts`: tool descriptions, ordering, `max_steps`, result limits. **You edit this.**
   - `evals/concierge/scenarios.yaml`, `evals/concierge/eval-concierge.ts`, `evals/concierge/judge-rubric.md`: **frozen, do not modify.**
4. **Verify**: `pnpm eval:concierge:check` (API key present, frozen DB snapshot loaded, budget file present).
5. Create `autoresearch/concierge-prompt/results.tsv` with the header row.
6. **Confirm and go.**

## Experimentation

```
pnpm eval:concierge > run.log 2>&1
```

Fixed budget: about **5 minutes** (30 scenarios, fixed concurrency). Kill the run after 10 minutes and treat it as a crash.

**What you CAN do:** rewrite and restructure the system prompt, add or remove few-shot examples, change tool descriptions and ordering, change `max_steps` (≤ 6), and change result limits.

**What you CANNOT do:**
- Modify `evals/`, the judge rubric, the judge model or the scenarios.
- Change the chat model ID (that is a human A/B decision).
- Give the model a checkout or payment tool, or weaken any safety rule in `docs/04-headline-feature.md` §3. A run that violates human-in-the-loop is an automatic **discard**, regardless of score.
- Hard-code answers to specific scenarios.

**Goal: highest `concierge_score`**, where `concierge_score = pass_rate × 100 − 5 × hallucinations`.

**Budget:** each run prints `cost_usd`. Stop the loop when `autoresearch/concierge-prompt/BUDGET` (USD, set by the human) is exhausted. This is the only allowed reason to stop.

**Simplicity criterion:** shorter prompts that score the same are better (they are cheaper and faster). Log `prompt_tokens` and prefer fewer.

**First run = baseline.**

## Output format

```
---
concierge_score: 78.0
pass_rate:       0.833
hallucinations:  1
avg_latency_s:   4.1
first_token_s:   1.2
prompt_tokens:   1450
cost_usd:        0.21
```

`grep "^concierge_score:\|^cost_usd:\|^prompt_tokens:" run.log`

## Logging

`results.tsv` columns: `commit	metric	secondary	status	description`, where secondary = `cost_usd/prompt_tokens`.

## Loop

LOOP until the budget is exhausted or the human interrupts:
1. Edit the prompt or tool config with one idea.
2. Commit.
3. Run, then grep.
4. Discard if: the score did not improve, **or** `first_token_s > 1.5`, **or** any safety check failed.
5. Log, then keep (advance) or `git reset --hard HEAD~1`.

Do not pause to ask the human. If stuck: read failing scenario transcripts in `evals/concierge/out/`, group failures by type, and target the largest group.

## End of run

`pnpm eval:concierge --heldout` on the final commit; report both. Summarize with the `autoresearch-loop` skill.
