# autoresearch: search-relevance

This is an experiment to have the AI agent improve Haat's product search ranking on its own.
Adapted from karpathy/autoresearch `program.md`.

## Setup

To set up a new run, work with the user to:

1. **Agree on a run tag**: propose one based on today's date (e.g. `dec20`). The branch `autoresearch/search-<tag>` must not already exist.
2. **Create the branch**: `git checkout -b autoresearch/search-<tag>` from current `main`.
3. **Read the in-scope files** for full context:
   - `README.md` and `docs/12-autoresearch-plan.md` for context.
   - `src/modules/catalog/ranker.config.ts`: weights and parameters. **You edit this.**
   - `src/modules/catalog/ranker.ts`: the hybrid query builder. **You may edit this.**
   - `evals/search/eval-search.ts`, `evals/search/queries.jsonl`: the frozen evaluator and labeled queries. **Do not modify.**
4. **Verify data exists**: `pnpm eval:search:check` confirms the frozen eval DB snapshot is loaded. If not, tell the human to run `pnpm eval:search:prepare`.
5. **Initialize results**: create `autoresearch/search-relevance/results.tsv` with just the header row.
6. **Confirm and go.**

## Experimentation

Each experiment runs on CPU against the frozen eval database. Launch it with:

```
pnpm eval:search > run.log 2>&1
```

It takes at most **90 seconds**. If it exceeds 3 minutes, kill it and treat it as a crash.

**What you CAN do:**
- Change ranking weights, normalization, candidate pool sizes, the blending formula (linear, reciprocal-rank fusion, etc.), query rewriting (synonyms, Bangla/English transliteration rules, stemming config), and boosts (stock, rating, popularity) in `ranker.config.ts` and `ranker.ts`.

**What you CANNOT do:**
- Modify anything under `evals/`, the seed or snapshot data, or this file.
- Install packages or add dependencies.
- Change database schema or indexes (that is a human decision).
- Special-case specific query strings from the eval set (that is overfitting and is forbidden).

**The goal: get the highest `ndcg@10`.**

**Simplicity criterion:** all else being equal, simpler is better. A +0.002 gain that adds 30 lines of special cases is not worth it. Removing a boost with equal or better NDCG is a win.

**The first run** must always be the baseline: run the evaluator on the code as-is.

## Output format

```
---
ndcg@10:      0.612000
mrr:          0.701000
recall@20:    0.840000
p95_query_ms: 42.1
queries:      48
```

Extract the key metric with `grep "^ndcg@10:\|^p95_query_ms:" run.log`.

## Logging results

Append to `autoresearch/search-relevance/results.tsv` (tab-separated, never commas). Do not commit this file during the run.

```
commit	metric	secondary	status	description
```

1. Short commit hash (7 chars)
2. ndcg@10 (`0.000000` for crashes)
3. p95_query_ms (`0.0` for crashes)
4. `keep`, `discard` or `crash`
5. Short description of what you tried

## The experiment loop

LOOP FOREVER:

1. Check git state.
2. Edit `ranker.config.ts` / `ranker.ts` with one experimental idea.
3. `git commit -am "exp: <idea>"`
4. `pnpm eval:search > run.log 2>&1`
5. `grep "^ndcg@10:\|^p95_query_ms:" run.log`. If empty, it crashed: `tail -n 50 run.log`, fix trivial bugs, otherwise log a crash and move on.
6. `p95_query_ms` must stay under 150. A higher value is a discard even if NDCG improved.
7. Log to the TSV.
8. If ndcg@10 improved, keep the commit (advance). If equal or worse, `git reset --hard HEAD~1`.

**NEVER STOP** once the loop has begun. Do not ask whether to continue. If you run out of ideas, re-read the ranker, try reciprocal-rank fusion vs linear blending, tune candidate pool sizes, combine near-misses, or try removing things.

## End of run (only when the human interrupts)

Run `pnpm eval:search --heldout` on the final commit and report both numbers. Then use the `autoresearch-loop` skill's summarize step.
