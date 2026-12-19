import { NextResponse } from "next/server";
import { buildLlmsTxt } from "@/lib/agent-feed";
import { getFeaturedStorefrontCategories } from "@/modules/catalog/queries";

export const dynamic = "force-dynamic";

const LLMS_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=600";
const NO_STORE = "no-store";

function resolveBaseUrl(request: Request): string {
  return new URL(request.url).origin;
}

async function handleLlmsRequest(request: Request): Promise<NextResponse> {
  const { categories } = await getFeaturedStorefrontCategories();
  const body = buildLlmsTxt(
    resolveBaseUrl(request),
    categories.map(({ slug, nameEn, nameBn }) => ({ slug, nameEn, nameBn }))
  );

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": LLMS_CACHE_CONTROL,
    },
  });
}

export async function GET(request: Request) {
  try {
    return await handleLlmsRequest(request);
  } catch (err) {
    console.error("[llms.txt] Failed to build store guide:", err);
    return new NextResponse("Store guide is temporarily unavailable.", {
      status: 500,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": NO_STORE,
      },
    });
  }
}
