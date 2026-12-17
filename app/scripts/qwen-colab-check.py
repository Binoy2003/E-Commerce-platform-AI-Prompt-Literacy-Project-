#!/usr/bin/env python3
"""Speed + quality check for the Colab Qwen4 worker (P-029 quant ladder).

Run it once per quantization (fp8 first = baseline, then int4) and compare:
    python3 app/scripts/qwen-colab-check.py --label fp8
    python3 app/scripts/qwen-colab-check.py --label int4 --compare docs/benchmarks/qwen-colab/fp8.json

It measures:
  * decode speed (tok/s) and time-to-first-token on a short prompt
  * prefill speed + needle retrieval on a long prompt (--long-tokens, default ~120k)
  * tool-calling validity (OpenCode depends on it)
  * coding correctness: 6 tasks with hidden unit tests executed locally (pass@1 x trials)

Rule: adopt the lower quant ONLY if its code pass-rate is within 1 task of fp8, the
needle and tool-call checks still pass, and it is actually faster.
Reads QWEN_COLAB_BASE_URL / QWEN_COLAB_API_KEY / QWEN_COLAB_MODEL from env or app/.env.qwen-colab.
NOTE: model-written code is executed in an isolated subprocess with a timeout.
"""
from __future__ import annotations

import argparse, json, os, random, re, string, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def load_env() -> None:
    env_file = Path(os.environ.get("QWEN_COLAB_ENV_FILE", ROOT / "app/.env.qwen-colab"))
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

def post(path: str, body: dict, stream: bool = False, timeout: int = 1800):
    req = urllib.request.Request(
        os.environ["QWEN_COLAB_BASE_URL"].rstrip("/") + path,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json",
                 "Authorization": f"Bearer {os.environ['QWEN_COLAB_API_KEY']}"},
    )
    resp = urllib.request.urlopen(req, timeout=timeout)
    return resp if stream else json.loads(resp.read())

MODEL = lambda: os.environ.get("QWEN_COLAB_MODEL", "qwen4-35b-a3b")

def stream_chat(messages, max_tokens=1024, temperature=0.6):
    """Returns (text, ttft_s, total_s, completion_tokens, prompt_tokens)."""
    t0 = time.time(); ttft = None; text = []; usage = {}
    resp = post("/chat/completions", {
        "model": MODEL(), "messages": messages, "max_tokens": max_tokens,
        "temperature": temperature, "stream": True, "stream_options": {"include_usage": True},
    }, stream=True)
    for raw in resp:
        line = raw.decode().strip()
        if not line.startswith("data:") or line.endswith("[DONE]"):
            continue
        chunk = json.loads(line[5:])
        if chunk.get("usage"):
            usage = chunk["usage"]
        for ch in chunk.get("choices", []):
            delta = ch.get("delta", {})
            piece = (delta.get("content") or "") + (delta.get("reasoning_content") or delta.get("reasoning") or "")
            if piece and ttft is None:
                ttft = time.time() - t0
            text.append(delta.get("content") or "")
    total = time.time() - t0
    return "".join(text), ttft or total, total, usage.get("completion_tokens", 0), usage.get("prompt_tokens", 0)

# ---------------------------------------------------------------- coding tasks
TASKS = [
    ("longest_pal", "Write `longest_pal(s: str) -> str` returning the longest palindromic substring (first one if tied).",
     "assert longest_pal('babad')=='bab'\nassert longest_pal('cbbd')=='bb'\nassert longest_pal('')==''\nassert longest_pal('a')=='a'"),
    ("merge_intervals", "Write `merge_intervals(xs: list[list[int]]) -> list[list[int]]` merging overlapping/touching intervals, sorted.",
     "assert merge_intervals([[1,3],[2,6],[8,10],[15,18]])==[[1,6],[8,10],[15,18]]\nassert merge_intervals([[1,4],[4,5]])==[[1,5]]\nassert merge_intervals([])==[]"),
    ("LRU", "Write class `LRU(capacity)` with `get(k)` (returns -1 if missing) and `put(k, v)`, O(1), evicting least-recently-used.",
     "c=LRU(2);c.put(1,1);c.put(2,2);assert c.get(1)==1;c.put(3,3);assert c.get(2)==-1;c.put(4,4);assert c.get(1)==-1;assert c.get(3)==3;assert c.get(4)==4"),
    ("topo", "Write `topo(n: int, edges: list[tuple[int,int]]) -> list[int]` (edge a->b means a before b); raise ValueError on a cycle; break ties by smallest node first.",
     "assert topo(4,[(0,1),(0,2),(1,3),(2,3)])==[0,1,2,3]\ntry:\n  topo(2,[(0,1),(1,0)]); assert False\nexcept ValueError: pass"),
    ("bn_digits", "Write `bn_to_int(s: str) -> int` converting a Bangla-digit string like '১২৩' (optionally with a leading '-' and ',' separators) to int.",
     "assert bn_to_int('১২৩')==123\nassert bn_to_int('-১,০০০')==-1000\nassert bn_to_int('০')==0"),
    ("bdt_fmt", "Write `bdt(paisa: int) -> str` formatting an amount in paisa as Bangladeshi Taka with South-Asian lakh/crore grouping, e.g. 1234567 paisa -> '৳12,345.67' and 1234567800 -> '৳1,23,45,678.00'.",
     "assert bdt(1234567)=='৳12,345.67'\nassert bdt(1234567800)=='৳1,23,45,678.00'\nassert bdt(5)=='৳0.05'\nassert bdt(10000000000)=='৳10,00,00,000.00'"),
]

