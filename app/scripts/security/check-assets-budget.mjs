#!/usr/bin/env node
/**
 * BRAND_ASSETS.md Section 5 Automated Asset Budget, Pairing, SVG Safety & Reference Guard.
 * Verifies:
 *   1. Every file under app/public/assets/ obeys its exact byte cap (all raster & video formats).
 *   2. Every `.webm` video has a matching `.mp4` fallback and `-poster.webp` frame-0 poster.
 *   3. Every `.svg` file contains zero active content (`<script`, `on*=`, `<foreignObject`, `<!ENTITY`, `javascript:`, external URLs).
 *   4. Every `/assets/...` string referenced in app/src/ points to an existing regular file on disk.
 */
import fs from "node:fs";
import path from "node:path";

const appDir = process.cwd();
const assetsRoot = path.join(appDir, "public", "assets");
const srcRoot = path.join(appDir, "src");

const errors = [];
const allAssetRels = new Set();
let totalFiles = 0;

const RASTER_EXT = /\.(webp|avif|png|jpe?g)$/i;
const FORBIDDEN_SVG_PATTERNS = [
  /<script\b/i,
  /\bon[a-z]+\s*=/i,
  /<foreignObject\b/i,
  /<!ENTITY\b/i,
  /javascript:/i,
];

function checkSvgSafety(rel, fullPath) {
  const raw = fs.readFileSync(fullPath, "utf8");
  for (const pat of FORBIDDEN_SVG_PATTERNS) {
    if (pat.test(raw)) {
      errors.push(`Unsafe active SVG content (${pat}) in ${rel}`);
    }
  }
  const withoutXmlns = raw.replace(/\bxmlns(?::[a-z0-9_-]+)?\s*=\s*["'][^"']*["']/gi, "");
  if (/https?:\/\//i.test(withoutXmlns)) {
    errors.push(`External URL found inside SVG ${rel}`);
  }
}

function checkBudget(rel, bytes, fullPath) {
  if (rel.endsWith(".svg")) {
    checkSvgSafety(rel, fullPath);
  }

  if (rel.startsWith("products/") && RASTER_EXT.test(rel) && bytes > 80_000) {
    errors.push(`Product image over 80 KB cap: ${rel} (${bytes} B)`);
  } else if (rel.startsWith("editorial/") && RASTER_EXT.test(rel) && bytes > 140_000) {
    errors.push(`Editorial image over 140 KB cap: ${rel} (${bytes} B)`);
  } else if (rel === "brand/og-image.webp" && bytes > 140_000) {
    errors.push(`OG image over 140 KB cap: ${rel} (${bytes} B)`);
  } else if (rel.startsWith("brand/") && rel.endsWith(".svg") && bytes > 16_000) {
    errors.push(`Brand SVG over 16 KB cap: ${rel} (${bytes} B)`);
  } else if (
    (rel === "videos/hero-eid-poster.webp" ||
      rel === "videos/hero-eid-mobile-poster.webp" ||
      (rel.startsWith("videos/makers/") && rel.endsWith("-poster.webp"))) &&
    bytes > 120_000
  ) {
    errors.push(`Video poster over 120 KB cap: ${rel} (${bytes} B)`);
  } else if (rel === "videos/hero-eid-desktop.webm" && bytes > 2_200_000) {
    errors.push(`Desktop hero WebM over 2.2 MB cap: ${rel} (${bytes} B)`);
  } else if (rel === "videos/hero-eid-desktop.mp4" && bytes > 2_500_000) {
    errors.push(`Desktop hero MP4 over 2.5 MB cap: ${rel} (${bytes} B)`);
  } else if (rel === "videos/hero-eid-mobile.webm" && bytes > 1_000_000) {
    errors.push(`Mobile hero WebM over 1.0 MB cap: ${rel} (${bytes} B)`);
  } else if (rel === "videos/hero-eid-mobile.mp4" && bytes > 1_200_000) {
    errors.push(`Mobile hero MP4 over 1.2 MB cap: ${rel} (${bytes} B)`);
  } else if (rel.startsWith("videos/makers/") && rel.endsWith(".webm") && bytes > 1_200_000) {
    errors.push(`Maker loop WebM over 1.2 MB cap: ${rel} (${bytes} B)`);
  } else if (rel.startsWith("videos/makers/") && rel.endsWith(".mp4") && bytes > 1_500_000) {
    errors.push(`Maker loop MP4 over 1.5 MB cap: ${rel} (${bytes} B)`);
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
      allAssetRels.add(rel);
      checkBudget(rel, fs.statSync(full).size, full);
    }
  }
}

function checkVideoTrios() {
  for (const rel of allAssetRels) {
    if (!rel.endsWith(".webm")) continue;
    const mp4 = rel.replace(/\.webm$/, ".mp4");
    const poster =
      rel === "videos/hero-eid-desktop.webm"
        ? "videos/hero-eid-poster.webp"
        : rel.replace(/\.webm$/, "-poster.webp");
    if (!allAssetRels.has(mp4)) {
      errors.push(`Missing MP4 fallback ${mp4} for ${rel}`);
    }
    if (!allAssetRels.has(poster)) {
      errors.push(`Missing WebP poster ${poster} for ${rel}`);
    }
  }
}

let refsChecked = 0;
function walkSrc(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkSrc(full);
    else if (/\.(ts|tsx|css|sql|mjs|json)$/.test(entry.name)) {
      const content = fs.readFileSync(full, "utf8");
      const matches = content.match(/\/assets\/[a-zA-Z0-9._/-]+/g) ?? [];
      for (const m of matches) {
        refsChecked++;
        const diskPath = path.join(appDir, "public", m);
        if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
          errors.push(`Missing referenced asset file ${m} in ${path.relative(appDir, full)}`);
        }
      }
    }
  }
}

walkAssets(assetsRoot);
checkVideoTrios();
walkSrc(srcRoot);

if (errors.length > 0) {
  console.error("FAIL: Asset budget/safety/reference violations:");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

console.log(
  `PASS: All ${totalFiles} assets in public/assets/ within BRAND_ASSETS.md budgets, SVGs clean, video trios paired; ${refsChecked} source asset references verified.`
);
