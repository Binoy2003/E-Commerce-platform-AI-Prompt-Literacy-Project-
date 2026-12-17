# Haat — Tier-0 Colab Worker: Qwen4-35B-A3B on vLLM (A100 80 GB) + MTP + Cloudflare tunnel
#
# ONE-TIME SETUP, THEN ZERO DOWNLOADS (P-031):
#   Run #1  : installs vLLM (uv venv), downloads cloudflared + the model, finds the largest
#             context that fits (tries the native 1M first), then BACKS EVERYTHING UP to
#             Google Drive (MyDrive/haat-qwen/) in the background while already serving.
#             -> Keep the runtime alive until the log prints "DRIVE SAVE DONE".
#   Run #2+ : restores venv + weights + vLLM compile cache + cloudflared from Drive to the
#             local SSD, reuses the remembered context/KV/parser settings and API key,
#             and starts straight away. Nothing is downloaded from the internet.
#
# HOW TO USE (Google Colab):
#   1. Runtime -> Change runtime type -> GPU: A100, enable "High-RAM".
#   2. (Optional) Colab Secrets: HF_TOKEN, QWEN_API_KEY. Without QWEN_API_KEY a key is
#      generated on run #1 and remembered in Drive, so it stays the same every session.
#   3. Paste this WHOLE file into ONE cell, run it, keep the tab open.
#   4. Put the printed lines in app/.env.qwen-colab on the laptop. Only the tunnel URL
#      changes between sessions (quick tunnels are random).
#
# QUANT LADDER (P-029): "fp8" official (default) -> "int4" (QWEN_INT4_REPO) only if
#   app/scripts/qwen-colab-check.py says ADOPT. Each quant keeps its own Drive copy.
# Maintenance: QWEN_REBUILD_ENV=1 reinstalls the latest vLLM; QWEN_RESET_STATE=1 re-probes context.

import json, os, re, secrets, shutil, subprocess, sys, time, urllib.request

def cfg(name, default):
    val = os.environ.get(name)
    if val is None:
        try:
            from google.colab import userdata  # type: ignore
            val = userdata.get(name)
        except Exception:
            val = None
    return val if val not in (None, "") else default

QUANT = cfg("QWEN_QUANT", "fp8")
MODEL_REPOS = {"fp8": cfg("QWEN_FP8_REPO", "Qwen/Qwen4-35B-A3B-FP8"), "int4": cfg("QWEN_INT4_REPO", "")}
SERVED_NAME = cfg("QWEN_SERVED_NAME", "qwen4-35b-a3b")
MTP_TOKENS = int(cfg("QWEN_MTP_TOKENS", "2"))
CTX_LADDER = [int(x) for x in cfg("QWEN_CTX_LADDER", "1048576,786432,524288,262144,131072").split(",")]
KV_LADDER = cfg("QWEN_KV_LADDER", "fp8,auto").split(",")   # A100 = Ampere: no NVFP4 KV
GPU_UTIL = cfg("QWEN_GPU_UTIL", "0.92")
PORT = int(cfg("QWEN_PORT", "8000"))
BOOT_TIMEOUT_S = int(cfg("QWEN_BOOT_TIMEOUT_S", "1800"))
IDLE_TIMEOUT_S = int(cfg("QWEN_IDLE_TIMEOUT_S", "900"))  # auto-unassign Colab runtime after 15m idle (0 = off)
REBUILD_ENV = cfg("QWEN_REBUILD_ENV", "0") == "1"
RESET_STATE = cfg("QWEN_RESET_STATE", "0") == "1"

PERSIST = "/content/drive/MyDrive/haat-qwen"     # everything durable lives here
VENV = "/content/venv"                            # local SSD (fast imports)
VLLM_CACHE = "/content/vllm-cache"                # torch.compile / CUDA-graph cache
LOG = "/content/vllm.log"
SAVE_LOG = "/content/drive_save.log"
PYVER = f"{sys.version_info.major}.{sys.version_info.minor}"

def sh(cmd, check=True, capture=False):
    print(f"$ {cmd}", flush=True)
    r = subprocess.run(cmd, shell=True, text=True, capture_output=capture)
    if check and r.returncode != 0:
        raise SystemExit(f"Command failed ({r.returncode}): {cmd}\n{(r.stderr or '')[-2000:]}")
    return r

