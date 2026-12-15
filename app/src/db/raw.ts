import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "@/env";
import * as schema from "./schema";

function resolveDatabaseUrl(): string {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (
    env.HAAT_DEMO_MODE === "isolated" ||
    env.NODE_ENV !== "production" ||
    process.env.SKIP_ENV_VALIDATION === "1" ||
    process.env.SKIP_ENV_VALIDATION === "true"
  ) {
    return "postgresql://haat:haat_local_dev@localhost:5432/haat";
  }
  throw new Error("FATAL: DATABASE_URL is required in production.");
}

const connectionString = resolveDatabaseUrl();

const globalForDb = globalThis as unknown as {
  haatPgClient?: ReturnType<typeof postgres>;
};

export const pgClient =
  globalForDb.haatPgClient ??
  postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 5,
    prepare: false, // Required for Supabase PgBouncer :6543 transaction pooling (ADR-008)
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.haatPgClient = pgClient;
}

export const rawDb = drizzle(pgClient, { schema });
