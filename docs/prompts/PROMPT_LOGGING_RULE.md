# Prompt Logging Rule — OpenCode, Cline, Qwen & Antigravity

**Mandatory for every harness (`AGENTS.md` Rule 1, `P-021`, `P-022`).** Every prompt must be logged verbatim; never hand-edit the prompt logs.

## Main harness (OpenCode, Cline, Qwen used directly)

At the **start of every user turn**, before doing any work, append the user's prompt verbatim to `docs/prompts/PROMPTS_LOG.md` by running:

```bash
python3 app/scripts/log-human-prompt.py \
  --harness "<OpenCode | Cline | Qwen on Colab A100 | Antigravity>" \
  --model "<exact model name / model-id>" \
  --effort "<Low | Medium | High | XHigh | Default>" \
  --session "${OPENCODE_SESSION_ID:-${CLINE_SESSION_ID:-unknown}}" \
  --prompt "<the user's exact prompt, verbatim>" \
  --outcome "<1-3 lines; omit or use _pending_ if not known yet>"
```

For multi-line or shell-hostile prompts, pass `--prompt -` and pipe the exact prompt on stdin. Do not correct typos, translate, or summarize. The script:

- takes an exclusive `fcntl.flock` on `docs/prompts/.prompt-logs.lock`,
- computes the next `P-NNN` ID safe under parallel calls,
- redacts secrets as `[REDACTED]`,
- appends the `P-NNN` entry to `docs/prompts/PROMPTS_LOG.md`,
- automatically refreshes `docs/prompts/by-category/` (run `python3 app/scripts/categorize_prompts.py` manually if needed).

At the **end of the turn**, fill in the entry's `**Outcome:**` line (1–3 lines with relative links and skills/tools used) or add a new correction entry; never rewrite/delete old entries.

## Delegated worker (started by `app/scripts/run-*.sh`)

The runner (`run-opencode-deepseek.sh`, `run-opencode-qwen-colab.sh`, `run-cline-free.sh`) already logs the delegated prompt verbatim to `docs/prompts/SUBAGENT_PROMPTS_LOG.md` via `app/scripts/log-delegated-prompt.py` (locked with `fcntl.flock`, auto-refreshes `by-category/`). If you were launched as a delegated worker, **do not duplicate that same prompt** into `PROMPTS_LOG.md`; log any new direct human prompt you receive with `log-human-prompt.py` as above.

## Categorized views

`python3 app/scripts/categorize_prompts.py` parses **both** `PROMPTS_LOG.md` (`P-NNN`) and `SUBAGENT_PROMPTS_LOG.md` (`SA-NNN`) and regenerates:

- `docs/prompts/by-category/opencode.md` — OpenCode (human + delegated)
- `docs/prompts/by-category/qwen-colab.md` — Qwen on Colab A100 (human + delegated)
- `docs/prompts/by-category/cline.md` — Cline (human + delegated)
- `docs/prompts/by-category/antigravity.md` — Antigravity (human + sub-agents)
- `docs/prompts/by-category/README.md` — index with live counts

Each category file tags entries with its harness (`OpenCode`, `Cline`, `Qwen`, `Antigravity`) and has separate **Human Prompts (`P-NNN`)** and **Delegated Prompts (`SA-NNN`)** sections with counts.

## Rules

- All project rules still come from [`AGENTS.md`](../../AGENTS.md): all Markdown in `docs/`, all code/scripts in `app/`, never guess, and commit before stopping.
- Never delete or rewrite old entries in either log.
- Secrets are replaced with `[REDACTED]` by both logging scripts.