def step(msg):
    print(f"\n=== {msg} ===", flush=True)

# 1. GPU + Drive ---------------------------------------------------------------
step("GPU check")
print(sh("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader", capture=True).stdout.strip())

repo = MODEL_REPOS.get(QUANT)
if not repo:
    raise SystemExit(f"QWEN_QUANT={QUANT!r} has no repo. Set QWEN_INT4_REPO or use QWEN_QUANT=fp8.")

step("Mount Google Drive")
drive_ok = False
try:
    if not os.path.ismount("/content/drive"):
        from google.colab import drive  # type: ignore
        drive.mount("/content/drive")
    os.makedirs(f"{PERSIST}/models", exist_ok=True)
    drive_ok = True
except Exception as e:
    print("Drive unavailable -> this session is ephemeral (everything re-downloads):", e)

STATE_FILE = f"{PERSIST}/state.json"
state = {}
if drive_ok and os.path.exists(STATE_FILE) and not RESET_STATE:
    state = json.load(open(STATE_FILE))
api_key = cfg("QWEN_API_KEY", "") or state.get("api_key") or secrets.token_urlsafe(32)
state["api_key"] = api_key
hf_token = cfg("HF_TOKEN", "")
if hf_token:
    os.environ["HF_TOKEN"] = hf_token

to_save = []   # (description, shell command) executed in background after the server is ready

# 2. Python env with vLLM (restored from Drive tarball when possible) -------------
step("vLLM environment")
VENV_TAR = f"{PERSIST}/venv-py{PYVER}.tar"
VLLM_BIN, VPY = f"{VENV}/bin/vllm", f"{VENV}/bin/python"

def venv_ok():
    return os.path.exists(VPY) and subprocess.run([VPY, "-c", "import vllm"], capture_output=True).returncode == 0

if not venv_ok() and drive_ok and os.path.exists(VENV_TAR) and not REBUILD_ENV:
    t0 = time.time()
    sh(f'tar -xf "{VENV_TAR}" -C /')
    print(f"Restored venv from Drive in {time.time() - t0:.0f}s")
if not venv_ok() or REBUILD_ENV:
    shutil.rmtree(VENV, ignore_errors=True)
    sh(f"{sys.executable} -m pip install -q -U uv")
    sh(f"{sys.executable} -m uv venv {VENV} --python {sys.executable} --seed")
    sh(f"{sys.executable} -m uv pip install --python {VPY} -U vllm huggingface_hub")
    if drive_ok:
        to_save.append(("venv", f'tar -cf "{VENV_TAR}.tmp" -C / content/venv && mv "{VENV_TAR}.tmp" "{VENV_TAR}"'))
vllm_version = subprocess.run([VPY, "-c", "import vllm;print(vllm.__version__)"],
                              capture_output=True, text=True).stdout.strip()
print("vLLM", vllm_version)

# 3. cloudflared ----------------------------------------------------------------
step("cloudflared")
CF, CF_DRIVE = "/content/cloudflared", f"{PERSIST}/cloudflared"
if not os.path.exists(CF):
    if drive_ok and os.path.exists(CF_DRIVE):
        shutil.copy(CF_DRIVE, CF)
    else:
        sh(f"wget -q -O {CF} https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64")
        if drive_ok:
            shutil.copy(CF, CF_DRIVE)
    os.chmod(CF, 0o755)

# 4. Model weights: Drive -> local SSD, or download once ------------------------------
step(f"Model weights ({repo})")
repo_name = repo.rstrip("/").split("/")[-1]
LOCAL_DIR, DRIVE_DIR = f"/content/models/{repo_name}", f"{PERSIST}/models/{repo_name}"
# Markers live NEXT TO the folders (not inside), so a half-finished copy is never marked complete.
DRIVE_MARK, LOCAL_MARK = f"{DRIVE_DIR}.complete", f"{LOCAL_DIR}.complete"
if os.path.exists(LOCAL_MARK):
    print("Already on local SSD.")
