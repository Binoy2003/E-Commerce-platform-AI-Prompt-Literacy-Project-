import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { env } from "@/env";
// eslint-disable-next-line no-restricted-imports -- Cron maintenance runs outside a user session and must update stock_reservations + rate_limit_buckets across all rows.
import { rawDb } from "@/db/raw";
import { verifyCronBearer } from "@/lib/cron-auth";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

async function runDailyMaintenance(): Promise<NextResponse> {
  try {
    const releasedRows = await rawDb.execute<{ id: string }>(sql`
      UPDATE public.stock_reservations
      SET released_at = now()
      WHERE released_at IS NULL AND expires_at < now()
      RETURNING id
    `);

    const deletedRows = await rawDb.execute<{ bucket_key: string }>(sql`
      DELETE FROM public.rate_limit_buckets
      WHERE window_reset_at < now()
      RETURNING bucket_key
    `);

    return NextResponse.json(
      {
        ok: true,
        releasedReservations: releasedRows.length,
        deletedRateLimits: deletedRows.length,
        ranAt: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error(
      "[cron/daily-maintenance] maintenance failed:",
      err instanceof Error ? err.message : "unknown error"
    );
    return NextResponse.json(
      { ok: false, error: "maintenance_failed" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

async function handleRequest(request: Request): Promise<NextResponse> {
  const authorized = verifyCronBearer(
    request.headers.get("authorization"),
    env.CRON_SECRET
  );

  if (!authorized) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  return runDailyMaintenance();
}

export async function GET(request: Request): Promise<NextResponse> {
  return handleRequest(request);
}

export async function POST(request: Request): Promise<NextResponse> {
  return handleRequest(request);
}