def run_code_task(prompt: str, tests: str) -> bool:
    text, *_ = stream_chat([
        {"role": "system", "content": "You are a precise Python engineer. Reply with ONE ```python code block only."},
        {"role": "user", "content": prompt}], max_tokens=4096)
    m = re.findall(r"```(?:python)?\n(.*?)```", text, flags=re.S)
    if not m:
        return False
    with tempfile.TemporaryDirectory() as d:
        f = Path(d, "t.py"); f.write_text(m[-1] + "\n\n" + tests + "\n")
        try:
            r = subprocess.run([sys.executable, "-I", str(f)], cwd=d, capture_output=True, timeout=20)
            return r.returncode == 0
        except subprocess.TimeoutExpired:
            return False

def tool_call_ok() -> bool:
    out = post("/chat/completions", {
        "model": MODEL(), "temperature": 0.2, "max_tokens": 2048,
        "messages": [{"role": "user", "content": "Read the file app/package.json using the tool."}],
        "tools": [{"type": "function", "function": {
            "name": "read_file", "description": "Read a file from the repo",
            "parameters": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}}}],
    })
    calls = out["choices"][0]["message"].get("tool_calls") or []
    try:
        return bool(calls) and json.loads(calls[0]["function"]["arguments"]).get("path", "").endswith("package.json")
    except Exception:
        return False

def needle(long_tokens: int):
    rnd = random.Random(7)
    key = "HAAT-" + "".join(rnd.choices(string.ascii_uppercase + string.digits, k=10))
    filler_words = (long_tokens * 3) // 4  # ~1.33 tokens/word for this filler
    words = [rnd.choice(["river", "jute", "kantha", "brass", "monsoon", "tea", "market", "boat", "clay", "silk"])
             for _ in range(filler_words)]
    words.insert(int(len(words) * 0.63), f"The secret order code is {key}.")
    text, ttft, total, ctoks, ptoks = stream_chat([
        {"role": "user", "content": " ".join(words) + "\n\nWhat is the secret order code? Answer with the code only."}],
        max_tokens=2048, temperature=0.2)
    return {"ok": key in text, "prompt_tokens": ptoks, "ttft_s": round(ttft, 1),
            "prefill_tok_s": round(ptoks / ttft, 1) if ttft else None}

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--label", required=True, help="e.g. fp8 | int4")
    ap.add_argument("--trials", type=int, default=2)
    ap.add_argument("--long-tokens", type=int, default=120_000)
    ap.add_argument("--compare", type=Path, default=None)
    a = ap.parse_args()
    load_env()
    for k in ("QWEN_COLAB_BASE_URL", "QWEN_COLAB_API_KEY"):
        if not os.environ.get(k):
            sys.exit(f"{k} missing (fill app/.env.qwen-colab)")

    res: dict = {"label": a.label, "model": MODEL(), "at": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
    _, ttft, total, ctoks, _ = stream_chat(
        [{"role": "user", "content": "Explain, in about 600 words, how cash-on-delivery e-commerce works in Bangladesh."}],
        max_tokens=1024)
    res["short"] = {"ttft_s": round(ttft, 2), "decode_tok_s": round(ctoks / max(total - ttft, 1e-6), 1),
                    "completion_tokens": ctoks}
    print("short:", res["short"], flush=True)
    res["tool_call_ok"] = tool_call_ok(); print("tool_call_ok:", res["tool_call_ok"], flush=True)
    res["needle"] = needle(a.long_tokens); print("needle:", res["needle"], flush=True)
    passed = {name: sum(run_code_task(p, t) for _ in range(a.trials)) for name, p, t in TASKS}
    res["code"] = {"passed": sum(passed.values()), "total": len(TASKS) * a.trials, "per_task": passed}
    print("code:", res["code"], flush=True)

    out = ROOT / "docs/benchmarks/qwen-colab" / f"{a.label}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(res, indent=2, ensure_ascii=False))
    print("saved", out.relative_to(ROOT))

    if a.compare and a.compare.exists():
        base = json.loads(a.compare.read_text())
        ok = (res["code"]["passed"] >= base["code"]["passed"] - a.trials
              and res["needle"]["ok"] and res["tool_call_ok"]
              and res["short"]["decode_tok_s"] > base["short"]["decode_tok_s"])
        print(f"\nVERDICT vs {base['label']}: {'ADOPT ' + a.label if ok else 'KEEP ' + base['label']} "
              f"(code {res['code']['passed']}/{res['code']['total']} vs {base['code']['passed']}/{base['code']['total']}, "
              f"decode {res['short']['decode_tok_s']} vs {base['short']['decode_tok_s']} tok/s)")

if __name__ == "__main__":
    main()
