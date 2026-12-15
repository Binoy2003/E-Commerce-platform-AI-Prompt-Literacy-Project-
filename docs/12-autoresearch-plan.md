# 12 — Autoresearch Plan (adapting Karpathy's `autoresearch`)

## 1. What `autoresearch` is

[karpathy/autoresearch](https://github.com/karpathy/autoresearch) (MIT, March 2026) lets an AI agent run research autonomously overnight:

| Piece | Original repo | Role |
|---|---|---|
| `program.md` | Instructions for the agent, **written and iterated by the human** | "The research org code" |
| `train.py` | **The single file the agent edits** | Search space |
| `prepare.py` | Fixed data, tokenizer and **evaluation**, never modified | Ground truth |
| Fixed budget | Every run trains for exactly 5 minutes | Makes runs comparable |
| One metric | `val_bpb` (lower is better) | Objective |
| Loop | edit → commit → run → measure → **keep** (advance branch) or **discard** (`git reset`) → log to `results.tsv` → repeat, never stopping | Hill-climbing over code |
| Simplicity criterion | A tiny gain that adds ugly complexity is not worth it; deleting code at equal performance is a win | Keeps code clean |

Its README says it requires a **single NVIDIA GPU**. Our laptop (AMD Ryzen 5 PRO 4650U, integrated Radeon, ~7 GB RAM) has none.

## 2. Our adaptation: three CPU-friendly tracks

We keep Karpathy's method exactly (one editable surface, frozen evaluator, fixed budget, one scalar metric, keep/discard, TSV log, `program.md`) and apply it to web-commerce problems that have objective metrics.

```mermaid
flowchart LR
    H["Human edits program.md"] --> A["Agent reads program.md + in-scope files"]
    A --> E["Edit the ONE allowed file"]
    E --> C["git commit"]
    C --> R["Run frozen evaluator (fixed budget)"]
    R --> M{"Metric improved<br/>(and simplicity OK)?"}
    M -->|yes| K["KEEP: advance branch"]
    M -->|no| D["DISCARD: git reset --hard"]
    K --> L["Append row to results.tsv"]
    D --> L
    L --> E
```

| Track | Editable surface | Frozen evaluator | Metric (direction) | Budget per run | Runs/hour (est.) |
|---|---|---|---|---|---|
| **A. `search-relevance`** | `src/modules/catalog/ranker.config.ts` (+ `ranker.ts` query builder) | `evals/search/eval-search.ts` on 60 labeled queries against a frozen seed DB snapshot | **NDCG@10 ↑** | 90 s | ~30 |
| **B. `concierge-prompt`** | `src/modules/concierge/system-prompt.md` + `tools.config.ts` (descriptions, ordering, limits) | `evals/concierge/eval-concierge.ts` (30 scenarios, deterministic checks + fixed judge model and rubric) | **concierge_score ↑** (pass % × 100 − 5 × hallucinations), with a cost cap | 5 min | ~10 |
| **C. `storefront-perf`** | A whitelist: `src/app/[locale]/(store)/page.tsx`, `src/app/[locale]/(store)/p/[slug]/page.tsx`, `next.config.ts` | `benchmarks/lighthouse/run-median.ts` (production build, 3 runs, median, mobile profile) | **perf_score ↑** (tie-break: LCP ↓) | ~6 min (build + 3 runs) | ~8 |

Guardrails shared by all tracks:
- Never modify `evals/`, `benchmarks/`, seed data or `program.md` (only the human edits `program.md`).
- No new dependencies.
- All unit tests must still pass (`pnpm test --run`); a failing test counts as a **crash**.
- Track B: spend per run is capped (for example, ≤ \$0.50 or a token limit). The loop stops when the daily budget is hit, the one exception to "never stop".
- Each track runs on its own branch: `autoresearch/<track>-<tag>` (e.g. `autoresearch/search-dec20`).
- **Anti-overfitting:** each eval set has a held-out split (20 %) that the agent never sees. Kept changes are re-validated on the held-out split at the end of a run and reported separately.

## 3. Files

```
autoresearch/
├── README.md                      # how to start a run (human guide)
├── search-relevance/program.md    # agent instructions, track A
├── concierge-prompt/program.md    # agent instructions, track B
├── storefront-perf/program.md     # agent instructions, track C
└── <track>/results.tsv            # created at run start (untracked during the run, summarized after)
```

`results.tsv` format (tab-separated, same as the original plus a `heldout` column):

```
commit	metric	secondary	status	description
a1b2c3d	0.6120	-	keep	baseline
b2c3d4e	0.6475	-	keep	raise vector_sim weight 0.30→0.45
c3d4e5f	0.6390	-	discard	add recency boost
```

## 4. How a run is started

1. Phase 5 prerequisites: the evaluators exist and run green; the baseline is recorded.
2. `git checkout -b autoresearch/search-<tag>`
3. Open a new agent session in the repo and prompt:
   > "Read `autoresearch/search-relevance/program.md` and let's kick off a new experiment. Do the setup first."
4. Let it run (overnight for track A/C; budget-capped for B).
5. Next morning: use the `autoresearch-loop` skill's *summarize* step to produce `docs/benchmarks/autoresearch-<track>-<tag>.md` with a progress chart (metric vs experiment number, as in Karpathy's `progress.png`), the kept changes and held-out results.
6. Open a PR from the run branch → review the diff → merge.

**Faculty visibility:** the session transcript of every run is exported to `prompts/sessions/`, and the `results.tsv` plus progress chart appear on `/how-we-built-it`.

## 5. Optional appendix: the original on a free GPU

To show the original tool itself, clone `karpathy/autoresearch` (or the small-compute guidance in its README: TinyStories dataset, smaller `vocab_size`, `MAX_SEQ_LEN`, `DEPTH`) into a **Kaggle or Colab GPU notebook**, run ~10 experiments, and include the `results.tsv` as an appendix. This is optional and outside the product's critical path.

## 6. Also "auto research" in the research sense

Separately from Karpathy's loop, market and competitor research is automated with Firecrawl skills (`firecrawl-market-research`, `firecrawl-competitive-intel`, `firecrawl-deep-research`) and re-run before the final report. See [15](./15-ai-workflow-and-skills.md).
