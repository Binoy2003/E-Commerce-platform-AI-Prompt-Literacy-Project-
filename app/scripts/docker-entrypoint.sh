#!/usr/bin/env sh
# Entrypoint for hardened Haat Next.js container (Dockerfile + docker-compose)
# 1. Waits for Postgres readiness
# 2. Ensures required Postgres extensions (vector, pg_trgm, citext)
# 3. Runs idempotent migrations + optional demo seed when AUTO_MIGRATE=1 (default)
# 4. Hands off cleanly to `node server.js` (PID 1 signal forwarding via exec)

set -eu

if [ -n "${DATABASE_URL:-}" ]; then
  echo "[haat-boot] Waiting for PostgreSQL..."
  ATTEMPTS=0
  until pg_isready -d "$DATABASE_URL" >/dev/null 2>&1; do
    ATTEMPTS=$((ATTEMPTS + 1))
    if [ "$ATTEMPTS" -ge 30 ]; then
      echo "[haat-boot] ERROR: PostgreSQL unreachable after 30 attempts." >&2
      exit 1
    fi
    sleep 1
  done
  echo "[haat-boot] PostgreSQL is ready."

  # Create required extensions safely (ignore permission errors on managed DBs where pre-enabled)
  psql "$DATABASE_URL" -v ON_ERROR_STOP=0 -c "CREATE EXTENSION IF NOT EXISTS pgcrypto; CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE EXTENSION IF NOT EXISTS citext;" >/dev/null 2>&1 || true

  if [ "${AUTO_MIGRATE:-1}" = "1" ] && [ -f "./scripts/db-bootstrap.mjs" ]; then
    echo "[haat-boot] Running idempotent migrations & seed check..."
    node ./scripts/db-bootstrap.mjs
  fi
fi

echo "[haat-boot] Starting Haat on http://${HOSTNAME:-0.0.0.0}:${PORT:-3000} (mode=${HAAT_DEMO_MODE:-standard})"
exec "$@"
