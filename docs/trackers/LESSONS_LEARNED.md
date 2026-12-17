# LESSONS_LEARNED.md — AI Mistake Log & Continuous Learning Memory

> **MANDATORY FOR EVERY AI AGENT & MODEL:** Read this file before starting work (injected automatically on `SessionStart` by [`.agents/hooks/session-start.py`](../../.agents/hooks/session-start.py)).
> **Core Rule:** Whenever ANY bug, failed build, hook glitch, security flaw, doc contradiction, failed deployment, or rejected PR happens, **append a new `L-NNN` entry here immediately** so **zero future AI agents or models ever repeat the same mistake**. Never delete old entries.

---

## Entry Template

```markdown
### L-<NNN> · <YYYY-MM-DD> · Phase <N> · Category: <Architecture | Security | Docker | UX | Hooks | Docs | Tooling | AI>
- **What went wrong:** <exact concrete failure or bug observed>
- **Root cause:** <why it happened>
- **Fix applied:** <commit / file link that fixed it>
- **Never-again rule (for all AI agents):** <concrete verifiable check or rule to prevent recurrence>
```

---

## Recorded Lessons (Session 1 — Phase 0 Planning & Adversarial Council Audit)

### L-001 · 2026-12-15 · Phase 0 · Category: Tooling
- **What went wrong:** Using a generic, non-unique `Target` (`**Outcome:** _pending_`) in `edit_file` on `prompts/PROMPTS_LOG.md` triggered 2 replacements and duplicated entries `P-011`–`P-013`.
- **Root cause:** `edit_file` replaces *every* exact match of `Target`; short generic strings can match multiple lines in append-only logs.
- **Fix applied:** Inspected `prompts/PROMPTS_LOG.md` immediately upon seeing `Made 2 replacements`, removed the duplicate block, and verified unique entry count (`P-001`..`P-013`) via script.
- **Never-again rule (for all AI agents):** Always anchor `edit_file` targets with ≥ 3 unique surrounding lines (or unique placeholders like `_pending_P014_`), and ALWAYS verify `Made 1 replacement` in tool output.

### L-002 · 2026-12-15 · Phase 0 · Category: Hooks
- **What went wrong:** `.agents/hooks/stop-checkpoint.py` interrupted and blocked the orchestrator turn while yielding to wait for the 4 running Adversarial Council background sub-agents.
- **Root cause:** The Stop hook only checked `terminationReason == "NO_TOOL_CALL"` and ignored `"fullyIdle": false` from the Antigravity hook stdin payload.
- **Fix applied:** Added `if reason == "NO_TOOL_CALL" and not fully_idle: return stop` in [`.agents/hooks/stop-checkpoint.py`](../../.agents/hooks/stop-checkpoint.py) (`d848eca`).
- **Never-again rule (for all AI agents):** Every `Stop` hook MUST check `fullyIdle` before enforcing end-of-turn guards so active sub-agents or background tasks are never interrupted.

### L-003 · 2026-12-15 · Phase 0 · Category: Docs
- **What went wrong:** Copying root `HANDOFF.md` verbatim into `docs/handoffs/2026-12-15_173c116f.md` left 6 broken relative links (`./STATUS.md` instead of `../../STATUS.md`).
- **Root cause:** Root-relative links break when moved two directory levels deeper without rewriting `./` → `../../`.
- **Fix applied:** Rewrote relative paths in the archived snapshot, updated [`.agents/skills/session-handoff/SKILL.md`](../../.agents/skills/session-handoff/SKILL.md), and added automated link checking in [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml).
- **Never-again rule (for all AI agents):** Run the Markdown internal link checker after archiving or moving any `.md` file; 0 broken internal links is mandatory before commit.

### L-004 · 2026-12-15 · Phase 0 · Category: Docs
- **What went wrong:** Cross-document drift crept in across rapid updates: `REMAINING.md` (`P1-02`) kept old hex colors (`#1E3A8A`/`#C2410C`/`#F59E0B`) after `BRAND_ASSETS.md` changed them to `#1B365D`/`#B84A27`/`#D98A16`; `docs/14-roadmap.md` cut ladder still listed locked `Must` SSLCommerz; `docs/07` used `shipping: 80` while `docs/21` locked `৳70` in integer `*_paisa`.
- **Root cause:** Updating canonical values in one document without grepping for old references across sibling planning docs.
- **Fix applied:** Caught by the 4-seat Adversarial Council (`DEC-001`) and reconciled across `docs/06`, `docs/09`, `docs/14`, and `REMAINING.md` (`d848eca`).
- **Never-again rule (for all AI agents):** Whenever changing a brand hex token, currency unit, requirement priority, or schema column name, immediately run `grep -rn "<old_value>"` across the whole repo and update every stale mention in the same commit.

