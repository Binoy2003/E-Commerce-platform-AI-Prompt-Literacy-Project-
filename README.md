# Haat (হাট) — The Bangladesh Marketplace That Shops With You

> **Haat** is a full-stack, multi-vendor e-commerce platform built specifically for the **Bangladesh market** — combining calm, human-crafted Bangladeshi editorial design (*Aarong × Aranya*), **Haat Concierge** (Bangla/Banglish/English voice & visual AI shopping agent), **5 zero-GPU mind-bending features** (AI Virtual Dress Trial, AI *Dor-Dam* Bargain Negotiator, Bangla Voice Shopping, 60fps Dhaka Room Visualizer, South Asian Smart Fit), an **Agent-Ready Storefront** (`/.well-known/ucp`, `/api/agent/v1`), and **100% pull-and-run Docker portability** on **\$0 free-tier cloud**.

**Course:** AI Prompt Literacy, Fall 2026 · **Brief:** [E-Commerce_Platform_Project_Proposal-v2.md](./docs/proposal/E-Commerce_Platform_Project_Proposal-v2.md) (original [PDF](./E-Commerce_Platform_Project_Proposal-v2.pdf))
**Status:** 🟢 Phase 1.5+ — Live Full-Stack Storefront, 108+ Seeded Products, Multi-Role RBAC & Docker Stack Ready

---

## Run in Docker (One Command)

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker Engine + Compose v2). No Node.js, pnpm, or local Postgres install required.

```bash
git clone https://github.com/SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-.git haat && cd haat && docker compose up -d --build
```

Already inside the repo? Run:

```bash
docker compose up -d --build
```

Then open **`http://localhost:3000/en`** (English) or **`http://localhost:3000/bn`** (বাংলা) in your browser.

- **Zero-config startup:** Automatically starts PostgreSQL 16 (`pgvector/pgvector:pg16`), runs all database migrations, seeds **108 artisan products** with variants and demo role accounts, and launches the production Next.js server.
- **Custom port** (if `3000` is busy): `PORT=3005 docker compose up -d --build` (then open `http://localhost:3005/en`).
- **Prebuilt GHCR image** (skip local build): `docker compose -f docker-compose.ghcr.yml up -d`
- **Optional live AI/payment keys:** `docker compose --env-file .env.local up -d --build` (without keys, offline sandbox adapters work out of the box).
- **Stop / Reset:** `docker compose down` (add `-v` to wipe & re-seed the database) · **Logs:** `docker compose logs -f app`

---

## Clean Repository Separation (`docs/` vs `app/`)

| Folder | What Lives Here |
|---|---|
| **[`docs/`](./docs/README.md)** | **ALL Markdown documentation** — 24 planning specs (`plan/`), live trackers & brand/learning bibles (`trackers/`), 12 specialist AI agents (`agents/`), faculty prompts & sessions (`prompts/`), Karpathy autoresearch tracks (`autoresearch/`), cybersecurity specs (`security/`), and Adversarial Council verdicts (`decisions/`) |
| **`app/`** | **ALL coding, scripts & deployment files** — Next.js App Router source (Phase 1+), `Dockerfile`, `Dockerfile.allinone`, `.env.example`, `vercel.json`, `render.yaml`, and `app/scripts/` (zero `.md` files inside `app/`) |
| Root (minimal) | Only tool-required auto-discovery files (`README.md`, `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`), `docker-compose.yml`, `docker-compose.ghcr.yml`, `.gitignore`, original PDF, and hidden tool folders (`.agents/`, `.githooks/`, `.github/`) |

---

## Quick Links

- **Cold-Start & Continuity:** [BOOT.md](./docs/trackers/BOOT.md) · [HANDOFF.md](./docs/trackers/HANDOFF.md) · [REMAINING.md](./docs/trackers/REMAINING.md) · [TODO.md](./docs/trackers/TODO.md) · [STATUS.md](./docs/trackers/STATUS.md) · [LESSONS_LEARNED.md](./docs/trackers/LESSONS_LEARNED.md)
- **Design & Brand Bible:** [BRAND_ASSETS.md](./docs/trackers/BRAND_ASSETS.md) · [Visual Media Research (Gemini & Flow)](./docs/plan/22-visual-media-market-research.md)
- **Specialist AI Team:** [12 Agents Roster](./docs/agents/README.md) · [Council Verdict DEC-001](./docs/decisions/DEC-001-plan-eval-and-docker-portability.md)
- **Faculty AI Process Audit:** [Verbatim Prompts Log](./docs/prompts/PROMPTS_LOG.md) · [Exported AI Sessions](./docs/prompts/README.md) · [Autoresearch Tracks](./docs/autoresearch/README.md)
- **Security & \$0 Deployment:** [SECURITY.md](./docs/trackers/SECURITY.md) · [Guardrails & Cybersecurity](./docs/plan/18-guardrails-and-cybersecurity.md) · [Free-Tier Deployment](./docs/plan/19-free-tier-deployment.md) · [Docker & GHCR Guide](./docs/plan/23-plan-evaluation-and-docker-guide.md)

---

