# autoresearch: storefront-perf

This is an experiment to have the AI agent make Haat's key storefront pages faster.
Adapted from karpathy/autoresearch `program.md`.

## Setup

1. **Run tag**: e.g. `dec22`. Branch `autoresearch/perf-<tag>` must not exist.
2. `git checkout -b autoresearch/perf-<tag>` from `main`.
3. **Read in-scope files**:
   - `docs/05-architecture.md` §6 (caching and performance strategy) and `docs/09-design-system.md` (do not break the design).
   - **Editable whitelist (only these):**
     - `src/app/[locale]/(store)/page.tsx` (home)
     - `src/app/[locale]/(store)/p/[slug]/page.tsx` (product page)
     - `next.config.ts`
   - **Frozen:** `benchmarks/lighthouse/*`, `tests/visual/*` (visual regression snapshots), everything else.
4. **Verify**: `pnpm bench:perf:check` (Chrome available, port free, seed DB loaded).
5. Create `autoresearch/storefront-perf/results.tsv` with the header row.
6. **Confirm and go.**

## Experimentation

```
pnpm bench:perf > run.log 2>&1
```

This runs `next build`, `next start`, then Lighthouse (mobile, simulated 4G) **3 times** on `/en` and `/en/p/<fixed-slug>`, reporting the median. Budget is about 6 minutes; kill after 12 minutes and treat it as a crash.

**What you CAN do:** change rendering strategy (static, ISR, streaming), Suspense boundaries, image `sizes` and `priority`, what is server-rendered vs lazily client-rendered, `next.config.ts` image formats and experimental flags, and preloading.

**What you CANNOT do:**
- Edit files outside the whitelist, add dependencies, or edit benchmarks.
- Remove visible content, features or images to gain score. **Visual regression must pass**: `pnpm test:visual` runs inside `bench:perf`, and failure counts as a crash.
- Break accessibility: if the a11y score drops below 95, discard.

**Goal: highest `perf_score`** (mean of the two pages' median Lighthouse performance scores). Tie-break: lower `lcp_ms`.

**Simplicity criterion:** as in the original. Prefer deleting code over adding it.

**First run = baseline.**

## Output format

```
---
perf_score:  0.91
lcp_ms:      1840
tbt_ms:      60
cls:         0.01
a11y:        0.98
visual_ok:   true
```

`grep "^perf_score:\|^lcp_ms:\|^a11y:\|^visual_ok:" run.log`

## Logging

`results.tsv`: `commit	metric	secondary	status	description`, where secondary = `lcp_ms`.

## Loop

LOOP FOREVER (until interrupted): edit one idea → commit → run → grep → keep if `perf_score` improved (or equal with LCP ≥ 50 ms better) and `visual_ok` and `a11y ≥ 0.95` → otherwise `git reset --hard HEAD~1` → log.

Lighthouse is noisy. Treat changes smaller than 0.01 in `perf_score` as "equal" and use the LCP tie-break.

**NEVER STOP** to ask for permission. If stuck, profile with the Lighthouse JSON in `benchmarks/lighthouse/out/` and target the largest opportunity.