elif drive_ok and os.path.exists(DRIVE_MARK):
    t0 = time.time()
    sh(f'mkdir -p "{LOCAL_DIR}" && cp -r "{DRIVE_DIR}/." "{LOCAL_DIR}/" && touch "{LOCAL_MARK}"')
    print(f"Copied from Drive in {time.time() - t0:.0f}s (no internet download).")
else:
    t0 = time.time()
    sh(f'{VPY} -c "from huggingface_hub import snapshot_download as s; s(repo_id=\'{repo}\', local_dir=\'{LOCAL_DIR}\')"')
    open(LOCAL_MARK, "w").close()
    print(f"Downloaded in {time.time() - t0:.0f}s.")
    if drive_ok:
        to_save.append(("weights", f'rm -rf "{DRIVE_DIR}" "{DRIVE_MARK}" && mkdir -p "{DRIVE_DIR}" && '
                                   f'cp -r "{LOCAL_DIR}/." "{DRIVE_DIR}/" && sync && touch "{DRIVE_MARK}"'))

# 5. vLLM compile cache (shortens every startup after the first) -----------------------
CACHE_TAR = f"{PERSIST}/vllm-cache-{vllm_version}-{repo_name}.tar"
os.environ["VLLM_CACHE_ROOT"] = VLLM_CACHE
if drive_ok and os.path.exists(CACHE_TAR) and not os.path.exists(VLLM_CACHE):
    sh(f'tar -xf "{CACHE_TAR}" -C /')
fresh_cache = not (drive_ok and os.path.exists(CACHE_TAR))

# 6. Settings: remembered from a previous successful run, else probed ------------------
help_text = sh(f"{VLLM_BIN} serve --help=all 2>/dev/null || {VLLM_BIN} serve --help", check=False, capture=True).stdout
def pick(options, fallback):
    return next((o for o in options if re.search(rf"\b{re.escape(o)}\b", help_text)), fallback)

key = f"{repo_name}|{vllm_version}"
known = state.get("configs", {}).get(key)
TOOL_PARSER = cfg("QWEN_TOOL_PARSER", "") or (known or {}).get("tool_parser") or pick(["qwen4", "qwen3_coder", "hermes"], "hermes")
REASONING_PARSER = cfg("QWEN_REASONING_PARSER", "") or (known or {}).get("reasoning_parser") or pick(["qwen4", "qwen3"], "")
attempts = [(c, k) for c in CTX_LADDER for k in KV_LADDER]
if known:
    print(f"Remembered working config: ctx={known['ctx']:,} kv={known['kv']}")
    attempts.insert(0, (known["ctx"], known["kv"]))

# 7. Launch vLLM ------------------------------------------------------------------
def healthy():
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/health", timeout=3) as r:
            return r.status == 200
    except Exception:
        return False

def launch(ctx, kv):
    args = [VLLM_BIN, "serve", LOCAL_DIR, "--served-model-name", SERVED_NAME,
            "--host", "0.0.0.0", "--port", str(PORT), "--api-key", api_key, "--trust-remote-code",
            "--max-model-len", str(ctx), "--gpu-memory-utilization", GPU_UTIL, "--enable-prefix-caching",
            "--enable-auto-tool-choice", "--tool-call-parser", TOOL_PARSER]
    if kv != "auto":
        args += ["--kv-cache-dtype", kv]
    if REASONING_PARSER:
        args += ["--reasoning-parser", REASONING_PARSER]
    if MTP_TOKENS > 0:
        args += ["--speculative-config", f'{{"method":"mtp","num_speculative_tokens":{MTP_TOKENS}}}']
    print("Launching:", " ".join(a if a != api_key else "***" for a in args), flush=True)
    return subprocess.Popen(args, stdout=open(LOG, "w"), stderr=subprocess.STDOUT)

step("Starting vLLM")
proc = chosen = None
for ctx, kv in attempts:
    proc, t0 = launch(ctx, kv), time.time()
    while time.time() - t0 < BOOT_TIMEOUT_S:
        if healthy():
            chosen = (ctx, kv); break
        if proc.poll() is not None:
            break
        time.sleep(10)
    if chosen:
        break
    proc.kill()
    print(f"--- failed at ctx={ctx:,} kv={kv} ---\n{open(LOG).read()[-1500:]}\n", flush=True)
