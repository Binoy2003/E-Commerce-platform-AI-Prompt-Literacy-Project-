#!/usr/bin/env python3
"""Antigravity PreInvocation hook: warns active agents before hitting session limits
so they commit work and update HANDOFF.md cleanly. Debounced per conversationId."""

import json
import sys
from pathlib import Path

THRESHOLDS = (40, 55, 70)


def main() -> None:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print("{}")
        return

    steps = int(payload.get("initialNumSteps") or 0)
    conv_id = str(payload.get("conversationId") or "default")
    artifact_dir = payload.get("artifactDirectoryPath")

    crossed = [t for t in THRESHOLDS if steps >= t]
    if not crossed:
        print("{}")
        return

    bucket = crossed[-1]

    state_file = None
    state = {}
    if artifact_dir:
        scratch = Path(artifact_dir) / "scratch"
        try:
            scratch.mkdir(parents=True, exist_ok=True)
            state_file = scratch / ".haat_limit_guard.json"
            if state_file.is_file():
                state = json.loads(state_file.read_text(encoding="utf-8"))
        except Exception:
            state = {}

    last_bucket = int(state.get(conv_id, 0))
    if bucket <= last_bucket:
        print("{}")
        return

    state[conv_id] = bucket
    if state_file:
        try:
            state_file.write_text(json.dumps(state, indent=2), encoding="utf-8")
        except Exception:
            pass

    urgency = "URGENT" if bucket >= 55 else "NOTICE"
    msg = (
        f"[HAAT SESSION-LIMIT GUARD — {urgency}] Trajectory has reached {steps} steps "
        f"(threshold {bucket}). Before the session limit ends, finish your current atomic unit, "
        "update docs/trackers/{HANDOFF,STATUS,REMAINING,TODO}.md and docs/prompts/PROMPTS_LOG.md, "
        "and make a git checkpoint commit (`wip(handoff): <summary> [push]`) so the next AI agent or model can resume immediately."
    )

    out = {
        "injectSteps": [
            {
                "systemMessage": {
                    "systemMessage": msg
                }
            }
        ],
        "terminationBehavior": "",
    }
    print(json.dumps(out))


if __name__ == "__main__":
    main()
