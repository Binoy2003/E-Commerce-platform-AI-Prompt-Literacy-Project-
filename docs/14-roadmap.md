# 14 — Roadmap & Milestones

> [!IMPORTANT]
> The submission deadline is not known yet. The plan below assumes **about 6 weeks** of part-time work. Once you confirm the deadline, the phases will be compressed or expanded. Phases are ordered so that the **required features are done first** and the "wow" features never put them at risk.

## 1. Phases

| Phase | Duration (est.) | Goal | Key deliverables | Exit criteria |
|---|---|---|---|---|
| **0. Planning** ✅ | Day 0 | Full plan | This `docs/` set, AGENTS.md, skills, prompts log | Plan approved by you |
| **1. Foundation** | Week 1 | Skeleton you can deploy | Next.js app, Tailwind + shadcn with [`BRAND_ASSETS.md`](../BRAND_ASSETS.md) tokens, i18n, BD geo data, Supabase project, Drizzle schema + migrations + seed, auth (FR-AUTH-01..04, 06), CI, Vercel deploy, Sentry | Login works on production URL; CI green; Lighthouse ≥ 90 |
| **1.5 Visual Demo Gate** | End of Week 1 | **Human design sign-off BEFORE full frontend** | Research-backed sample Gemini stills + Google Flow hero/maker video loops + interactive clickable **Storefront Visual Demo** (Hero, Lookbook, Product Cards, PDP Preview, Concierge Preview, en/bn, light/dark) | **Human explicitly approves the Demo** ("looks like a real human website, proceed") before Phase 2 full frontend begins |
| **2. Core commerce** | Weeks 2–3 | All shopping flows | Catalog + filters + keyword search (FR-CAT-01..03, 05), PDP, cart (FR-CART-*), checkout with Stripe + SSLCommerz + COD (FR-PAY-*), orders + timeline (FR-ORD-01..02), reviews, wishlist | E2E journeys 1–2 pass |
| **3. Messaging & seller** | Week 3–4 | Two-sided marketplace | Seller onboarding and dashboard (FR-AUTH-05, FR-PM-01..04), real-time messaging (FR-MSG-01..03, 05), live order status (FR-ORD-03), coupons, seller analytics, admin console | E2E journeys 3, 5, 7 pass; **all 7 required FRs complete** |
| **4. Headline feature** | Weeks 4–5 | The "smash" | Embeddings + hybrid search (FR-CAT-04), visual search (XF-02), Concierge with tools and generative UI (XF-01), human handoff (FR-MSG-04), AI listing (FR-PM-05), agent API + manifest + `llms.txt` + demo agent (XF-03), eval harnesses | E2E journeys 4, 6, 8 pass; Concierge eval ≥ 75 % (pre-autoresearch) |
| **5. Autoresearch & benchmarks** | Week 5–6 | Prove it | Run tracks A, B, C; competitor benchmark; k6 load and scale tests; security scans; `/how-we-built-it` page; benchmark REPORT.md | All NFR targets met or gaps documented; ≥ 1 overnight run per track |
| **6. Polish & submit** | Week 6 | Win | Motion polish, empty states, PWA, 3D viewer (if time), demo data curation, README final, demo video, slides, final session export | Submission checklist (below) complete |

```mermaid
flowchart LR
    W0["Day 0<br/>Planning"] --> W1["Week 1<br/>Foundation"]
    W1 --> W2["Weeks 2–3<br/>Core commerce"]
    W2 --> W3["Weeks 3–4<br/>Messaging + Seller"]
    W3 --> W4["Weeks 4–5<br/>Concierge + Agent API"]
    W4 --> W5["Weeks 5–6<br/>Autoresearch + Benchmarks"]
    W5 --> W6["Week 6<br/>Polish + Submit"]
```

## 2. Scope-cut ladder (if time runs short, cut from the top)

1. XF-13 3D/AR viewer
2. XF-11 PWA push notifications
3. Track C (storefront-perf autoresearch); do manual performance tuning instead
4. SSLCommerz (keep Stripe + COD)
5. XF-08 seller analytics charts (keep simple counts)
6. **Never cut:** the 7 required FRs, Concierge core, prompt logging, benchmarks B1/B5/B7/B8

## 3. Definition of done (per feature)

- [ ] Requirement IDs referenced in the PR
- [ ] Unit and integration tests; e2e updated if it is a journey
- [ ] Passes the `design-review` checklist (light/dark, en/bn, mobile)
- [ ] Lighthouse and axe budgets pass in CI
- [ ] Docs updated (ADR if the decision changed)
- [ ] Prompt log entries written for the session(s) that produced it

## 4. Final submission checklist

- [ ] GitHub repo public (or shared with faculty), with a clean commit history
- [ ] README: overview, screenshots/GIF, **setup instructions**, **headline feature description**, architecture diagram, benchmarks summary, link to the live demo
- [ ] `prompts/PROMPTS_LOG.md` complete; all sessions exported to `prompts/sessions/`
- [ ] `docs/benchmarks/REPORT.md` with baseline vs final vs competitors
- [ ] Autoresearch summaries with progress charts
- [ ] Demo video (2–3 min) and slides
- [ ] Test accounts for judges (customer, seller, admin) documented in README
- [ ] All secrets rotated / test mode only
