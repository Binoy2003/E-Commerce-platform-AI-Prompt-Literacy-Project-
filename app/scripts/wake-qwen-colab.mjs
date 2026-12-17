#!/usr/bin/env node
/**
 * Zero-human auto-wake for Haat's Colab Qwen vLLM worker.
 * Connects to the user's running Chromium via DevToolsActivePort (CDP),
 * opens or focuses haat_qwen_colab.ipynb, triggers the server cell if not
 * already serving, scrapes the 4 QWEN_COLAB_* lines from the cell output
 * (including Colab's sandboxed output iframes), verifies /models, and
 * updates app/.env.qwen-colab.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const ENV_FILE =
  process.env.QWEN_COLAB_ENV_FILE ||
  path.join(REPO_ROOT, "app/.env.qwen-colab");
const NOTEBOOK_ID =
  process.env.QWEN_COLAB_NOTEBOOK_ID || "1HFI2ahhl1jJcA16AivqSuWFHKY02pcPy";
const NOTEBOOK_URL =
  process.env.QWEN_COLAB_NOTEBOOK_URL ||
  `https://colab.research.google.com/drive/${NOTEBOOK_ID}`;
const WAKE_TIMEOUT_S = Number(process.env.QWEN_WAKE_TIMEOUT_S || "900");
const CDP_PORT = Number(process.env.QWEN_CDP_PORT || "9223");
const CHROMIUM_BIN = process.env.QWEN_CHROMIUM_BIN || "/usr/bin/chromium";
const CHROMIUM_PROFILE =
  process.env.QWEN_CHROMIUM_PROFILE ||
  path.join(process.env.HOME || "", ".config/chromium");
const DEVTOOLS_FILE =
  process.env.CHROME_DEVTOOLS_PORT_FILE ||
  path.join(CHROMIUM_PROFILE, "DevToolsActivePort");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

async function probeModels(baseUrl, apiKey, timeoutMs = 8000) {
  if (!baseUrl || !apiKey) return false;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: ctrl.signal,
    });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

function extractQwenEnv(text) {
  if (!text) return null;
  const urlMatch = text.match(
    /QWEN_COLAB_BASE_URL=(https:\/\/[^\s"'<>]+?\/v1)\b/,
  );
  const keyMatch = text.match(/QWEN_COLAB_API_KEY=([^\s"'<>]+)/);
  const modelMatch = text.match(/QWEN_COLAB_MODEL=([^\s"'<>]+)/);
  const ctxMatch = text.match(/QWEN_COLAB_CONTEXT=(\d+)/);
  if (!urlMatch || !keyMatch) return null;
  return {
    QWEN_COLAB_BASE_URL: urlMatch[1],
    QWEN_COLAB_API_KEY: keyMatch[1],
    QWEN_COLAB_MODEL: modelMatch?.[1] || "qwen3.5-35b-a3b-int4",
    QWEN_COLAB_CONTEXT: ctxMatch?.[1] || "262144",
  };
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.seq = 1;
    this.pending = new Map();
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => resolve();
      ws.onerror = (err) => reject(new Error(`CDP WebSocket error: ${err?.message || err}`));
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id && this.pending.has(msg.id)) {
          const { res, rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        }
      };
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.seq++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { res: resolve, rej: reject });
      this.ws.send(
        JSON.stringify({
          id,
          method,
          params,
          ...(sessionId ? { sessionId } : {}),
        }),
      );
    });
  }

  close() {
    try {
      this.ws?.close();
    } catch {}
  }
}

async function evalInSession(cdp, sessionId, expression) {
  const r = await cdp.send(
    "Runtime.evaluate",
    { expression, returnByValue: true, awaitPromise: false },
    sessionId,
  );
  return r?.result?.value;
}

async function scanAllTargetsForEnv(cdp, pageSessionId = null) {
  if (pageSessionId) {
    try {
      const text = await evalInSession(
        cdp,
        pageSessionId,
        "(document.querySelector('.output_area, .output')?.innerText || document.body?.innerText || '')",
      );
      const parsed = extractQwenEnv(text);
      if (parsed) return parsed;
    } catch {}
  }
  const { targetInfos } = await cdp.send("Target.getTargets");
  // Fallback: check any colab output iframes (colab.googleusercontent.com)
  const candidates = targetInfos.filter(
    (t) =>
      (!pageSessionId && t.type === "page" && t.url.includes(NOTEBOOK_ID)) ||
      (t.type === "iframe" && t.url.includes("googleusercontent.com")) ||
      (t.type === "iframe" && t.url.includes("colab")),
  );
  for (const t of candidates) {
    try {
      const { sessionId } = await cdp.send("Target.attachToTarget", {
        targetId: t.targetId,
        flatten: true,
      });
      const text = await evalInSession(
        cdp,
        sessionId,
        "document.body ? document.body.innerText : ''",
      );
      const parsed = extractQwenEnv(text);
      if (parsed) return parsed;
    } catch {
      // Ignore transient/closed iframe targets
    }
  }
  return null;
}

async function getDedicatedBrowserWsUrl() {
  const versionUrl = `http://127.0.0.1:${CDP_PORT}/json/version`;
  const tryFetch = async () => {
    try {
      const res = await fetch(versionUrl, { signal: AbortSignal.timeout(2000) });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.webSocketDebuggerUrl || null;
    } catch {
      return null;
    }
  };

  let wsUrl = await tryFetch();
  if (wsUrl) return wsUrl;

  if (fs.existsSync(CHROMIUM_BIN)) {
    console.error(`[wake-qwen] Launching dedicated no-prompt Chromium on port ${CDP_PORT}...`);
    const child = spawn(
      CHROMIUM_BIN,
      [
        `--user-data-dir=${CHROMIUM_PROFILE}`,
        `--remote-debugging-port=${CDP_PORT}`,
        "--no-first-run",
        "--no-default-browser-check",
        NOTEBOOK_URL,
      ],
      { detached: true, stdio: "ignore" },
    );
    child.unref();
    for (let i = 0; i < 15; i++) {
      await sleep(1000);
      wsUrl = await tryFetch();
      if (wsUrl) return wsUrl;
    }
  }
  return null;
}

async function main() {
  // Fast path: already alive
  const current = parseEnvFile(ENV_FILE);
  if (await probeModels(current.QWEN_COLAB_BASE_URL, current.QWEN_COLAB_API_KEY, 5000)) {
    console.error(`[wake-qwen] Already alive at ${current.QWEN_COLAB_BASE_URL}`);
    process.exit(0);
  }

  // Prefer the user's already-running main Chromium DevToolsActivePort first
  let wsUrl = null;
  if (fs.existsSync(DEVTOOLS_FILE)) {
    try {
      const [port, wsPath] = fs.readFileSync(DEVTOOLS_FILE, "utf8").trim().split(/\r?\n/);
      if (port && wsPath) wsUrl = `ws://127.0.0.1:${port}${wsPath}`;
    } catch {}
  }
  if (!wsUrl) {
    wsUrl = await getDedicatedBrowserWsUrl();
  }
  if (!wsUrl) {
    console.error(
      `[wake-qwen] Could not connect to main Chromium (${CHROMIUM_PROFILE}). Enable chrome://inspect/#remote-debugging in Chromium once or restart Chromium with --remote-debugging-port=${CDP_PORT}.`,
    );
    process.exit(1);
  }

  const cdp = new CDPClient(wsUrl);
  await cdp.connect();

  try {
    const { targetInfos } = await cdp.send("Target.getTargets");
    let page = targetInfos.find((t) => t.type === "page" && t.url.includes(NOTEBOOK_ID));
    if (!page) {
      console.error(`[wake-qwen] Opening ${NOTEBOOK_URL} in Chromium...`);
      const { targetId } = await cdp.send("Target.createTarget", { url: NOTEBOOK_URL });
      page = { targetId };
      await sleep(8000);
    } else {
      console.error(`[wake-qwen] Found existing Colab tab (${page.targetId}).`);
    }

    console.error(`[wake-qwen] Activating Colab tab (${page.targetId})...`);
    await cdp.send("Target.activateTarget", { targetId: page.targetId }).catch(() => {});

    const { sessionId } = await cdp.send("Target.attachToTarget", {
      targetId: page.targetId,
      flatten: true,
    });

    // Wait for Colab cell UI to be ready (or detect Google sign-in redirect)
    for (let i = 0; i < 20; i++) {
      const state = await evalInSession(
        cdp,
        sessionId,
        "({href: location.href, cells: document.querySelectorAll('div.cell').length})",
      );
      if (state?.href?.includes("accounts.google.com")) {
        console.error(
          "[wake-qwen] Dedicated Chromium profile is not signed into Google yet. Sign in ONCE in the opened Chromium window, then re-run.",
        );
        process.exit(1);
      }
      if (state?.cells && state.cells > 0) break;
      await sleep(1000);
    }

    // Check if an output already exists and is live
    const existingEnv = await scanAllTargetsForEnv(cdp, sessionId);
    if (existingEnv && (await probeModels(existingEnv.QWEN_COLAB_BASE_URL, existingEnv.QWEN_COLAB_API_KEY, 5000))) {
      writeEnv(existingEnv);
      console.error(`[wake-qwen] Synced already-running Colab Qwen at ${existingEnv.QWEN_COLAB_BASE_URL}`);
      process.exit(0);
    }

    // Check if cell is already running; if not, click Run / trigger Ctrl+F9
    const isRunning = await evalInSession(
      cdp,
      sessionId,
      `(() => {
        const btn = document.querySelector('colab-run-button');
        const aria = btn?.getAttribute('aria-label') || btn?.shadowRoot?.querySelector('button')?.getAttribute('aria-label') || '';
        return /interrupt|stop|running/i.test(aria) || !!document.querySelector('.cell.running');
      })()`,
    );

    if (!isRunning) {
      console.error("[wake-qwen] Triggering Colab cell execution (A100 High-RAM)...");
      await evalInSession(
        cdp,
        sessionId,
        `(() => {
          const btn = document.querySelector('colab-run-button');
          if (btn) {
            const inner = btn.shadowRoot?.querySelector('button,[role=button]') || btn;
            inner.click();
            return 'clicked-run-button';
          }
          return 'no-run-button';
        })()`,
      );
      // Handle confirmation dialogs ("Run anyway", "Connect", "Connect to Google Drive")
      await sleep(2500);
      await evalInSession(
        cdp,
        sessionId,
        `(() => {
          for (const b of document.querySelectorAll('md-text-button, md-filled-button, mwc-button, button')) {
            const t = (b.innerText || b.textContent || '').trim();
            if (/^(run anyway|connect|connect to google drive)$/i.test(t)) { b.click(); return t; }
          }
          return null;
        })()`,
      );
    } else {
      console.error("[wake-qwen] Colab cell is already running; waiting for vLLM + tunnel URL...");
    }

    const deadline = Date.now() + WAKE_TIMEOUT_S * 1000;
    let lastLog = 0;
    let retriedMount = false;
    while (Date.now() < deadline) {
      // Auto-dismiss any mid-run Drive / runtime confirmation dialog
      const clickedDialog = await evalInSession(
        cdp,
        sessionId,
        `(() => {
          for (const b of document.querySelectorAll('md-text-button, md-filled-button, mwc-button, button')) {
            const t = (b.innerText || b.textContent || '').trim();
            if (/^(run anyway|connect|connect to google drive)$/i.test(t)) { b.click(); return t; }
          }
          return null;
        })()`,
      );
      if (clickedDialog) {
        console.error(`[wake-qwen] Clicked Colab dialog button: "${clickedDialog}"`);
        await sleep(2000);
      }

      // Handle any Google OAuth popup opened by drive.mount()
      try {
        const { targetInfos: allTargets } = await cdp.send("Target.getTargets");
        for (const pt of allTargets) {
          if (pt.type === "page" && pt.url.includes("accounts.google.com")) {
            const { sessionId: psid } = await cdp.send("Target.attachToTarget", {
              targetId: pt.targetId,
              flatten: true,
            });
            const acted = await evalInSession(
              cdp,
              psid,
              `(() => {
                const emailEl = document.querySelector('[data-identifier], [data-email]');
                if (emailEl) { emailEl.click(); return 'account'; }
                for (const b of document.querySelectorAll('button, [role=button]')) {
                  const t = (b.innerText || b.textContent || '').trim();
                  if (/^(continue|allow|next|sign in|yes)$/i.test(t)) { b.click(); return t; }
                }
                return null;
              })()`,
            );
            if (acted) console.error(`[wake-qwen] Handled Google OAuth popup: ${acted}`);
          }
        }
      } catch {}

      // If cell stopped (e.g. after mount timeout), re-trigger Run once
      const stillRunning = await evalInSession(
        cdp,
        sessionId,
        `(() => {
          const btn = document.querySelector('colab-run-button');
          const aria = btn?.getAttribute('aria-label') || btn?.shadowRoot?.querySelector('button')?.getAttribute('aria-label') || '';
          return /interrupt|stop|running/i.test(aria) || !!document.querySelector('.cell.running');
        })()`,
      );
      if (!stillRunning && !retriedMount) {
        retriedMount = true;
        console.error("[wake-qwen] Cell stopped before serving; re-triggering cell execution...");
        await evalInSession(
          cdp,
          sessionId,
          `(() => {
            const btn = document.querySelector('colab-run-button');
            const inner = btn?.shadowRoot?.querySelector('button,[role=button]') || btn;
            if (inner) inner.click();
          })()`,
        );
      }
      const found = await scanAllTargetsForEnv(cdp, sessionId);
      if (found && found.QWEN_COLAB_BASE_URL !== current.QWEN_COLAB_BASE_URL) {
        if (await probeModels(found.QWEN_COLAB_BASE_URL, found.QWEN_COLAB_API_KEY, 8000)) {
          writeEnv(found);
          console.error(`[wake-qwen] Ready! Updated ${ENV_FILE} -> ${found.QWEN_COLAB_BASE_URL}`);
          process.exit(0);
        }
      } else if (found) {
        // Even if URL matched old one (unlikely), verify /models
        if (await probeModels(found.QWEN_COLAB_BASE_URL, found.QWEN_COLAB_API_KEY, 8000)) {
          writeEnv(found);
          console.error(`[wake-qwen] Ready! Verified ${found.QWEN_COLAB_BASE_URL}`);
          process.exit(0);
        }
      }

      if (Date.now() - lastLog > 20000) {
        const status = await evalInSession(
          cdp,
          sessionId,
          "(document.querySelector('colab-connect-button')?.shadowRoot?.textContent || document.querySelector('colab-connect-button')?.textContent || '').replace(/\\s+/g,' ').trim().slice(0,60)",
        );
        console.error(`[wake-qwen] Waiting for vLLM boot... (runtime: ${status || 'connecting'})`);
        lastLog = Date.now();
      }
      await sleep(5000);
    }

    console.error(`[wake-qwen] Timed out after ${WAKE_TIMEOUT_S}s waiting for Colab Qwen.`);
    process.exit(1);
  } finally {
    cdp.close();
  }
}

function writeEnv(env) {
  const content = [
    `QWEN_COLAB_BASE_URL=${env.QWEN_COLAB_BASE_URL}`,
    `QWEN_COLAB_API_KEY=${env.QWEN_COLAB_API_KEY}`,
    `QWEN_COLAB_MODEL=${env.QWEN_COLAB_MODEL}`,
    `QWEN_COLAB_CONTEXT=${env.QWEN_COLAB_CONTEXT}`,
    "",
  ].join("\n");
  const tmp = `${ENV_FILE}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, content, { mode: 0o600 });
  fs.renameSync(tmp, ENV_FILE);
}

main().catch((err) => {
  console.error("[wake-qwen] Fatal:", err.message || err);
  process.exit(1);
});
