"use client";

import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Minus, Plus, Trash2, Truck, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { DEMO_BD_DISTRICTS } from "@/lib/bd-delivery";
import {
  computeSellerFreeShippingProgress,
  FREE_SHIPPING_THRESHOLD_PAISA,
  type SellerFreeShippingProgress,
} from "@/lib/cart-sync-schema";
import { estimateBdShippingPaisa, formatPaisaToBdt } from "@/lib/format";
import { useBag, type BagItem } from "./BagContext";

export function BagDrawer({ locale }: { locale: "en" | "bn" }) {
  const tBag = useTranslations("bag");
  const tPdp = useTranslations("pdp");
  const {
    bag,
    bagCount,
    bagSubtotal,
    bagOpen,
    setBagOpen,
    deliveryIdx,
    setDeliveryIdx,
    updateBagQty,
    removeFromBag,
    syncWithServer,
  } = useBag();

  useEffect(() => {
    if (!bagOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setBagOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bagOpen, setBagOpen]);

  // P3-11: push the local bag to `/api/cart/sync` once per drawer open (no-op for guests/static demo items)
  const lastSyncedOpenRef = useRef(false);
  useEffect(() => {
    if (bagOpen === lastSyncedOpenRef.current) return;
    lastSyncedOpenRef.current = bagOpen;
    if (!bagOpen) return;
    if (!bag.some((item) => typeof item.variantId === "string")) return;
    void syncWithServer();
  }, [bagOpen, bag, syncWithServer]);

  const activeDelivery = DEMO_BD_DISTRICTS[deliveryIdx] ?? DEMO_BD_DISTRICTS[0]!;
  
  // Group bag items by seller for per-seller shipping calculation
  const itemsBySeller = useMemo(() => {
    const map = new Map<string, BagItem[]>();
    bag.forEach((item) => {
      const key = item.sellerSlug ?? "unknown";
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(item);
    });
    return map;
  }, [bag]);

  const sellerShippingInfo = useMemo(() => {
    const info = new Map<
      string,
      {
        sellerName: string;
        subtotal: number;
        shipping: number;
        progress: SellerFreeShippingProgress;
      }
    >();
    itemsBySeller.forEach((items, sellerSlug) => {
      const subtotal = items.reduce((sum, item) => sum + item.unitPricePaisa * item.qty, 0);
      const deliveryEst = estimateBdShippingPaisa(
        activeDelivery.division,
        activeDelivery.district,
        activeDelivery.upazila
      );
      const shipping =
        subtotal >= FREE_SHIPPING_THRESHOLD_PAISA ? 0 : deliveryEst.feePaisa;
      info.set(sellerSlug, {
        sellerName: items[0]?.sellerName ?? sellerSlug,
        subtotal,
        shipping,
        progress: computeSellerFreeShippingProgress(subtotal),
      });
    });
    return info;
  }, [itemsBySeller, activeDelivery]);

  const totalBagShipping = useMemo(() => {
    return Array.from(sellerShippingInfo.values()).reduce(
      (sum, info) => sum + info.shipping,
      0
    );
  }, [sellerShippingInfo]);

  const totalWithShipping = bagSubtotal + totalBagShipping;

  if (!bagOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tBag("title")}
      className="haat-backdrop fixed inset-0 z-50 flex justify-end"
      style={{ backgroundColor: "var(--overlay-scrim)" }}
      onClick={() => setBagOpen(false)}
    >
      <div
        className="haat-drawer flex h-full w-full max-w-md flex-col border-l border-border bg-bg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border bg-surface p-5">
          <h2 className="font-display text-xl font-medium text-ink">
            {tBag("title")} ({bagCount})
          </h2>
          <button
            type="button"
            onClick={() => setBagOpen(false)}
            aria-label={tPdp("close")}
            className="haat-icon-btn inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-surface-warm"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-border bg-surface px-5 py-3">
          <label
            htmlFor="bag-delivery-district"
            className="flex items-center gap-1.5 text-xs font-medium text-ink"
          >
            <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
            {tPdp("deliveryTo")}
          </label>
          <select
            id="bag-delivery-district"
            value={deliveryIdx}
            onChange={(e) => setDeliveryIdx(Number(e.target.value))}
            className="haat-field mt-2 min-h-[44px] w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
          >
            {DEMO_BD_DISTRICTS.map((d, i) => (
              <option
                key={`${d.district}-${d.upazila ?? "all"}`}
                value={i}
              >
                {locale === "bn" ? d.labelBn : d.labelEn}
              </option>
            ))}
          </select>
        </div>

        {bag.length > 0 && (
          <div className="border-b border-border bg-surface-warm/70 px-5 py-3 text-xs">
            <p className="mb-2.5 flex items-center gap-1.5 font-medium text-ink">
              <Truck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {tBag("freeShippingHeading", {
                amount: formatPaisaToBdt(FREE_SHIPPING_THRESHOLD_PAISA, locale),
              })}
            </p>
            {Array.from(sellerShippingInfo.entries()).map(([sellerSlug, info]) => (
              <div key={sellerSlug} className="mb-3 last:mb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p
                    className={
                      info.progress.qualified
                        ? "font-medium text-success"
                        : "text-ink-muted"
                    }
                  >
                    {info.progress.qualified
                      ? tBag("freeShippingUnlocked", { seller: info.sellerName })
                      : tBag("freeShippingRemaining", {
                          amount: formatPaisaToBdt(
                            info.progress.remainingPaisa,
                            locale
                          ),
                          seller: info.sellerName,
                        })}
                  </p>
                  <span className="tabular-price shrink-0 text-[11px] text-ink-muted">
                    {formatPaisaToBdt(info.subtotal, locale)}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={info.progress.percent}
                  aria-label={tBag("freeShippingProgressLabel", {
                    seller: info.sellerName,
                  })}
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border"
                >
                  <div
                    className="haat-progress h-full rounded-full bg-success"
                    style={{ width: `${info.progress.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {bag.length === 0 ? (
            <div className="haat-anim-reveal flex h-full flex-col items-center justify-center text-center">
              <Image
                src="/assets/empty-states/empty-cart.svg"
                alt=""
                width={96}
                height={96}
                loading="lazy"
                unoptimized
              />
              <p className="mt-4 font-display text-lg font-medium text-ink">
                {tBag("emptyTitle")}
              </p>
              <p className="mt-2 max-w-xs text-xs text-ink-muted">
                {tBag("emptySubtitle")}
              </p>
            </div>
          ) : (
            <ul className="haat-stagger space-y-4">
              {bag.map((item) => {
                const variantLabel =
                  locale === "bn" ? item.variantLabelBn : item.variantLabelEn;
                return (
                  <li
                    key={item.sku}
                    className="flex gap-3.5 rounded-xl border border-border bg-surface p-3.5"
                  >
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-warm">
                      <Image
                        src={item.product.heroImage}
                        alt={
                          locale === "bn" ? item.product.altBn : item.product.altEn
                        }
                        fill
                        loading="lazy"
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {locale === "bn"
                              ? item.product.titleBn
                              : item.product.titleEn}
                          </p>
                          <p className="text-xs text-ink-muted">{variantLabel}</p>
                          <p className="font-mono text-[11px] text-ink-muted">
                            {item.sku}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromBag(item.sku)}
                          aria-label={tBag("remove")}
                          className="haat-press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-warm hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-border">
                          <button
                            type="button"
                            aria-label={
                              locale === "bn" ? "পরিমাণ কমান" : "Decrease quantity"
                            }
                            onClick={() => updateBagQty(item.sku, -1)}
                            className="haat-press inline-flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-surface-warm"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="tabular-price px-2.5 text-xs font-medium">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            disabled={item.qty >= item.maxStock}
                            aria-label={
                              locale === "bn" ? "পরিমাণ বাড়ান" : "Increase quantity"
                            }
                            onClick={() => updateBagQty(item.sku, 1)}
                            className="haat-press inline-flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-surface-warm disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="tabular-price text-sm font-semibold text-ink">
                          {formatPaisaToBdt(item.unitPricePaisa * item.qty, locale)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {bag.length > 0 && (
          <div className="border-t border-border bg-surface p-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>{tBag("subtotal")}</span>
                <span className="tabular-price">
                  {formatPaisaToBdt(bagSubtotal, locale)}
                </span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>
                  {tBag("shipping")} (
                  {locale === "bn"
                    ? activeDelivery.labelBn
                    : activeDelivery.district}
                  )
                </span>
                <span className="tabular-price font-medium text-success">
                  {totalBagShipping === 0
                    ? tBag("freeLabel")
                    : formatPaisaToBdt(totalBagShipping, locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-semibold text-ink">
                <span>{tBag("total")}</span>
                <span className="tabular-price">
                  {formatPaisaToBdt(totalWithShipping, locale)}
                </span>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-ink-muted">
              {tBag("noSurpriseFees")}
            </p>
            <Link
              href="/checkout"
              onClick={() => setBagOpen(false)}
              className="haat-press mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
            >
              {tBag("checkoutBtn")}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
