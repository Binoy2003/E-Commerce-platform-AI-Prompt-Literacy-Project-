"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
import {
  cartSyncRequestSchema,
  cartSyncResponseSchema,
  type CartSyncViewItem,
} from "@/lib/cart-sync-schema";
import type { DemoProduct } from "@/modules/catalog/demo-catalog";

const BagItemSchema = z.object({
  product: z.object({
    id: z.string(),
    slug: z.string(),
    heroImage: z.string(),
    titleEn: z.string(),
    titleBn: z.string(),
    altEn: z.string(),
    altBn: z.string(),
    sellerSlug: z.string().optional(),
    variants: z.array(
      z.object({
        sku: z.string(),
        pricePaisa: z.number(),
        stockCount: z.number(),
        compareAtPaisa: z.number().optional(),
      })
    ),
  }),
  sku: z.string(),
  variantId: z.string().uuid().optional(),
  variantLabelEn: z.string(),
  variantLabelBn: z.string(),
  unitPricePaisa: z.number().finite().nonnegative(),
  maxStock: z.number().int().positive(),
  qty: z.number().int().min(1),
  sellerName: z.string().optional(),
  sellerSlug: z.string().optional(),
});

export interface BagItem {
  product: DemoProduct;
  sku: string;
  /** DB `product_variants.id` when known — required for `syncWithServer()`. */
  variantId?: string;
  variantLabelEn: string;
  variantLabelBn: string;
  unitPricePaisa: number;
  maxStock: number;
  qty: number;
  sellerName?: string;
  sellerSlug?: string;
}

/** Result of pushing the local bag to `POST /api/cart/sync`. */
export interface BagSyncResult {
  items: CartSyncViewItem[];
  clampedCount: number;
}

interface BagContextValue {
  bag: BagItem[];
  bagCount: number;
  bagSubtotal: number;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  deliveryIdx: number;
  setDeliveryIdx: (idx: number) => void;
  addToBag: (product: DemoProduct, variantIdx?: number) => boolean;
  updateBagQty: (sku: string, delta: number) => void;
  removeFromBag: (sku: string) => void;
  clearBag: () => void;
  /**
   * Best-effort push of the local bag to `POST /api/cart/sync` (P3-11).
   * Never throws: returns `null` for guests (401), offline, or when nothing is synced;
   * otherwise reconciles quantities with the server (stock-clamped / hidden items drop out).
   */
  syncWithServer: () => Promise<BagSyncResult | null>;
}

const STORAGE_KEY = "haat-bag-v1";

const BagContext = createContext<BagContextValue | null>(null);

export function BagProvider({ children }: { children: ReactNode }) {
  const [bag, setBag] = useState<BagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [deliveryIdx, setDeliveryIdx] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (item): item is BagItem => {
              const result = BagItemSchema.safeParse(item);
              return result.success;
            }
          );
          setBag(valid);
        }
      }
    } catch {
      // Ignore malformed storage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage quota errors
    }
  }, [bag, hydrated]);

  const addToBag = useCallback((product: DemoProduct, variantIdx?: number): boolean => {
    const resolvedIdx =
      typeof variantIdx === "number"
        ? variantIdx
        : Math.max(
            0,
            product.variants.findIndex((v) => v.stockCount > 0)
          );
    const variant = product.variants[resolvedIdx] ?? product.variants[0];
    if (!variant || variant.stockCount <= 0) return false;

    setBag((prev) => {
      const existing = prev.find((i) => i.sku === variant.sku);
      if (existing) {
        if (existing.qty >= existing.maxStock) {
          return prev;
        }
        return prev.map((i) =>
          i.sku === variant.sku
            ? { ...i, qty: Math.min(i.maxStock, i.qty + 1) }
            : i
        );
      }
      return [
        ...prev,
        {
          product,
          sku: variant.sku,
          variantId: variant.variantId,
          variantLabelEn: variant.labelEn,
          variantLabelBn: variant.labelBn,
          unitPricePaisa: variant.pricePaisa,
          maxStock: variant.stockCount,
          qty: 1,
          sellerName: product.makerEn,
          sellerSlug: product.sellerSlug ?? product.makerEn,
        },
      ];
    });
    return true;
  }, []);

  const updateBagQty = useCallback((sku: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) => {
          if (item.sku !== sku) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return { ...item, qty: 0 };
          return { ...item, qty: Math.min(Math.max(1, item.maxStock), nextQty) };
        })
        .filter((item) => item.qty > 0)
    );
  }, []);

  const removeFromBag = useCallback((sku: string) => {
    setBag((prev) => prev.filter((item) => item.sku !== sku));
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
  }, []);

  const syncWithServer = useCallback(async (): Promise<BagSyncResult | null> => {
    const sendable = bag.filter(
      (item): item is BagItem & { variantId: string } =>
        typeof item.variantId === "string" && item.qty > 0
    );
    if (sendable.length === 0) return null;

    const sentQtyByVariantId = new Map<string, number>();
    for (const item of sendable) {
      sentQtyByVariantId.set(
        item.variantId,
        (sentQtyByVariantId.get(item.variantId) ?? 0) + item.qty
      );
    }

    const payload = cartSyncRequestSchema.safeParse({
      items: sendable.map((item) => ({
        variantId: item.variantId,
        quantity: Math.min(50, Math.max(1, item.qty)),
      })),
    });
    if (!payload.success) return null;

    try {
      const res = await fetch("/api/cart/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload.data),
      });

      // Guests are expected to stay on the localStorage cart — ignore silently
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        return null;
      }
      if (!res.ok) return null;

      const parsed = cartSyncResponseSchema.safeParse(await res.json());
      if (!parsed.success) return null;

      const serverByVariantId = new Map(
        parsed.data.items.map((item) => [item.variantId, item])
      );

      setBag((prev) =>
        prev
          .map((item): BagItem | null => {
            if (typeof item.variantId !== "string") return item;
            const sentQty = sentQtyByVariantId.get(item.variantId);
            if (sentQty === undefined) return item;
            const serverItem = serverByVariantId.get(item.variantId);
            // Server dropped it (hidden/unapproved) or marked it out-of-stock: mirror locally
            if (!serverItem || !serverItem.available) return null;
            // Guard against stale-response clobbering if qty was changed while in-flight
            if (item.qty !== sentQty) return item;
            return { ...item, qty: Math.min(item.qty, serverItem.quantity) };
          })
          .filter((item): item is BagItem => item !== null)
      );

      return parsed.data;
    } catch {
      // Offline or unreachable API: keep the guest localStorage cart untouched
      return null;
    }
  }, [bag]);

  const bagCount = useMemo(
    () => bag.reduce((sum, item) => sum + item.qty, 0),
    [bag]
  );
  const bagSubtotal = useMemo(
    () => bag.reduce((sum, item) => sum + item.unitPricePaisa * item.qty, 0),
    [bag]
  );

  const value = useMemo<BagContextValue>(
    () => ({
      bag,
      bagCount,
      bagSubtotal,
      bagOpen,
      setBagOpen,
      deliveryIdx,
      setDeliveryIdx,
      addToBag,
      updateBagQty,
      removeFromBag,
      clearBag,
      syncWithServer,
    }),
    [bag, bagCount, bagSubtotal, bagOpen, deliveryIdx, addToBag, updateBagQty, removeFromBag, clearBag, syncWithServer]
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagContextValue {
  const ctx = useContext(BagContext);
  if (!ctx) {
    throw new Error("useBag must be used within a BagProvider");
  }
  return ctx;
}
