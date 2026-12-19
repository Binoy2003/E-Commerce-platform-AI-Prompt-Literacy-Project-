import { NextResponse } from "next/server";
import { and, avg, count, desc, eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asAnon, asUser } from "@/db";
import { orders, products, reviews, sellers } from "@/db/schema";
import {
  createReviewSchema,
  productIdQuerySchema,
} from "@/lib/reviews-wishlist-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
} as const;

const WRITE_BUCKET_LIMIT = 10;
const WRITE_RATE_WINDOW_SECONDS = 300;
const MAX_REVIEWS_PER_RESPONSE = 100;

function reviewsJson<T>(body: T, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

interface ReviewView {
  id: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: Date;
  reviewerName: string;
}

function isDeliveredProductMatch(
  rows: Array<{ addressSnapshot: Record<string, string> | null }>,
  productId: string
): boolean {
  for (const row of rows) {
    const raw = row.addressSnapshot?.itemsJson;
    if (!raw) continue;

    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) continue;

      const matched = parsed.some((item) => {
        if (!item || typeof item !== "object") return false;
        return (item as { productId?: unknown }).productId === productId;
      });
      if (matched) return true;
    } catch {
      // Legacy/malformed snapshot — safely skip and default to unverified.
      continue;
    }
  }
  return false;
}

/**
 * GET /api/reviews?productId=<uuid>
 * Public read via the `haat_anon` RLS pool. Returns only display name and
 * verifiedPurchase flag — never reviewer email or other PII.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsedProductId = productIdQuerySchema.safeParse(
    searchParams.get("productId")
  );

  if (!parsedProductId.success) {
    return reviewsJson(
      { title: "Valid productId UUID is required", status: 400 },
      400
    );
  }

  const productId = parsedProductId.data;

  try {
    const result = await asAnon(async (tx) => {
      const [aggregate] = await tx
        .select({
          totalCount: count(),
          averageRating: avg(reviews.rating),
        })
        .from(reviews)
        .where(eq(reviews.productId, productId));

      const rows = await tx
        .select({
          id: reviews.id,
          rating: reviews.rating,
          title: reviews.title,
          body: reviews.body,
          verifiedPurchase: reviews.verifiedPurchase,
          createdAt: reviews.createdAt,
          reviewerName: sql<string>`COALESCE(public.haat_reviewer_display_name(${reviews.id}), 'Haat Buyer')`,
        })
        .from(reviews)
        .where(eq(reviews.productId, productId))
        .orderBy(desc(reviews.createdAt))
        .limit(MAX_REVIEWS_PER_RESPONSE);

      return { rows, aggregate };
    });

    const totalCount = Number(result.aggregate?.totalCount ?? 0);
    const rawAverage = Number(result.aggregate?.averageRating ?? 0);
    const averageRating =
      totalCount > 0 && Number.isFinite(rawAverage)
        ? Math.round(rawAverage * 100) / 100
        : 0;

    const reviewViews: ReviewView[] = result.rows.map((row) => ({
      id: row.id,
      rating: row.rating,
      title: row.title,
      body: row.body,
      verifiedPurchase: row.verifiedPurchase,
      createdAt: row.createdAt,
      reviewerName: row.reviewerName,
    }));

    return NextResponse.json(
      { reviews: reviewViews, averageRating, totalCount },
      { headers: PUBLIC_CACHE_HEADERS }
    );
  } catch (err) {
    console.error("[api/reviews] GET error:", err);
    return reviewsJson({ title: "Could not load reviews", status: 500 }, 500);
  }
}

/**
 * POST /api/reviews
 * Authenticated review creation. Sets verifiedPurchase only when the caller
 * has a delivered order containing the product (safely defaults to false).
 */
export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return reviewsJson({ title: originErr, status: 400 }, 400);
  }

  const session = await auth();
  if (!session?.user?.id) {
    return reviewsJson({ title: "Unauthorized", status: 401 }, 401);
  }

  const rl = await consumeRateLimit(
    `reviews:write:${session.user.id}`,
    WRITE_BUCKET_LIMIT,
    WRITE_RATE_WINDOW_SECONDS
  );
  if (!rl.allowed) {
    return reviewsJson(
      { title: "Too many review submissions. Please wait a moment.", status: 429 },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reviewsJson({ title: "Malformed JSON body", status: 400 }, 400);
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return reviewsJson(
      {
        title: "Invalid review payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      400
    );
  }

  const { productId, rating, title, body: reviewBody } = parsed.data;

  try {
    const result = await asUser(
      { userId: session.user.id, role: session.user.role },
      async (tx): Promise<
        | { kind: "product_not_found" }
        | {
            kind: "created";
            review: {
              id: string;
              productId: string;
              rating: number;
              title: string;
              body: string;
              verifiedPurchase: boolean;
              createdAt: Date;
            };
          }
      > => {
        const [product] = await tx
          .select({ id: products.id })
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

        if (!product) {
          return { kind: "product_not_found" };
        }

        let verifiedPurchase = false;
        try {
          const deliveredOrders = await tx
            .select({ addressSnapshot: orders.addressSnapshot })
            .from(orders)
            .where(
              and(
                eq(orders.userId, session.user.id),
                eq(orders.status, "delivered")
              )
            )
            .limit(50);

          verifiedPurchase = isDeliveredProductMatch(
            deliveredOrders,
            productId
          );
        } catch (verifyErr) {
          // Never fail the review submission if purchase verification is unavailable.
          console.warn("[api/reviews] Could not verify purchase:", verifyErr);
          verifiedPurchase = false;
        }

        const [created] = await tx
          .insert(reviews)
          .values({
            userId: session.user.id,
            productId,
            rating,
            title,
            body: reviewBody,
            verifiedPurchase,
          })
          .returning({
            id: reviews.id,
            productId: reviews.productId,
            rating: reviews.rating,
            title: reviews.title,
            body: reviews.body,
            verifiedPurchase: reviews.verifiedPurchase,
            createdAt: reviews.createdAt,
          });

        if (!created) {
          throw new Error("Review insert returned no row");
        }

        return { kind: "created", review: created };
      }
    );

    if (result.kind === "product_not_found") {
      return reviewsJson({ title: "Product not available", status: 404 }, 404);
    }

    return NextResponse.json(
      { review: result.review },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    const errCode = err as
      | { code?: string; cause?: { code?: string } }
      | null;
    const pgCode = errCode?.code ?? errCode?.cause?.code;

    if (pgCode === "23505") {
      return reviewsJson(
        { title: "You have already reviewed this product", status: 409 },
        409
      );
    }
    if (pgCode === "42501") {
      return reviewsJson(
        { title: "Forbidden: review access denied", status: 403 },
        403
      );
    }

    console.error("[api/reviews] POST error:", err);
    return reviewsJson(
      { title: "Could not submit review", status: 500 },
      500
    );
  }
}
