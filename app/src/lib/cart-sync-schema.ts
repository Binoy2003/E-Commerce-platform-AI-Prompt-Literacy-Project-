import { z } from "zod";

/**
 * Shared contract for the DB-backed cart sync endpoint (`GET`/`POST /api/cart/sync`,
 * P2-05 / P3-11).
 *
 * Pure module: no `server-only`, no database or Node-only imports, so it can be
 * imported safely by API routes, client components (`BagContext`) and unit tests.
 */

export const cartSyncItemSchema = z.object({
  variantId: z.string().uuid("Invalid variant ID"),
  quantity: z.number().int().min(1).max(50),
});

export const cartSyncRequestSchema = z
  .object({
    items: z.array(cartSyncItemSchema).max(50),
  })
  .strict();

export type CartSyncItem = z.infer<typeof cartSyncItemSchema>;
export type CartSyncRequest = z.infer<typeof cartSyncRequestSchema>;

/** Whitelisted cart line shape returned by `/api/cart/sync` (never leaks private columns). */
export const cartSyncViewItemSchema = z
  .object({
    variantId: z.string().uuid(),
    productId: z.string().uuid(),
    slug: z.string(),
    titleEn: z.string(),
    titleBn: z.string(),
    variantLabelEn: z.string(),
    variantLabelBn: z.string(),
    sellerId: z.string().uuid(),
    sellerNameEn: z.string(),
    sellerNameBn: z.string(),
    unitPricePaisa: z.number().int().nonnegative(),
    quantity: z.number().int().min(1),
    available: z.boolean(),
  })
  .strict();

export type CartSyncViewItem = z.infer<typeof cartSyncViewItemSchema>;

export const cartSyncResponseSchema = z
  .object({
    items: z.array(cartSyncViewItemSchema),
    clampedCount: z.number().int().min(0),
  })
  .strict();

export type CartSyncResponse = z.infer<typeof cartSyncResponseSchema>;

/**
 * Per-seller free-shipping threshold: ৳2,500 = 250,000 paisa.
 * Mirrors `BD_FREE_SHIPPING_THRESHOLD_PAISA` in `@/lib/format`
 * (parity is asserted in `cart-sync-schema.test.ts`).
 */
export const FREE_SHIPPING_THRESHOLD_PAISA = 250_000;

export interface SellerFreeShippingProgress {
  /** Taka still needed to unlock free delivery for this seller (0 once qualified). */
  remainingPaisa: number;
  /** Whole-number progress percentage clamped to 0–100. */
  percent: number;
  /** True once the seller subtotal reaches the free-shipping threshold. */
  qualified: boolean;
}

/**
 * Pure per-seller free-shipping progress helper for the Bag drawer progress bar.
 * Non-finite or negative subtotals are treated as 0; percentages are clamped to 0–100.
 */
export function computeSellerFreeShippingProgress(
  subtotalPaisa: number
): SellerFreeShippingProgress {
  const safeSubtotal = Number.isFinite(subtotalPaisa)
    ? Math.max(0, Math.round(subtotalPaisa))
    : 0;

  const remainingPaisa = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_PAISA - safeSubtotal
  );
  const qualified = safeSubtotal >= FREE_SHIPPING_THRESHOLD_PAISA;
  const rawPercent = Math.floor(
    (safeSubtotal / FREE_SHIPPING_THRESHOLD_PAISA) * 100
  );
  const percent = qualified
    ? 100
    : Math.min(99, Math.max(0, rawPercent));

  return {
    remainingPaisa,
    percent,
    qualified,
  };
}
