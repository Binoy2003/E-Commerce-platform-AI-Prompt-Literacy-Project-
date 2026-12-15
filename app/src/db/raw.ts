import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://haat:haat_local_dev@localhost:5432/haat";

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