## Complete 26-Document Planning Suite (`docs/plan/`)

| # | Document | Focus |
|---|---|---|
| 01 | [Vision & Concept](./docs/plan/01-vision-and-concept.md) | Problem, audience, positioning, personas, demo metrics |
| 02 | [Market Research](./docs/plan/02-market-research.md) | 2026 agentic commerce, competitors, industry benchmarks |
| 03 | [Requirements & Backlog](./docs/plan/03-requirements.md) | Required FR/NFR traceability + `XF-01`–`XF-21` MoSCoW priorities |
| 04 | [Headline Feature](./docs/plan/04-headline-feature.md) | Haat Concierge + Agent-Ready Storefront deep spec |
| 05 | [System Architecture](./docs/plan/05-architecture.md) | C4 diagrams, request flows, deployment, caching |
| 06 | [Data Model](./docs/plan/06-data-model.md) | ERD, integer `*_paisa` schema, RLS, column guards, seed plan |
| 07 | [API Design](./docs/plan/07-api-design.md) | Server actions, webhooks, `/api/agent/v1`, Concierge tools |
| 08 | [Sitemap & IA](./docs/plan/08-sitemap-and-ia.md) | Routes, user flows, URL/SEO conventions |
| 09 | [Design System](./docs/plan/09-design-system.md) | Modern Haat UI tokens, typography, motion, components |
| 10 | [Tech Stack & ADRs](./docs/plan/10-tech-stack-and-adrs.md) | Stack choices + `ADR-001`–`ADR-008` |
| 11 | [Benchmarking Plan](./docs/plan/11-benchmarking-plan.md) | `B1–B11` metrics, Daraz/Aarong/Etsy comparison protocol |
| 12 | [Autoresearch Plan](./docs/plan/12-autoresearch-plan.md) | Karpathy `autoresearch` adapted for 3 CPU-friendly tracks |
| 13 | [Testing, Security & Reliability](./docs/plan/13-testing-security-reliability.md) | Test pyramid, OWASP, backups, CI |
| 14 | [Roadmap & Milestones](./docs/plan/14-roadmap.md) | Phases 0–6 + mandatory Phase 1.5 Pre-Frontend Visual Demo Gate |
| 15 | [AI Workflow, Skills & Tools](./docs/plan/15-ai-workflow-and-skills.md) | 7 workspace skills, 7 hooks, plugins, MCP servers |
| 16 | [Risks & Open Decisions](./docs/plan/16-risks-and-open-decisions.md) | Decisions `D1–D11`, risk register |
| 17 | [Multi-Agent Orchestration](./docs/plan/17-multi-agent-orchestration.md) | Gemini Neon orchestrator, tiering, clean-session QA/bug/feature scouts, council |
| 18 | [Guardrails & Cybersecurity](./docs/plan/18-guardrails-and-cybersecurity.md) | 4-layer guardrails (`G-*`) + 11-suite free security test plan (`SEC-01..11`) |
| 19 | [Free-Tier-Only Deployment](./docs/plan/19-free-tier-deployment.md) | \$0 stack (Vercel Hobby, Supabase Free Postgres, Gemini Free, GH Actions) |
| 20 | [Master Website Test Cases](./docs/plan/20-master-test-cases.md) | 20-year Senior QA suite: 131 `TC-*` cases + 23 `RT-*` + 10 `FIN-*` + RLS matrix |
| 21 | [Bangladesh Market Spec](./docs/plan/21-bangladesh-market-spec.md) | BDT (`৳`), COD + SSLCommerz, 64 districts, Banglish search, Eid/Boishakh |
| 22 | [Visual Media Research](./docs/plan/22-visual-media-market-research.md) | Real BD editorial research + Gemini photo / Google Flow (Veo) video pipeline |
| 23 | [Plan Eval & Docker Guide](./docs/plan/23-plan-evaluation-and-docker-guide.md) | Council audit fixes + one-command `docker compose up` & `ghcr.io/shtasin/haat-demo:latest` |
| 24 | [Mind-Bending 2026 Features](./docs/plan/24-mind-bending-features-research.md) | Zero-GPU / \$0 free-cloud AI Dress Trial, *Dor-Dam*, Voice, Dhaka Room Visualizer, Smart Fit |
| 25 | [Commercial API Platform & Monetization](./docs/plan/25-api-monetization-platform.md) | Sellable BD Commerce & AI APIs (`/api/v1/*`), BDT/USD plans, Scalar OpenAPI docs, `/developers/dashboard`, Postgres metering & anti-SSRF signed webhooks |
| 26 | [Production Performance & Visual Craft](./docs/plan/26-production-performance-and-visual-craft.md) | CI-enforced Lighthouse budgets (`app/lighthouserc.json`), ≤ 120 KB JS, GPU-only 60fps micro-interactions, View Transitions, zero-FOUC dark mode, museum-grade BD editorial craft |
---

## 🤝 Contributing

Contributions are welcome!

If you find any bugs, documentation issues, or have
ideas for improvements, feel free to open an issue
or submit a pull request.

Please make sure your changes are clear and useful
to the project.
