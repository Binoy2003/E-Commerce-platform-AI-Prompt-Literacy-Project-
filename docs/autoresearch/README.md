# autoresearch (Haat edition)

Autonomous, overnight optimization loops for Haat, adapted from [karpathy/autoresearch](https://github.com/karpathy/autoresearch) (MIT).
Full rationale: [docs/12-autoresearch-plan.md](../plan/12-autoresearch-plan.md).

> **Status:** planned. The evaluators these programs depend on (`evals/`, `benchmarks/`) are built in Phases 4–5. Do not start a run until `pnpm eval:<track>` works on `main`.

## Tracks

| Track | Program | Metric | Budget/run |
|---|---|---|---|
| A | [search-relevance/program.md](./search-relevance/program.md) | NDCG@10 ↑ | 90 s |
| B | [concierge-prompt/program.md](./concierge-prompt/program.md) | concierge_score ↑ | 5 min, cost-capped |
| C | [storefront-perf/program.md](./storefront-perf/program.md) | Lighthouse perf score ↑ | ~6 min |

## Human quick start

```bash
git checkout main && git pull
pnpm install
pnpm eval:search          # must succeed and print "ndcg@10: <value>"
# then open an agent session in the repo root and say:
#   "Read autoresearch/search-relevance/program.md and let's kick off a new experiment. Do the setup first."
```

The human's job is to improve the `program.md` files over time. The agent's job is to improve the code.
