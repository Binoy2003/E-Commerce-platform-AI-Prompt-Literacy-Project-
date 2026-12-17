---
name: log-ai-session
description: Use at the start and end of EVERY turn in this repository, and whenever a session ends or the user asks to export or log prompts. Appends the user's prompt verbatim to prompts/PROMPTS_LOG.md, records the outcome, and exports full session transcripts to prompts/sessions/ so faculty can see how the project was built.
---

# log-ai-session

Faculty grade this project partly on the AI process. The prompt log must be complete and verbatim.

## At the start of each turn

1. Open `docs/prompts/PROMPTS_LOG.md`.
2. Append a new entry at the end using this template. Increment the number from the last entry.

   ```markdown
   ### P-<NNN> · <YYYY-MM-DD HH:MM> (+06:00) · Harness: `<harness name>` · Model: `<human-readable model name (model-id)>` · Effort: `<Low|Medium|High|XHigh|Default>` · Session `<conversation-id>`

   **Prompt (verbatim):**

   > <paste the user's prompt exactly: same spelling, punctuation, line breaks; prefix each line with "> ">

   **Outcome:** _pending_P<NNN>_
   ```

3. Do not correct typos, translate or summarize the prompt. Only redact secrets as `[REDACTED]`, and add "(secret redacted)" after the heading if you did.

## At the end of each turn

Replace `_pending_` with 1–3 lines: what was produced or changed, with relative links to files, plus any skills or tools used.

## At the end of a session (or on request)

```bash
python3 app/scripts/export_ai_session.py --latest
# or a specific conversation:
python3 app/scripts/export_ai_session.py --conversation <conversation-id>
```

This writes:
- `docs/prompts/sessions/<date>_<conversation-id>.md` (readable: prompts, responses, tool-call summaries)
- `docs/prompts/sessions/raw/<date>_<conversation-id>.jsonl` (raw transcript copy for authenticity)

Then add or update the row for the session in the table in `docs/prompts/README.md`.

## Rules

- Never delete or rewrite old entries. Corrections are new entries.
- Autoresearch runs are sessions too: export them as well.
- If the export script cannot find the transcript, tell the user the exact path searched, and do not invent content.