### L-005 · 2026-12-15 · Phase 0 · Category: Docker / Architecture
- **What went wrong:** First `Dockerfile` ran `pnpm build` without `SKIP_ENV_VALIDATION=1`, used unpinned `pnpm@latest`, lacked HTTP security headers (only in `vercel.json`), baked `NEXT_PUBLIC_*` at build time, and coupled Auth/Realtime tightly to cloud Supabase — meaning a pulled Docker image failed with `503` without 6 external SaaS accounts.
- **Root cause:** Designing for Vercel + Supabase Cloud first and treating Docker as an afterthought.
- **Fix applied:** Adopted **ADR-008** (`DEC-001`, [`docs/10-tech-stack-and-adrs.md`](../plan/10-tech-stack-and-adrs.md)): unified Postgres 16 + Auth.js v5 + cursor-poll realtime + pinned `Dockerfile` + `Dockerfile.allinone` (`:demo`) + `docker-compose.yml` + `docker-compose.ghcr.yml` + fail-closed `HAAT_DEMO_MODE=isolated` guard (`d848eca`).
- **Never-again rule (for all AI agents):** Never pin a runtime feature exclusively to a cloud vendor or `vercel.json`; every new feature MUST run identically under `docker compose up` (zero external keys) AND Vercel + Supabase Free Postgres, with runtime config passed by Server Components rather than baked build strings.

### L-006 · 2026-12-15 · Phase 0 · Category: Security
- **What went wrong:** Initial schema relied solely on row-level Postgres RLS to block users from editing `profiles.role` or `sellers.status`, exposed `payments.raw`, omitted `stock_reservations.expires_at` & `admin_audit_logs`, and didn't guard `SET LOCAL ROLE` inside explicit transactions for Supabase Transaction Pooler (`:6543`).
- **Root cause:** Postgres RLS filters *rows*, not *columns*, and PgBouncer transaction pooling reuses connections across requests if `SET LOCAL` runs outside `BEGIN…COMMIT`.
- **Fix applied:** Updated [`docs/06-data-model.md`](../plan/06-data-model.md) and **ADR-008** to mandate column-level `REVOKE UPDATE (role)` / `BEFORE UPDATE` triggers, `payments_public` view, `haat_anon` read pool + lint-enforced transactional `db.asUser(session, tx)`, and `RT-21` Markdown `javascript:`/`data:` URI XSS red-team test (`d848eca`).
- **Never-again rule (for all AI agents):** Never rely on row-level RLS alone for sensitive columns (`role`, `status`, `verified_purchase`, `raw`); enforce column `REVOKE`/triggers + safe views + transaction-wrapped `db.asUser()`.

### L-007 · 2026-12-15 · Phase 0 · Category: UX / Security
- **What went wrong:** Guest checkout (`NFR-UX-04`) existed while order tracking sat behind login (`/account/orders`), locking out guest COD/bKash buyers; COD returns lacked a bKash/Nagad refund wallet input; and initial `.github/workflows/keepalive-and-backup.yml` uploaded unencrypted `pg_dump` artifacts containing PII.
- **Root cause:** Designing authenticated paths before walking guest/COD end-to-end journeys, and shipping CI backup workflow before encrypting artifacts.
- **Fix applied:** Added signed-token public `/track` (`orders.guest_token_hash`), `orders.cod_refund_wallet`, and `openssl enc -aes-256-cbc -pbkdf2` backup encryption gated on `BACKUP_PASSPHRASE` (`d848eca`).
- **Never-again rule (for all AI agents):** Walk every feature as **5 personas** (Guest BD buyer, Logged-in buyer, BD seller, Admin, External judge) before marking design complete; NEVER upload unencrypted DB dumps to CI artifacts.

### L-008 · 2026-12-15 · Phase 0 · Category: Tooling / Git
- **What went wrong:** `git push -u origin main` returned HTTP 403 (`Permission denied to hacksawn`) because local `gh` CLI and GitHub MCP were logged into `hacksawn` rather than `SHTasin`.
- **Root cause:** Multiple GitHub accounts on one workstation without verifying active `gh auth status` against the target repo owner.
- **Fix applied:** Configured `origin` cleanly to `https://github.com/SHTasin/E-Commerce-platform-AI-Prompt-Literacy-Project-.git`, documented exact `gh auth login` + `gh auth switch --user SHTasin` commands, and tracked `H-01` in `REMAINING.md`.
- **Never-again rule (for all AI agents):** Check `gh auth status` vs `git remote get-url origin` before pushing; never guess repo URLs or push to the wrong GitHub account.

