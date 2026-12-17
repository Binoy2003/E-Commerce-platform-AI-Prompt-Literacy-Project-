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
  variantLabelEn: string;
  variantLabelBn: string;
  unitPricePaisa: number;
  maxStock: number;
  qty: number;
  sellerName?: string;
  sellerSlug?: string;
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
    }),
    [bag, bagCount, bagSubtotal, bagOpen, deliveryIdx, addToBag, updateBagQty, removeFromBag, clearBag]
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
