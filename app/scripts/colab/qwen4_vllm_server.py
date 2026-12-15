# Haat — Tier-0 Colab Worker: Qwen4-35B-A3B on vLLM (A100 80 GB) + MTP + Cloudflare tunnel
#
# HOW TO USE (Google Colab):
#   1. Runtime -> Change runtime type -> GPU: A100, enable "High-RAM".
#   2. (Optional) Colab "Secrets" (key icon): add QWEN_API_KEY (any long random string)
#      and HF_TOKEN. If QWEN_API_KEY is missing, a random key is generated and printed.
#   3. Paste this WHOLE file into ONE cell and run it. Keep the tab open.
#   4. Copy the two printed lines (QWEN_COLAB_BASE_URL / QWEN_COLAB_API_KEY) into
#      app/.env.qwen-colab on your laptop (see docs/plan/27-colab-qwen4-worker.md).
#
# QUANT LADDER (user rule P-029: go as low as possible *until output quality degrades*):
#   "fp8"  -> official Qwen/Qwen4-35B-A3B-FP8 (baseline, near-lossless)   [DEFAULT]
#   "int4" -> community AWQ/GPTQ 4-bit repo (set QWEN_INT4_REPO). Adopt ONLY if
#             app/scripts/qwen-colab-check.py shows no quality regression vs fp8.
#
# Every setting can be overridden with an environment variable / Colab secret of the same name.

import os, re, secrets, subprocess, sys, time, urllib.request

def cfg(name, default):
    val = os.environ.get(name)
    if val is None:
        try:
            from google.colab import userdata  # type: ignore
            val = userdata.get(name)
        except Exception:
            val = None
    return val if val not in (None, "") else default

QUANT = cfg("QWEN_QUANT", "fp8")                      # fp8 | int4
MODEL_REPOS = {
    "fp8": cfg("QWEN_FP8_REPO", "Qwen/Qwen4-35B-A3B-FP8"),
    "int4": cfg("QWEN_INT4_REPO", ""),                 # e.g. an AWQ/GPTQ repo you trust
}
SERVED_NAME = cfg("QWEN_SERVED_NAME", "qwen4-35b-a3b")
MTP_TOKENS = int(cfg("QWEN_MTP_TOKENS", "2"))         # 0 disables MTP speculative decoding
# Context ladder: try the native 1M first, fall back if KV cache does not fit on 80 GB.
CTX_LADDER = [int(x) for x in cfg("QWEN_CTX_LADDER", "1048576,524288,262144,131072").split(",")]
# A100 = Ampere (SM80): no NVFP4, so try fp8 KV first, then the model default.
KV_LADDER = cfg("QWEN_KV_LADDER", "fp8,auto").split(",")
GPU_UTIL = cfg("QWEN_GPU_UTIL", "0.92")
PORT = int(cfg("QWEN_PORT", "8000"))
API_KEY = cfg("QWEN_API_KEY", "") or secrets.token_urlsafe(32)
USE_DRIVE_CACHE = cfg("QWEN_DRIVE_CACHE", "1") == "1"  # cache weights in Drive -> fast restarts
BOOT_TIMEOUT_S = int(cfg("QWEN_BOOT_TIMEOUT_S", "1800"))
LOG = "/content/vllm.log"

def sh(cmd, check=True, capture=False):
    print(f"$ {cmd}", flush=True)
    r = subprocess.run(cmd, shell=True, text=True, capture_output=capture)
    if check and r.returncode != 0:
        raise SystemExit(f"Command failed ({r.returncode}): {cmd}\n{(r.stderr or '')[-2000:]}")
    return r

# 1. Hardware check -----------------------------------------------------------
gpu = sh("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader", capture=True).stdout.strip()
print("GPU:", gpu)
if "A100" not in gpu or "81920" not in gpu.replace(" ", "").replace("MiB", ""):
    print("WARNING: expected A100 80 GB. Larger contexts may not fit; the ladder will fall back.")

model = MODEL_REPOS.get(QUANT)
if not model:
    raise SystemExit(f"QWEN_QUANT={QUANT!r} has no repo. Set QWEN_INT4_REPO or use QWEN_QUANT=fp8.")

# 2. Mount Google Drive (persistent model store) -----------------------------
drive_ok = False
if USE_DRIVE_CACHE:
    try:
        from google.colab import drive  # type: ignore
        drive.mount("/content/drive")
        drive_ok = True
    except Exception as e:
        print("Drive unavailable, will download from Hugging Face every session:", e)
hf_token = cfg("HF_TOKEN", "")
if hf_token:
    os.environ["HF_TOKEN"] = hf_token

# 3. Install vLLM + cloudflared ----------------------------------------------
sh(f"{sys.executable} -m pip install -q -U vllm")
if not os.path.exists("/content/cloudflared"):
    sh("wget -q -O /content/cloudflared "
       "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64"
       " && chmod +x /content/cloudflared")

# 3b. Get the weights: Drive copy if present, else download once and save to Drive.
#     vLLM always loads from the fast local SSD (/content/models), never over the Drive mount.
#     Plain --local-dir layout (no HF cache symlinks, which the Drive mount handles poorly).
repo_name = model.rstrip("/").split("/")[-1]
LOCAL_DIR = f"/content/models/{repo_name}"
DRIVE_DIR = f"/content/drive/MyDrive/haat-models/{repo_name}"
DRIVE_MARK = os.path.join(DRIVE_DIR, ".haat-complete")
save_to_drive = False
if os.path.exists(os.path.join(LOCAL_DIR, ".haat-complete")):
    print("Weights already on local SSD.")
