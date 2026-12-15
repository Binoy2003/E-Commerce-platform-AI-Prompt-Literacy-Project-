#!/usr/bin/env bash
# Single-Command All-in-One Demo Entrypoint (`ghcr.io/shtasin/haat-demo:latest`)
# Boots embedded PostgreSQL 16 + pgvector as `postgres` user, initializes schema/seed
# idempotently on first boot, then runs Next.js standalone as non-root `nextjs` user.

set -euo pipefail

# Fail-closed guard: demo all-in-one image must NEVER run in production mode
if [ "${VERCEL_ENV:-}" = "production" ] || [ "${VERCEL_ENV:-}" = "preview" ] || [[ "${STRIPE_SECRET_KEY:-}" == sk_live_* ]] || [ "${SSLCOMMERZ_SANDBOX:-true}" = "false" ]; then
  echo "[haat-demo] FATAL: All-in-one demo image cannot run with production credentials!" >&2
  exit 1
fi

PG_BIN="/usr/lib/postgresql/16/bin"

if [ ! -s "$PGDATA/PG_VERSION" ]; then
  echo "[haat-demo] First boot: initializing embedded PostgreSQL 16 data directory..."
  mkdir -p "$PGDATA" /var/run/postgresql
  chown -R postgres:postgres "$PGDATA" /var/run/postgresql
  chmod 700 "$PGDATA"
  gosu postgres "$PG_BIN/initdb" -D "$PGDATA" --encoding=UTF8 --locale=C.UTF-8 >/dev/null
fi

mkdir -p /var/run/postgresql
chown -R postgres:postgres /var/run/postgresql

echo "[haat-demo] Starting embedded PostgreSQL 16 (pgvector)..."
gosu postgres "$PG_BIN/pg_ctl" -D "$PGDATA" -o "-c listen_addresses='127.0.0.1' -c shared_buffers=64MB -c max_connections=40" -w start >/dev/null

APP_PID=""
cleanup() {
  if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
    echo "[haat-demo] Stopping Next.js server gracefully..."
    kill -TERM "$APP_PID" 2>/dev/null || true
    wait "$APP_PID" 2>/dev/null || true
  fi
  echo "[haat-demo] Shutting down embedded PostgreSQL..."
  gosu postgres "$PG_BIN/pg_ctl" -D "$PGDATA" -m fast -w stop >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

# Create role, database, and extensions idempotently
# Note: `haat` is the non-superuser DB owner with BYPASSRLS so migrations/auth/rate-limit work under FORCE RLS,
# while every request query via db.asUser()/asAnon() drops privileges via `SET LOCAL ROLE haat_app`/`haat_anon` (NOBYPASSRLS).
gosu postgres psql -v ON_ERROR_STOP=1 <<-SQL >/dev/null
  DO \$\$
  BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'haat') THEN
      CREATE ROLE haat LOGIN CREATEROLE BYPASSRLS PASSWORD 'haat_demo_local';
    ELSE
      ALTER ROLE haat WITH LOGIN CREATEROLE BYPASSRLS;
    END IF;
  END
  \$\$;
SQL

if ! gosu postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='haat'" | grep -q 1; then
  gosu postgres createdb -O haat haat
fi

gosu postgres psql -d haat -v ON_ERROR_STOP=1 -c "CREATE EXTENSION IF NOT EXISTS pgcrypto; CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE EXTENSION IF NOT EXISTS citext;" >/dev/null

if [ -f "./scripts/db-bootstrap.mjs" ]; then
  echo "[haat-demo] Running idempotent migrations & Bangladesh demo seed..."
  gosu nextjs node ./scripts/db-bootstrap.mjs
fi

echo "[haat-demo] Haat ready on http://0.0.0.0:${PORT:-3000} (Isolated Demo Mode — zero external keys needed!)"
gosu nextjs node server.js &
APP_PID=$!
wait "$APP_PID"
