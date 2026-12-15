#!/usr/bin/env node
/**
 * Zero-dependency idempotent database bootstrapper (ADR-008 / DEC-001).
 * Works identically inside hardened Docker runner containers (using `psql`) and
 * on developer machines (falling back to `psql` via DATABASE_URL).
 *
 * Applies SQL files in `src/db/migrations/` in sorted order, skipping `0002_demo_seed.sql`
 * unless HAAT_DEMO_MODE=isolated or HAAT_SEED_DEMO=1.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("[db-bootstrap] DATABASE_URL is required.");
  process.exit(1);
}

// Fail-closed runtime safety guard before touching the database
if (process.env.HAAT_DEMO_MODE === "isolated") {
  if (
    process.env.VERCEL_ENV === "production" ||
    (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith("sk_live_")) ||
    process.env.SSLCOMMERZ_SANDBOX === "false"
  ) {
    console.error("[db-bootstrap] FATAL: HAAT_DEMO_MODE=isolated cannot run with production credentials.");
    process.exit(1);
  }
}

const migrationsDir = path.resolve(process.cwd(), "src/db/migrations");
if (!fs.existsSync(migrationsDir)) {
  console.error(`[db-bootstrap] Migrations directory not found: ${migrationsDir}`);
  process.exit(1);
}

function runPsqlFile(filePath) {
  execFileSync("psql", [databaseUrl, "-v", "ON_ERROR_STOP=1", "-f", filePath], {
    stdio: "inherit",
  });
}

function runPsqlQuery(sql) {
  return execFileSync("psql", [databaseUrl, "-v", "ON_ERROR_STOP=1", "-tAc", sql], {
    encoding: "utf8",
  }).trim();
}

const shouldSeedDemo =
  process.env.HAAT_DEMO_MODE === "isolated" || process.env.HAAT_SEED_DEMO === "1";

const files = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

for (const file of files) {
  if (file.includes("demo_seed") && !shouldSeedDemo) {
    console.log(`[db-bootstrap] Skipping ${file} (not in isolated demo mode).`);
    continue;
  }

  let alreadyApplied = false;
  try {
    const check = runPsqlQuery(
      `SELECT 1 FROM public._haat_migrations WHERE name = '${file.replace(/'/g, "''")}'`
    );
    alreadyApplied = check === "1";
  } catch {
    // Table does not exist yet on first run
    alreadyApplied = false;
  }

  if (alreadyApplied) {
    console.log(`[db-bootstrap] Already applied: ${file}`);
    continue;
  }

  console.log(`[db-bootstrap] Applying ${file}...`);
  runPsqlFile(path.join(migrationsDir, file));
  runPsqlQuery(
    `INSERT INTO public._haat_migrations (name) VALUES ('${file.replace(/'/g, "''")}') ON CONFLICT DO NOTHING;`
  );
  console.log(`[db-bootstrap] Applied ${file}.`);
}

console.log("[db-bootstrap] Database bootstrap complete.");