elif drive_ok and os.path.exists(DRIVE_MARK):
    t0 = time.time()
    sh(f'mkdir -p "{LOCAL_DIR}" && cp -r "{DRIVE_DIR}/." "{LOCAL_DIR}/"')
    print(f"Copied weights from Drive in {time.time() - t0:.0f}s (no re-download).")
else:
    from huggingface_hub import snapshot_download
    t0 = time.time()
    snapshot_download(repo_id=model, local_dir=LOCAL_DIR)
    open(os.path.join(LOCAL_DIR, ".haat-complete"), "w").close()
    print(f"Downloaded {model} in {time.time() - t0:.0f}s.")
    save_to_drive = drive_ok
model = LOCAL_DIR

help_text = sh("vllm serve --help=all 2>/dev/null || vllm serve --help", check=False, capture=True).stdout

def pick(options, fallback):
    for opt in options:
        if re.search(rf"\b{re.escape(opt)}\b", help_text):
            return opt
    return fallback

TOOL_PARSER = cfg("QWEN_TOOL_PARSER", "") or pick(["qwen4", "qwen3_coder", "hermes"], "hermes")
REASONING_PARSER = cfg("QWEN_REASONING_PARSER", "") or pick(["qwen4", "qwen3"], "")
print(f"tool-call-parser={TOOL_PARSER} reasoning-parser={REASONING_PARSER or '(none)'}")

# 4. Launch vLLM, walking the context / KV ladders ---------------------------
def healthy():
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/health", timeout=3) as r:
            return r.status == 200
    except Exception:
        return False

def launch(ctx, kv):
    args = [
        "vllm", "serve", model,
        "--served-model-name", SERVED_NAME,
        "--host", "0.0.0.0", "--port", str(PORT),
        "--api-key", API_KEY,
        "--trust-remote-code",
        "--max-model-len", str(ctx),
        "--gpu-memory-utilization", GPU_UTIL,
        "--enable-prefix-caching",
        "--enable-auto-tool-choice", "--tool-call-parser", TOOL_PARSER,
    ]
    if kv != "auto":
        args += ["--kv-cache-dtype", kv]
    if REASONING_PARSER:
        args += ["--reasoning-parser", REASONING_PARSER]
    if MTP_TOKENS > 0:
        args += ["--speculative-config", f'{{"method":"mtp","num_speculative_tokens":{MTP_TOKENS}}}']
    print("\nLaunching:", " ".join(args), flush=True)
    log = open(LOG, "w")
    return subprocess.Popen(args, stdout=log, stderr=subprocess.STDOUT)

proc, chosen = None, None
for ctx in CTX_LADDER:
    for kv in KV_LADDER:
        proc = launch(ctx, kv)
        t0 = time.time()
        while time.time() - t0 < BOOT_TIMEOUT_S:
            if healthy():
                chosen = (ctx, kv)
                break
            if proc.poll() is not None:
                break
            time.sleep(10)
        if chosen:
            break
        proc.kill()
        tail = open(LOG).read()[-1500:]
        print(f"--- failed at ctx={ctx} kv={kv} ---\n{tail}\n", flush=True)
    if chosen:
        break

if not chosen:
    raise SystemExit("vLLM did not start with any ladder setting. See /content/vllm.log.")
print(f"\nvLLM READY: model={model} ctx={chosen[0]:,} kv={chosen[1]} mtp={MTP_TOKENS}", flush=True)

# First session only: back up the weights to Drive in the background while serving.
# The completion marker is written last, so an interrupted copy is never treated as valid.
if save_to_drive:
    print(f"Saving weights to Drive in background -> {DRIVE_DIR} (next sessions skip the download).")
    subprocess.Popen(
        f'rm -rf "{DRIVE_DIR}" && mkdir -p "{DRIVE_DIR}" && cp -r "{LOCAL_DIR}/." "{DRIVE_DIR}/" '
        f'&& touch "{DRIVE_MARK}" && echo DRIVE_SAVE_DONE >> /content/drive_save.log',
        shell=True)

# 5. Public HTTPS tunnel (protected by the vLLM --api-key) --------------------
tunnel = subprocess.Popen(
    ["/content/cloudflared", "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{PORT}"],
    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
)
url = None
for line in tunnel.stdout:
    m = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line)
    if m:
        url = m.group(0)
        break

print("\n" + "=" * 72)
print("Paste these into app/.env.qwen-colab on your laptop (never commit it):")
print(f"QWEN_COLAB_BASE_URL={url}/v1")
print(f"QWEN_COLAB_API_KEY={API_KEY}")
print(f"QWEN_COLAB_MODEL={SERVED_NAME}")
print(f"QWEN_COLAB_CONTEXT={chosen[0]}")
print("=" * 72, flush=True)

# 6. Keep the cell alive; stop the cell (or the runtime) to stop burning compute units.
try:
    while proc.poll() is None:
        time.sleep(60)
        print(time.strftime("%H:%M:%S"), "alive |", open(LOG).read().splitlines()[-1][:160], flush=True)
finally:
    tunnel.kill()
    proc.kill()
