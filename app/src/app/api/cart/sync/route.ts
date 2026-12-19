import { NextResponse } from "next/server";
import { and, asc, eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import {
  cartItems,
  carts,
  inventory,
  productVariants,
  products,
  sellers,
} from "@/db/schema";
import {
  cartSyncRequestSchema,
  type CartSyncViewItem,
} from "@/lib/cart-sync-schema";
import { assertSameOriginJson, consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Cart state is per-user and mutable: never cache it (SEC-06 / NFR-UX-05). */
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const READ_BUCKET_LIMIT = 120;
const WRITE_BUCKET_LIMIT = 60;
const RATE_WINDOW_SECONDS = 300;

/** Derives the Drizzle transaction type from `asUser()` without touching `@/db/raw`. */
type DbTx = Parameters<Parameters<typeof asUser>[1]>[0];

interface CartJoinRow {
  variantId: string;
  productId: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  variantLabelEn: string;
  variantLabelBn: string;
  sellerId: string;
  sellerNameEn: string;
  sellerNameBn: string;
  unitPricePaisa: number;
  quantity: number;
  onHand: number | null;
  reserved: number | null;
}

function cartJson<T>(body: T, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

/** Explicit whitelist projection — private columns (min_negotiable_price_paisa, owner_id…) never leave. */
function toViewItem(row: CartJoinRow): CartSyncViewItem {
  const available = (row.onHand ?? 0) - (row.reserved ?? 0) > 0;
  return {
    variantId: row.variantId,
    productId: row.productId,
    slug: row.slug,
    titleEn: row.titleEn,
    titleBn: row.titleBn,
    variantLabelEn: row.variantLabelEn,
    variantLabelBn: row.variantLabelBn,
    sellerId: row.sellerId,
    sellerNameEn: row.sellerNameEn,
    sellerNameBn: row.sellerNameBn,
    unitPricePaisa: row.unitPricePaisa,
    quantity: row.quantity,
    available,
  };
}

/** Reads one caller-owned cart as joined rows (RLS scopes `cart_items` to the session user). */
async function readCartRows(tx: DbTx, cartId: string): Promise<CartJoinRow[]> {
  return tx
    .select({
      variantId: productVariants.id,
      productId: products.id,
      slug: products.slug,
      titleEn: products.titleEn,
      titleBn: products.titleBn,
      variantLabelEn: productVariants.labelEn,
      variantLabelBn: productVariants.labelBn,
      sellerId: sellers.id,
      sellerNameEn: sellers.name,
      sellerNameBn: sellers.nameBn,
      unitPricePaisa: productVariants.pricePaisa,
      quantity: cartItems.qty,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .innerJoin(sellers, eq(sellers.id, products.sellerId))
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
    .where(
      and(
        eq(cartItems.cartId, cartId),
        eq(products.status, "active"),
        eq(sellers.status, "approved")
      )
    )
    .orderBy(asc(products.titleEn), asc(productVariants.sku));
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return cartJson({ title: "Unauthorized", status: 401 }, 401);
  }

  const rl = await consumeRateLimit(
    `cart:sync:read:${session.user.id}`,
    READ_BUCKET_LIMIT,
    RATE_WINDOW_SECONDS
  );
  if (!rl.allowed) {
    return cartJson(
      { title: "Too many cart requests. Please wait a moment.", status: 429 },
      429
    );
  }

  try {
    const items = await asUser(
      { userId: session.user.id, role: session.user.role },
      async (tx): Promise<CartSyncViewItem[]> => {
        const [cart] = await tx
          .select({ id: carts.id })
          .from(carts)
          .where(eq(carts.userId, session.user.id))
          .orderBy(asc(carts.updatedAt), asc(carts.id))
          .limit(1);

        if (!cart) return [];

        const rows = await readCartRows(tx, cart.id);
        return rows.map(toViewItem);
      }
    );

    return NextResponse.json({ items }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error("[api/cart/sync] GET error:", err);
    return cartJson({ title: "Could not load cart", status: 500 }, 500);
  }
}

export async function POST(request: Request) {
  const originErr = assertSameOriginJson(request);
  if (originErr) {
    return cartJson({ title: originErr, status: 400 }, 400);
  }

  const session = await auth();
  if (!session?.user?.id) {
    return cartJson({ title: "Unauthorized", status: 401 }, 401);
  }

  const rl = await consumeRateLimit(
    `cart:sync:write:${session.user.id}`,
    WRITE_BUCKET_LIMIT,
    RATE_WINDOW_SECONDS
  );
  if (!rl.allowed) {
    return cartJson(
      { title: "Too many cart updates. Please wait a moment.", status: 429 },
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return cartJson({ title: "Malformed JSON body", status: 400 }, 400);
  }

  const parsed = cartSyncRequestSchema.safeParse(body);
  if (!parsed.success) {
    return cartJson(
      {
        title: "Invalid cart sync payload",
        status: 400,
        errors: parsed.error.flatten().fieldErrors,
      },
      400
    );
  }

  // Aggregate duplicate variant ids and lock a deterministic order (avoids deadlocks)
  const qtyByVariant = new Map<string, number>();
  for (const item of parsed.data.items) {
    qtyByVariant.set(
      item.variantId,
      Math.min(50, (qtyByVariant.get(item.variantId) ?? 0) + item.quantity)
    );
  }
  const incoming = Array.from(qtyByVariant.entries()).sort(([a], [b]) =>
    a.localeCompare(b)
  );

  try {
    const result = await asUser(
      { userId: session.user.id, role: session.user.role },
      async (tx) => {
        await tx
          .insert(carts)
          .values({ userId: session.user.id })
          .onConflictDoNothing({
            target: carts.userId,
            where: sql`${carts.userId} IS NOT NULL`,
          });

        const [cart] = await tx
          .select({ id: carts.id })
          .from(carts)
          .where(eq(carts.userId, session.user.id))
          .orderBy(asc(carts.updatedAt), asc(carts.id))
          .limit(1);

        if (!cart) {
          throw new Error("Cart creation returned no row");
        }
        const cartId = cart.id;

        let clampedCount = 0;

        for (const [variantId, quantity] of incoming) {
          const [row] = await tx
            .select({
              variantId: productVariants.id,
              productId: products.id,
              slug: products.slug,
              titleEn: products.titleEn,
              titleBn: products.titleBn,
              variantLabelEn: productVariants.labelEn,
              variantLabelBn: productVariants.labelBn,
              sellerId: sellers.id,
              sellerNameEn: sellers.name,
              sellerNameBn: sellers.nameBn,
              unitPricePaisa: productVariants.pricePaisa,
              onHand: inventory.onHand,
              reserved: inventory.reserved,
            })
            .from(productVariants)
            .innerJoin(products, eq(products.id, productVariants.productId))
            .innerJoin(sellers, eq(sellers.id, products.sellerId))
            .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
            .where(
              and(
                eq(productVariants.id, variantId),
                eq(products.status, "active"),
                eq(sellers.status, "approved")
              )
            )
            .limit(1);

          // Invisible variant (draft/archived product, unapproved seller, or unknown id):
          // delete any stale row in this cart, count as clamped, and skip.
          if (!row) {
            await tx
              .delete(cartItems)
              .where(
                and(
                  eq(cartItems.cartId, cartId),
                  eq(cartItems.variantId, variantId)
                )
              );
            clampedCount += 1;
            continue;
          }

          const available = Math.max(0, (row.onHand ?? 0) - (row.reserved ?? 0));
          if (available <= 0) {
            await tx
              .delete(cartItems)
              .where(
                and(
                  eq(cartItems.cartId, cartId),
                  eq(cartItems.variantId, variantId)
                )
              );
            clampedCount += 1;
            continue;
          }

          const finalQty = Math.min(quantity, available);
          if (finalQty < quantity) {
            clampedCount += 1;
          }

          await tx
            .insert(cartItems)
            .values({ cartId, variantId, qty: finalQty })
            .onConflictDoUpdate({
              target: [cartItems.cartId, cartItems.variantId],
              set: { qty: finalQty },
            });
        }

        const rows = await readCartRows(tx, cartId);
        return { items: rows.map(toViewItem), clampedCount };
      }
    );

    return NextResponse.json(result, { headers: NO_STORE_HEADERS });
  } catch (err: unknown) {
    const pgCode =
      (err as { code?: string } | null)?.code ??
      (err instanceof Error
        ? (err.cause as { code?: string } | null)?.code
        : undefined);
    if (pgCode === "42501") {
      return cartJson({ title: "Forbidden: cart access denied", status: 403 }, 403);
    }
    console.error("[api/cart/sync] POST error:", err);
    return cartJson({ title: "Could not sync cart", status: 500 }, 500);
  }
}