### L-009 · 2026-12-15 · Phase 0 · Category: Free-Tier Deployment
- **What went wrong:** Early cron design assumed 15-minute `/api/cron/*` jobs on Vercel (requires paid Vercel Pro) and overlooked Supabase Free Tier's 7-day inactivity auto-pause.
- **Root cause:** Assuming standard cloud cron/always-on defaults instead of verifying free-tier ceilings upfront.
- **Fix applied:** Switched 15-min stock reservation expiry to lazy DB checks (`WHERE expires_at > now()`) + 1 daily Vercel Hobby cron (`vercel.json`), and added a free 5-day GitHub Actions `/api/health` keep-alive ping ([`.github/workflows/keepalive-and-backup.yml`](../../.github/workflows/keepalive-and-backup.yml)).
- **Never-again rule (for all AI agents):** Verify every new infrastructure dependency against [`docs/19-free-tier-deployment.md`](../plan/19-free-tier-deployment.md) \$0 free-tier limits before adding it.

### L-010 · 2026-12-15 · Phase 0 · Category: AI / Free-Tier Deployment
- **What went wrong:** Almost assumed Google Gemini's Image-Editing API (Nano Banana API) had a free developer API tier for live runtime virtual try-on / room staging.
- **Root cause:** Confusing free consumer UI access (Gemini app / AI Studio UI) with developer API billing rules — Gemini Flash text & vision understanding are free-tier APIs, while native image generation/editing API endpoints require Pay-As-You-Go billing.
- **Fix applied:** Verified live 2026 API limits during `P-015` market research and architected [`docs/24-mind-bending-features-research.md`](../plan/24-mind-bending-features-research.md) to run live AI Virtual Dress Trial on **free Hugging Face ZeroGPU Spaces (`CatVTON`)** via `@gradio/client` + client `<canvas>` resize + 2D offline fallback, and Room Visualizer on **60fps HTML5 2D Canvas + Gemini Flash Vision Free Tier**.
- **Never-again rule (for all AI agents):** NEVER wire a live runtime feature to a paid-only image/video API endpoint on this \$0 project; reserve Gemini/Flow UI for pre-built static media (`docs/plan/22-visual-media-market-research.md`) and use verified \$0 runtime APIs (Gemini Flash text/vision Free, HF ZeroGPU Spaces, native Web Speech API, HTML5 Canvas).

### L-011 · 2026-12-15 · Phase 0 · Category: Security / Tooling
- **What went wrong:** `.githooks/pre-commit` blocked a commit because `export_ai_session.py`'s `sanitize_record()` only redacted top-level strings and flat string lists, missing nested `tool_calls[].args` dicts (which caught a synthetic test token used during hook verification!).
- **Root cause:** Shallow JSON traversal instead of recursive redaction across arbitrary nested dict/list structures.
- **Fix applied:** Replaced shallow redaction in [`app/scripts/export_ai_session.py`](../../app/scripts/export_ai_session.py) with recursive `redact_recursive()` so every nested dict/list string in exported transcripts is guaranteed secret-free.
- **Never-again rule (for all AI agents):** Always implement secret redaction recursively on nested JSON/object payloads, and rely on `.githooks/pre-commit` as a mandatory verification gate (never `--no-verify`).

### L-012 · 2026-12-15 · Phase 1 · Category: Hooks / Sub-Agents
- **What went wrong:** `.agents/hooks/stop-checkpoint.py` triggered `[HAAT HANDOFF GUARD]` on delegated `image-generator` subagents when the parent orchestrator had active uncommitted work in the workspace, even though `image-generator` has no shell/git tools.
- **Root cause:** `stop-checkpoint.py` checked `fullyIdle` but did not skip delegated subagent sessions (`parentConversationId` / `isSubagent`).
- **Fix applied:** Added a subagent guard in [`.agents/hooks/stop-checkpoint.py`](../../.agents/hooks/stop-checkpoint.py) so read-only / delegated subagents stop cleanly while the parent orchestrator retains strict end-of-turn commit enforcement.
- **Never-again rule (for all AI agents):** Any workspace `Stop` hook that inspects git state MUST distinguish between the top-level orchestrator and delegated child subagents.