if not chosen:
    raise SystemExit("vLLM did not start with any setting. See /content/vllm.log.")
print(f"vLLM READY: ctx={chosen[0]:,} kv={chosen[1]} mtp={MTP_TOKENS} vllm={vllm_version}", flush=True)
if chosen[0] < max(CTX_LADDER):
    print(f"NOTE: native max context did not fit on this GPU; using the largest that does ({chosen[0]:,}).")

# 8. Remember everything + background Drive backup ---------------------------------
if drive_ok:
    state.setdefault("configs", {})[key] = {"ctx": chosen[0], "kv": chosen[1], "tool_parser": TOOL_PARSER,
                                            "reasoning_parser": REASONING_PARSER, "quant": QUANT}
    json.dump(state, open(STATE_FILE, "w"), indent=2)
    if fresh_cache:
        to_save.append(("compile-cache", f'tar -cf "{CACHE_TAR}.tmp" -C / content/vllm-cache && mv "{CACHE_TAR}.tmp" "{CACHE_TAR}"'))
if to_save:
    chain = " && ".join(f'echo "saving {d}..." && {c}' for d, c in to_save)
    print("Backing up to Drive in background:", ", ".join(d for d, _ in to_save))
    print("FIRST RUN: keep this runtime alive until you see 'DRIVE SAVE DONE'.")
    subprocess.Popen(f'({chain} && echo "DRIVE SAVE DONE") >> {SAVE_LOG} 2>&1 || echo "DRIVE SAVE FAILED" >> {SAVE_LOG}',
                     shell=True)
else:
    open(SAVE_LOG, "w").write("DRIVE SAVE DONE (nothing new to save)\n")

# 9. Tunnel ----------------------------------------------------------------------
step("Cloudflare tunnel")
tunnel = subprocess.Popen([CF, "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{PORT}"],
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
url = None
for line in tunnel.stdout:
    m = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line)
    if m:
        url = m.group(0); break

print("\n" + "=" * 72)
print("app/.env.qwen-colab  (only the URL changes between sessions; never commit this file)")
print(f"QWEN_COLAB_BASE_URL={url}/v1")
print(f"QWEN_COLAB_API_KEY={api_key}")
print(f"QWEN_COLAB_MODEL={SERVED_NAME}")
print(f"QWEN_COLAB_CONTEXT={chosen[0]}")
print("=" * 72, flush=True)

# 10. Keep alive + idle auto-shutdown (unassigns Colab runtime to save compute units) ----
def req_activity():
    try:
        txt = open(LOG, errors="ignore").read()
        reqs = txt.count('"POST /v1/')
        running = bool(re.search(r"Running:\s*[1-9]\d*\s*reqs", txt.splitlines()[-1] if txt.splitlines() else ""))
        return reqs, running
    except Exception:
        return 0, False

last_active = time.time()
last_reqs, _ = req_activity()
try:
    while proc.poll() is None:
        time.sleep(60)
        now = time.time()
        cur_reqs, running = req_activity()
        if running or cur_reqs != last_reqs:
            last_reqs = cur_reqs
            last_active = now
        save = (open(SAVE_LOG).read().strip().splitlines() or ["-"])[-1] if os.path.exists(SAVE_LOG) else "-"
        last = (open(LOG).read().splitlines() or ["-"])[-1][:120]
        idle_s = int(now - last_active)
        print(f"{time.strftime('%H:%M:%S')} | idle: {idle_s}s/{IDLE_TIMEOUT_S}s | drive: {save} | vllm: {last}", flush=True)
        drive_done = "DRIVE SAVE DONE" in save or "DRIVE SAVE FAILED" in save
        if IDLE_TIMEOUT_S > 0 and drive_done and not running and idle_s >= IDLE_TIMEOUT_S:
            print(f"Idle for {idle_s}s (>= {IDLE_TIMEOUT_S}s) -> shutting down and unassigning Colab runtime.", flush=True)
            break
finally:
    tunnel.kill(); proc.kill()
    if IDLE_TIMEOUT_S > 0:
        try:
            from google.colab import runtime  # type: ignore
            runtime.unassign()
        except Exception:
            pass
