#!/usr/bin/env node
/**
 * BRAND_ASSETS.md Section 5 Automated Asset Budget & Reference Guard.
 * Verifies:
 *   1. Every file under app/public/assets/ obeys its exact byte cap.
 *   2. Every `/assets/...` string referenced in app/src/ exists on disk.
 */
import fs from "node:fs";
import path from "node:path";

const appDir = process.cwd();
const assetsRoot = path.join(appDir, "public", "assets");
const srcRoot = path.join(appDir, "src");

const errors = [];
let totalFiles = 0;

function checkBudget(rel, bytes) {
  if (rel.startsWith("products/") && rel.endsWith(".webp") && bytes > 80_000) {
    errors.push(`Product image over 80 KB cap: ${rel} (${bytes} B)`);
  } else if (rel.startsWith("editorial/") && rel.endsWith(".webp") && bytes > 140_000) {
    errors.push(`Editorial image over 140 KB cap: ${rel} (${bytes} B)`);
  } else if (rel === "videos/hero-eid-poster.webp" && bytes > 120_000) {
    errors.push(`Hero poster over 120 KB cap: ${rel} (${bytes} B)`);
  } else if (rel === "videos/hero-eid-desktop.webm" && bytes > 2_200_000) {
    errors.push(`Desktop hero WebM over 2.2 MB cap: ${rel} (${bytes} B)`);
  } else if (rel === "videos/hero-eid-mobile.webm" && bytes > 1_000_000) {
    errors.push(`Mobile hero WebM over 1.0 MB cap: ${rel} (${bytes} B)`);
  } else if (rel.startsWith("videos/makers/") && rel.endsWith(".webm") && bytes > 1_200_000) {
    errors.push(`Maker loop WebM over 1.2 MB cap: ${rel} (${bytes} B)`);
  } else if (rel.startsWith("empty-states/") && bytes > 8_000) {
    errors.push(`Empty-state SVG over 8 KB cap: ${rel} (${bytes} B)`);
  }
}

function walkAssets(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkAssets(full);
    else {
      totalFiles++;
      const rel = path.relative(assetsRoot, full).replace(/\\/g, "/");
      checkBudget(rel, fs.statSync(full).size);
    }
  }
}

let refsChecked = 0;
function walkSrc(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSrc(full);
    else if (/\.(ts|tsx|css|sql)$/.test(entry.name)) {
      const content = fs.readFileSync(full, "utf8");
      const matches = content.match(/\/assets\/[a-zA-Z0-9._/-]+/g) ?? [];
      for (const m of matches) {
        refsChecked++;
        const diskPath = path.join(appDir, "public", m);
        if (!fs.existsSync(diskPath)) {
          errors.push(`Missing referenced asset ${m} in ${path.relative(appDir, full)}`);
        }
      }
    }
  }
}

walkAssets(assetsRoot);
walkSrc(srcRoot);

if (errors.length > 0) {
  console.error("FAIL: Asset budget/reference violations:");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

console.log(
  `PASS: All ${totalFiles} assets in public/assets/ within BRAND_ASSETS.md budgets; ${refsChecked} source asset references verified.`
);
