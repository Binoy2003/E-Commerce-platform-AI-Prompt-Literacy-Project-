import "server-only";
import { sql } from "drizzle-orm";
import { rawDb } from "./raw";
import * as schema from "./schema";

export type HaatRole = "anon" | "customer" | "seller" | "admin";

export interface DbSessionContext {
  userId: string;
  role: Exclude<HaatRole, "anon">;
}

type DrizzleTx = Parameters<Parameters<typeof rawDb.transaction>[0]>[0];

/**
 * ADR-008 Portable Transaction-Scoped RLS Executor:
 * Runs EVERY authenticated query under `SET LOCAL ROLE haat_app` with transaction-local
 * `app.current_user_id` and `app.current_user_role` so Supabase PgBouncer (:6543) and
 * local Docker Postgres 16 enforce identical RLS with zero cross-tenant connection leakage.
 */
export async function asUser<T>(
  session: DbSessionContext,
  callback: (tx: DrizzleTx) => Promise<T>
): Promise<T> {
  return rawDb.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL ROLE haat_app`);
    await tx.execute(
      sql`SELECT set_config('app.current_user_id', ${session.userId}, true)`
    );
    await tx.execute(
      sql`SELECT set_config('app.current_user_role', ${session.role}, true)`
    );
    return callback(tx);
  });
}

/**
 * ADR-008 Read-Only Public Catalog Pool (`haat_anon`):
 * Enforces `SET LOCAL ROLE haat_anon` so unauthenticated public storefront routes can ONLY
 * read active products, approved sellers, and categories (zero access to private tables).
 */
export async function asAnon<T>(
  callback: (tx: DrizzleTx) => Promise<T>
): Promise<T> {
  return rawDb.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL ROLE haat_anon`);
    await tx.execute(sql`SELECT set_config('app.current_user_id', '', true)`);
    await tx.execute(sql`SELECT set_config('app.current_user_role', 'anon', true)`);
    return callback(tx);
  });
}

export async function checkDatabaseHealth(): Promise<{
  ok: boolean;
  latencyMs: number;
}> {
  const start = Date.now();
  try {
    await rawDb.execute(sql`SELECT 1`);
    return { ok: true, latencyMs: Date.now() - start };
  } catch {
    return { ok: false, latencyMs: Date.now() - start };
  }
}

export { schema };
