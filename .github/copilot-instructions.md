# GitHub Copilot Repository Instructions (Haat)

1. All Markdown documentation lives in `docs/`; all application code, scripts, and deployment files live in `app/` (never put `.md` files inside `app/`).
2. Read `AGENTS.md`, `docs/trackers/BOOT.md`, `docs/trackers/BRAND_ASSETS.md`, `docs/trackers/HANDOFF.md`, `docs/trackers/REMAINING.md`, and `docs/trackers/LESSONS_LEARNED.md`.
3. Follow `docs/plan/05-architecture.md`, `docs/plan/06-data-model.md`, `docs/plan/10-tech-stack-and-adrs.md` (`ADR-008`), and `docs/plan/18-guardrails-and-cybersecurity.md`.
4. Enforce TypeScript strict mode, Zod validation, Postgres RLS (`db.asUser()` + column guards), `BRAND_ASSETS.md` CSS tokens (zero generic AI design), and Bangladesh market standards (`docs/plan/21-bangladesh-market-spec.md`).
5. Never commit `.env*` or raw keys; reference requirement IDs (`FR-*`, `NFR-*`, `XF-*`) in commits.
