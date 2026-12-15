import { NextResponse } from "next/server";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { checkDatabaseHealth } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const isIsolatedDemo = assertSafeRuntimeMode();
  const db = await checkDatabaseHealth();

  const status = db.ok ? "ok" : "degraded";
  return NextResponse.json(
    {
      status,
      service: "haat-web",
      mode: isIsolatedDemo ? "isolated_demo" : "standard",
      timestamp: new Date().toISOString(),
      timezone: "Asia/Dhaka",
      checks: {
        database: db.ok ? "ok" : "unavailable",
        latencyMs: db.latencyMs,
      },
    },
    {
      status: db.ok ? 200 : 503,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
