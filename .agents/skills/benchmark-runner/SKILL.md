---
name: benchmark-runner
description: Use when measuring Haat's performance, Core Web Vitals, accessibility, load/latency, bundle size, security headers, search relevance, Concierge quality, or when comparing Haat against competitor sites (Daraz, Aarong, Etsy, Shopify demo). Ensures benchmarks are reproducible and recorded against baselines.
---

# benchmark-runner

Benchmark definitions B1–B11 and targets live in `docs/11-benchmarking-plan.md`. This skill is the procedure.

## Rules

1. **Reproducible or it didn't happen.** Every number must come from a committed script with raw output saved under `docs/benchmarks/<YYYY-MM-DD>/`.
2. **Record the environment** with every run: commit hash, date and time, machine (or "GitHub Actions ubuntu-latest"), Node version, Lighthouse version, network profile, dataset size.
3. **Baseline first.** If `docs/benchmarks/BASELINES.md` has no entry for a benchmark, this run *is* the baseline: record it there.
4. **Median of N.** Lighthouse: 5 runs (3 inside autoresearch). k6: report p50, p95 and p99 plus error rate.
5. **Our systems only** for load (k6) and security (ZAP) tests. Competitor sites get only public, rate-limited PageSpeed Insights or Lighthouse runs on a handful of public pages.
6. Close heavy apps before local Lighthouse runs (the laptop has ~7 GB RAM), or run in CI.

## Commands (available after Phase 1–5 scaffolding)

| Benchmark | Command |
|---|---|
| B1 Lighthouse (local, budgets) | `pnpm bench:lighthouse` |
| B3/B4 Load and scale | `pnpm bench:k6 -- --vus 100` / `pnpm seed:scale && pnpm bench:k6` |
| B5 Accessibility | `pnpm test:e2e --grep @a11y` |
| B7 Search relevance | `pnpm eval:search` |
| B8 Concierge | `pnpm eval:concierge` |
| B9 Visual search | `pnpm eval:visual` |
| B10 Bundle size | `pnpm analyze` |
| Competitors | `pnpm bench:competitors` (needs `PSI_API_KEY`) |
| Report | `pnpm bench:report` → `docs/benchmarks/REPORT.md` |

## Output

Update `docs/benchmarks/REPORT.md` with a table of baseline, current, delta and target ✅/❌, and competitor columns where applicable. Note any target that was missed, with a reason and a next step. Never hide a miss.
