---
name: autoresearch-loop
description: Use when the user wants to start, supervise, resume, or summarize an autonomous optimization run (Karpathy autoresearch pattern) on one of Haat's tracks — search-relevance, concierge-prompt, or storefront-perf — or wants to design a new track.
---

# autoresearch-loop

Haat's adaptation of [karpathy/autoresearch](https://github.com/karpathy/autoresearch). Background: `docs/12-autoresearch-plan.md`.

## Start a run

1. Confirm the track: `search-relevance`, `concierge-prompt` or `storefront-perf`.
2. Check prerequisites on `main`: the track's evaluator command runs and prints its metric (`pnpm eval:search`, `pnpm eval:concierge`, `pnpm bench:perf`). If it doesn't, stop and report. Never "fix" an evaluator during a run.
3. Read `autoresearch/<track>/program.md` completely and follow it exactly. It overrides general habits (for example, it says **never stop to ask**).
4. Log the starting prompt via the `log-ai-session` skill.

## During a run

- Work on the branch `autoresearch/<track>-<tag>` only.
- One idea per experiment; commit before running; keep or discard strictly by the metric and guardrails.
- Redirect run output to `run.log`; grep only the metric lines (protect your context window).
- Append every experiment, including crashes, to `autoresearch/<track>/results.tsv`.

## Summarize a run (after the human stops it)

1. Run the held-out evaluation on the final commit (`--heldout`).
2. Generate `docs/benchmarks/autoresearch-<track>-<tag>.md` containing:
   - Baseline → best metric, number of experiments, keep/discard/crash counts
   - A progress chart (metric vs experiment index, with kept points highlighted), as a `xychart-beta` Mermaid chart or a PNG saved next to the report
   - A table of the kept changes with one-line explanations
   - Held-out vs in-sample results (flag overfitting if held-out is more than 2 % worse)
3. Export the session transcript (`python3 scripts/export_ai_session.py --latest`).
4. Open a PR from the run branch with the summary in its description.

## Design a new track

A valid track needs: (1) one small editable surface, (2) a frozen, deterministic-enough evaluator, (3) one scalar metric, (4) a fixed time or cost budget, (5) guardrails that prevent gaming (held-out split, visual or safety checks). Write it as `autoresearch/<new-track>/program.md`, following the structure of the existing ones.
