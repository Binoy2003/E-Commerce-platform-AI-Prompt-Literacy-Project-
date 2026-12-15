#!/usr/bin/env node
/**
 * BRAND_ASSETS.md Guard:
 * Ensures ZERO raw #hex colors exist in app/src (.ts / .tsx) outside globals.css.
 */
import fs from "node:fs";
import path from "node:path";

const srcDir = path.resolve(process.cwd(), "src");
const HEX_RE = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
const violations = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
      const content = fs.readFileSync(full, "utf8");
      const lines = content.split("\n");
      lines.forEach((line, idx) => {
        if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
        const matches = line.match(HEX_RE);
        if (matches) {
          violations.push(`${path.relative(process.cwd(), full)}:${idx + 1} -> ${matches.join(", ")}`);
        }
      });
    }
  }
}

walk(srcDir);

if (violations.length > 0) {
  console.error("FAIL: Raw hex colors found outside src/app/globals.css (violates BRAND_ASSETS.md):");
  for (const v of violations) console.error("  " + v);
  process.exit(1);
}

console.log("PASS: 0 raw hex colors found across app/src/**/*.{ts,tsx}.");