### L-013 · 2026-12-15 · Phase 1 · Category: Docker / Tooling
- **What went wrong:** `corepack prepare pnpm@12.28.0 --activate` inside `node:22.14-alpine3.21` crashed during `docker compose up --build` with `Cannot find module '.../pnpm/12.28.0/bin/pnpm.cjs'`. Also pnpm v12 removed `package.json`'s `pnpm.onlyBuiltDependencies` field in favor of `allowBuilds` in `pnpm-workspace.yaml`.
- **Root cause:** Corepack bundled in Node 22.14 assumes pnpm's legacy `bin/pnpm.cjs` layout which changed in pnpm v12.
- **Fix applied:** Switched `app/Dockerfile` and `app/Dockerfile.allinone` to `RUN npm install -g pnpm@12.28.0` and added `app/pnpm-workspace.yaml` with explicit `allowBuilds` copied into the Docker `deps` stage.
- **Never-again rule (for all AI agents):** When pinning pnpm v12+ in Dockerfiles based on Node 22.x, install pnpm globally via `npm install -g pnpm@<version>` instead of Corepack, and always test `docker compose up --build` for real.

### L-014 · 2026-12-15 · Phase 1.5 · Category: Next.js / Offline Portability
- **What went wrong:** `next/font/google` failed during `docker compose up --build` with `TypeError: Cannot read properties of null (reading '1')` in `next/dist/compiled/@next/font/dist/google/loader.js:122` because Google Fonts intermittently returns extensionless URLs or fails over build-time network. Also local static `.svg` files passed to `next/image` without `unoptimized` would return HTTP 400 in standard production mode (when `images.unoptimized` is `false` and `dangerouslyAllowSVG` is kept off for security).
- **Root cause:** Build-time dependency on external `fonts.googleapis.com` network responses + default Next.js `/_next/image` SVG rejection in non-isolated standard mode.
- **Fix applied:** Bundled the 6 OFL WOFF2 font files (`Fraunces`, `Inter`, `Noto Serif Bengali`, `Hind Siliguri` 400/500/600) directly in `app/src/app/fonts/` and switched `app/src/app/[locale]/layout.tsx` to `next/font/local` (with `preload: false` on Bengali fonts for zero English LCP regression). Added `unoptimized` to all local static `.svg` `<Image>` components.
- **Never-again rule (for all AI agents):** Always keep Haat's typography self-hosted via `next/font/local` so `pnpm build` and Docker builds stay 100% offline-deterministic, and always pass `unoptimized` on static `.svg` `<Image>` tags instead of enabling global `dangerouslyAllowSVG`.

### L-015 · 2026-12-15 · Phase 1.5 · Category: Multi-Agent Routing / Sandbox
- **What went wrong:** During Phase 1 (`P-024`), mechanical builder work (`bd-geo.json`, `bd-geo.ts`, and unit tests) was delegated directly to Antigravity `flash_lite` instead of trying Tier-0A OpenCode (`app/scripts/run-opencode-deepseek.sh`) and Tier-0B Cline CLI (`app/scripts/run-cline-free.sh`) first per `P-019` and `P-021`. Additionally, sandboxed checks falsely concluded OpenCode was not installed because the default terminal sandbox hides `$HOME/.opencode` and `$HOME/.cline`.
- **Root cause:** Failing to enforce the Tier-0 CLI-first failover ladder before spawning Antigravity lower models, plus checking binary paths only inside the restricted sandbox.
- **Fix applied:** Verified on host that BOTH `/home/tasin/.opencode/bin/opencode` (`opencode v2.5.1`, with `opencode/deepseek-v4.1-flash-free`, Coarena AI, and OpenRouter configured) AND `/usr/bin/cline` (`3.0.76`, with `~/.cline/data`) are installed and ready. Fixed `--worktree="$WORKTREE_NAME"` in `run-opencode-deepseek.sh` and `run-opencode-qwen-colab.sh`, and upgraded `log-delegated-prompt.py` + `.agents/hooks/log-subagent-prompt.py` + both prompt logs (`PROMPTS_LOG.md`, `SUBAGENT_PROMPTS_LOG.md`) to explicitly record both `Harness` and exact `Model` names.
- **Never-again rule (for all AI agents):** For EVERY fitting mechanical/easy builder task (scaffolding, Zod schemas, i18n JSON, seed fixtures, unit test boilerplate, pure token UI), ALWAYS invoke Tier-0 (`run-opencode-qwen-colab.sh` when Colab is live → `run-opencode-deepseek.sh` → `run-cline-free.sh`) FIRST outside the sandbox (`BypassSandbox: true`, because `$HOME/.opencode`, `$HOME/.cline`, and LLM API network live on the host), and ONLY fall back to Antigravity `flash_lite`/`flash` when they return `exit 42`. Never route verification, security audits, or complex architecture to lower models.
