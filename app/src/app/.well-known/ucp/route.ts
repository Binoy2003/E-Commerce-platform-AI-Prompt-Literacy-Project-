import { NextResponse } from "next/server";
import { buildUcpManifest } from "@/lib/agent-feed";

export const dynamic = "force-dynamic";

const UCP_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=600";
const NO_STORE = "no-store";

function resolveBaseUrl(request: Request): string {
  return new URL(request.url).origin;
}

export async function GET(request: Request) {
  try {
    const manifest = buildUcpManifest(resolveBaseUrl(request));
    return NextResponse.json(manifest, {
      headers: { "Cache-Control": UCP_CACHE_CONTROL },
    });
  } catch (err) {
    console.error("[agent/ucp] Failed to build UCP manifest:", err);
    return NextResponse.json(
      { error: "UCP manifest is temporarily unavailable." },
      { status: 500, headers: { "Cache-Control": NO_STORE } }
    );
  }
}
