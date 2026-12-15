# GitHub Copilot Repository Instructions (Haat)

Before making any suggestion or edit in this repository:

1. Read `BOOT.md`, `AGENTS.md`, `HANDOFF.md`, and `TODO.md`.
2. Follow the architecture and specs in `docs/` (`docs/05-architecture.md`, `docs/06-data-model.md`, `docs/09-design-system.md`, `docs/17-multi-agent-orchestration.md`).
3. Enforce TypeScript strict mode, Zod validation, Supabase RLS on every table, design tokens only (no hard-coded hex colors), and bilingual Bangla/English support.
4. Never commit secrets (`.env*` or API keys) and always include requirement IDs (`FR-*`, `NFR-*`, `XF-*`) in commit messages.
5. Specialist agent roles and prompt contracts are documented in `agents/README.md`.
