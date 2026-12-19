import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { products, sellers, wishlistItems } from "@/db/schema";
import { toggleWishlistSchema } from "@/lib/reviews-wishlist-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Wishlist state is per-user and mutable: never cache it (SEC-06). */
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const READ_BUCKET_LIMIT = 120;
const WRITE_BUCKET_LIMIT = 60;
const RATE_WINDOW_SECONDS = 300;

function wishlistJson<T>(body: T, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

/** Explicit whitelist projection — private columns never leave the API. */
interface WishlistViewItem {
  productId: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  pricePaisa: number;
  compareAtPaisa: number | null;
  imageUrl: string | null;
  sellerNameEn: string;
  sellerNameBn: string;
  sellerSlug: string;
  createdAt: Date;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return wishlistJson({ title: "Unauthorized", status: 401 }, 401);
  }

  const rl = await consumeRateLimit(
    `wishlist:read:${session.user.id}`,
    READ_BUCKET_LIMIT,
    RATE_WINDOW_SECONDS
  );
  if (!rl.allowed) {
    return wishlistJson(
      { title: "Too many wishlist requests. Please wait a moment.", status: 429 },
      429
    );
  }

  try {
    const items = await asUser(
      { userId: session.user.id, role: session.user.role },
      async (tx): Promise<WishlistViewItem[]> => {
        const rows = await tx
          .select({
            productId: wishlistItems.productId,
            slug: products.slug,
            titleEn: products.titleEn,
            titleBn: products.titleBn,
            pricePaisa: products.basePricePaisa,
            compareAtPaisa: products.compareAtPaisa,
            imageUrl: sql<string | null>`(
              SELECT pi.url
              FROM public.product_images pi
              WHERE pi.product_id = ${products.id}
              ORDER BY CASE WHEN pi.kind = 'hero' THEN 0 ELSE 1 END, pi.position ASC
              LIMIT 1
            )`,
            sellerNameEn: sellers.name,
            sellerNameBn: sellers.nameBn,
            sellerSlug: sellers.slug,
            createdAt: wishlistItems.createdAt,
          })
          .from(wishlistItems)
          .innerJoin(products, eq(products.id, wishlistItems.productId))
          .innerJoin(sellers, eq(sellers.id, products.sellerId))
          .where(
            and(
              eq(wishlistItems.userId, session.user.id),
              eq(products.status, "active"),
              eq(sellers.status, "approved")
            )
          )
          .orderBy(desc(wishlistItems.createdAt));

        return rows;
      }
    );

    return NextResponse.json({ items }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error("[api/wishlist] GET error:", err);
    return wishlistJson({ title: "Could not load wishlist", status: 500 }, 500);
  }
}

export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return wishlistJson({ title: originErr, status: 400 }, 400);
  }

  const session = await auth();
  if (!session?.user?.id) {
    return wishlistJson({ title: "Unauthorized", status: 401 }, 401);
  }

  const rl = await consumeRateLimit(
    `wishlist:write:${session.user.id}`,
    WRITE_BUCKET_LIMIT,
    RATE_WINDOW_SECONDS
  );
  if (!rl.allowed) {
    return wishlistJson(
      { title: "Too many wishlist updates. Please wait a moment.", status: 429 },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return wishlistJson({ title: "Malformed JSON body", status: 400 }, 400);
  }

  const parsed = toggleWishlistSchema.safeParse(body);
  if (!parsed.success) {
    return wishlistJson(
      {
        title: "Invalid wishlist payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      400
    );
  }

  const { productId } = parsed.data;

  try {
    const result = await asUser(
      { userId: session.user.id, role: session.user.role },
      async (tx): Promise<
        | { kind: "product_not_found" }
        | { kind: "toggled"; wishlisted: boolean }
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

        const [existing] = await tx
          .select({ productId: wishlistItems.productId })
          .from(wishlistItems)
          .where(
            and(
              eq(wishlistItems.userId, session.user.id),
              eq(wishlistItems.productId, productId)
            )
          )
          .limit(1);

        if (existing) {
          await tx
            .delete(wishlistItems)
            .where(
              and(
                eq(wishlistItems.userId, session.user.id),
                eq(wishlistItems.productId, productId)
              )
            );
          return { kind: "toggled", wishlisted: false };
        }

        await tx.insert(wishlistItems).values({
          userId: session.user.id,
          productId,
        });
        return { kind: "toggled", wishlisted: true };
      }
    );

    if (result.kind === "product_not_found") {
      return wishlistJson(
        { title: "Product not available", status: 404 },
        404
      );
    }

    return NextResponse.json(
      { wishlisted: result.wishlisted, productId },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: unknown) {
    const errCode = err as
      | { code?: string; cause?: { code?: string } }
      | null;
    const pgCode = errCode?.code ?? errCode?.cause?.code;

    if (pgCode === "42501") {
      return wishlistJson(
        { title: "Forbidden: wishlist access denied", status: 403 },
        403
      );
    }
    if (pgCode === "23505") {
      return wishlistJson(
        { title: "Wishlist was updated concurrently; please retry", status: 409 },
        409
      );
    }
    console.error("[api/wishlist] POST error:", err);
    return wishlistJson(
      { title: "Could not update wishlist", status: 500 },
      500
    );
  }
}
