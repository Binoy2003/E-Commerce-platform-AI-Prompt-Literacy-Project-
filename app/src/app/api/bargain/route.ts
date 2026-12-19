import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
// eslint-disable-next-line no-restricted-imports -- Dor-Dam needs the server-only min_negotiable_price_paisa column, which haat_anon RLS intentionally hides from public routes.
import { rawDb } from "@/db/raw";
import { products, sellers } from "@/db/schema";
import {
  bargainRequestSchema,
  evaluateDorDamOffer,
  type DorDamResult,
} from "@/lib/dor-dam";
import { ALL_DEMO_PRODUCTS } from "@/modules/catalog/demo-catalog";
import {
  assertSameOriginJson,
  consumeRateLimit,
  extractClientIp,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Bargain responses are user-specific and must never be cached (SEC-06). */
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const BARGAIN_RATE_LIMIT = 20;
const BARGAIN_RATE_WINDOW_SECONDS = 60;

interface ProductPricing {
  basePricePaisa: number;
  minNegotiablePricePaisa: number | null;
}

function jsonResponse(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

function demoProductPricing(productId: string): ProductPricing | null {
  const product = ALL_DEMO_PRODUCTS.find((item) => item.id === productId);
  if (!product) return null;
  return {
    basePricePaisa: product.pricePaisa,
    // Offline demo floor: 90% of the asking price (strictly server-side).
    minNegotiablePricePaisa: Math.max(100, Math.round(product.pricePaisa * 0.9)),
  };
}

async function loadProductPricing(productId: string): Promise<ProductPricing | null> {
  // Static fallback is permitted ONLY for SKIP_ENV_VALIDATION === "1" (offline demo/build).
  if (process.env.SKIP_ENV_VALIDATION === "1") {
    return demoProductPricing(productId);
  }

  const [row] = await rawDb
    .select({
      basePricePaisa: products.basePricePaisa,
      minNegotiablePricePaisa: products.minNegotiablePricePaisa,
    })
    .from(products)
    .innerJoin(sellers, eq(sellers.id, products.sellerId))
    .where(
      and(
        eq(products.id, productId),
        eq(products.status, "active"),
        eq(sellers.status, "approved")
      )
    )
    .limit(1);

  if (!row) return null;

  return {
    basePricePaisa: row.basePricePaisa,
    minNegotiablePricePaisa: row.minNegotiablePricePaisa ?? null,
  };
}

/**
 * POST /api/bargain
 * Deterministic floor-clamped 3-round Bangladeshi Haat Dor-Dam engine.
 * Reads authoritative base/minimum prices via rawDb because `haat_anon` is
 * intentionally denied SELECT on `products.min_negotiable_price_paisa`.
 * The response whitelists only public Dor-Dam fields — the floor never leaves.
 */
export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return jsonResponse({ error: originErr }, 400);
  }

  const ip = extractClientIp(request);
  const rateLimit = await consumeRateLimit(
    `bargain:ip:${ip}`,
    BARGAIN_RATE_LIMIT,
    BARGAIN_RATE_WINDOW_SECONDS
  );
  if (!rateLimit.allowed) {
    return jsonResponse({ error: "rate_limited" }, 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const parsed = bargainRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      {
        error: "invalid_request",
        fields: parsed.error.flatten().fieldErrors,
      },
      400
    );
  }

  const { productId, offerPaisa, round, locale } = parsed.data;

  try {
    const pricing = await loadProductPricing(productId);
    if (!pricing) {
      return jsonResponse({ error: "product_not_found" }, 404);
    }

    const result: DorDamResult = evaluateDorDamOffer({
      basePricePaisa: pricing.basePricePaisa,
      minNegotiablePricePaisa: pricing.minNegotiablePricePaisa,
      offerPaisa,
      round,
      locale,
    });

    // Explicit public whitelist — never includes minNegotiablePricePaisa.
    return jsonResponse({
      status: result.status,
      counterOfferPaisa: result.counterOfferPaisa,
      discountPaisa: result.discountPaisa,
      message: result.message,
      finalRound: result.finalRound,
    });
  } catch (err: unknown) {
    console.error("[api/bargain] POST error:", err);
    return jsonResponse({ error: "bargain_unavailable" }, 500);
  }
}
