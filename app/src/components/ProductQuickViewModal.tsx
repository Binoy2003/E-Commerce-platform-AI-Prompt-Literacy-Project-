"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowUpRight, CheckCircle2, Star, Truck, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { DEMO_BD_DISTRICTS } from "@/lib/bd-delivery";
import {
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  estimateBdShippingPaisa,
  formatPaisaToBdt,
} from "@/lib/format";
import type { DemoProduct } from "@/modules/catalog/demo-catalog";
import { useBag } from "./BagContext";

export function ProductQuickViewModal({
  locale,
  product,
  onClose,
}: {
  locale: "en" | "bn";
  product: DemoProduct | null;
  onClose: () => void;
}) {
  const tPdp = useTranslations("pdp");
  const tCatalog = useTranslations("catalog");
  const { addToBag, setBagOpen, deliveryIdx, setDeliveryIdx } = useBag();

  const [variantIdx, setVariantIdx] = useState(0);
  const [showMacro, setShowMacro] = useState(false);

  useEffect(() => {
    if (!product) return;
    const firstInStock = product.variants.findIndex((v) => v.stockCount > 0);
    setVariantIdx(firstInStock >= 0 ? firstInStock : 0);
    setShowMacro(false);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant = product.variants[variantIdx] ?? product.variants[0];
  const activePrice = activeVariant?.pricePaisa ?? product.pricePaisa;
  const activeStock = activeVariant?.stockCount ?? 0;

  const activeDelivery = DEMO_BD_DISTRICTS[deliveryIdx] ?? DEMO_BD_DISTRICTS[0]!;
  const deliveryEstimate = estimateBdShippingPaisa(
    activeDelivery.division,
    activeDelivery.district,
    activeDelivery.upazila
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={locale === "bn" ? product.titleBn : product.titleEn}
      className="haat-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "var(--overlay-scrim)" }}
      onClick={onClose}
    >
      <div
        className="haat-modal relative grid max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={tPdp("close")}
          className="haat-icon-btn absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-surface-warm"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative min-h-[360px] overflow-hidden bg-surface-warm md:col-span-6 md:min-h-[480px]">
          <Image
            src={product.heroImage}
            alt={locale === "bn" ? product.altBn : product.altEn}
            fill
            loading="lazy"
            sizes="(max-width: 768px) 100vw, 448px"
            className={`haat-media-fade object-cover ${
              showMacro && product.macroImage ? "opacity-0" : "opacity-100"
            }`}
          />
          {product.macroImage && (
            <Image
              src={product.macroImage}
              alt={
                locale === "bn"
                  ? `${product.altBn} — সূক্ষ্ম বুনন`
                  : `${product.altEn} — macro weave`
              }
              fill
              loading="lazy"
              sizes="(max-width: 768px) 100vw, 448px"
              className={`haat-media-fade object-cover ${
                showMacro ? "opacity-100" : "opacity-0"
              }`}
            />
          )}
          {product.macroImage && (
            <div className="absolute bottom-4 left-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowMacro(false)}
                className={`haat-press min-h-[44px] rounded-full px-4 text-xs font-medium ${
                  !showMacro
                    ? "bg-primary text-primary-fg"
                    : "bg-surface/90 text-ink"
                }`}
              >
                {tPdp("viewFull")}
              </button>
              <button
                type="button"
                onClick={() => setShowMacro(true)}
                className={`haat-press min-h-[44px] rounded-full px-4 text-xs font-medium ${
                  showMacro
                    ? "bg-primary text-primary-fg"
                    : "bg-surface/90 text-ink"
                }`}
              >
                {tPdp("viewMacro")}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
          <div>
            <p className="text-xs font-medium text-accent">
              {tPdp("origin")}:{" "}
              {locale === "bn" ? product.craftOriginBn : product.craftOriginEn}
            </p>
            <h2 className="mt-1 font-display text-2xl font-medium text-ink">
              {locale === "bn" ? product.titleBn : product.titleEn}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>{locale === "bn" ? product.makerBn : product.makerEn}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-medium text-ink">
                <Star
                  className="h-3.5 w-3.5 fill-marigold text-marigold"
                  aria-hidden="true"
                />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {locale === "bn" ? product.descriptionBn : product.descriptionEn}
            </p>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="tabular-price text-2xl font-semibold text-ink">
                {formatPaisaToBdt(activePrice, locale)}
              </span>
              {product.compareAtPaisa && product.compareAtPaisa > activePrice && (
                <span className="tabular-price text-sm text-ink-muted line-through">
                  {formatPaisaToBdt(product.compareAtPaisa, locale)}
                </span>
              )}
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                {tPdp("chooseOption")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((v, idx) => {
                  const isSelected = idx === variantIdx;
                  const out = v.stockCount <= 0;
                  return (
                    <button
                      key={v.sku}
                      type="button"
                      disabled={out}
                      aria-pressed={isSelected}
                      onClick={() => setVariantIdx(idx)}
                      className={`haat-press inline-flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-3 py-1.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        isSelected
                          ? "border-primary bg-primary/10 text-ink"
                          : "border-border bg-surface text-ink hover:border-primary hover:bg-surface-warm"
                      }`}
                    >
                      <span className="font-medium">
                        {locale === "bn" ? v.labelBn : v.labelEn}
                      </span>
                      <span className="tabular-price text-[11px] text-ink-muted">
                        {formatPaisaToBdt(v.pricePaisa, locale)} ·{" "}
                        {out
                          ? tPdp("outOfStock")
                          : tPdp("inStockCount", { count: v.stockCount })}
                      </span>
                    </button>
                  );
                })}
              </div>
              {activeVariant && (
                <p className="mt-2.5 text-xs text-ink-muted">
                  <span className="font-mono">{activeVariant.sku}</span> ·{" "}
                  {activeStock <= 0 ? (
                    <span className="font-medium text-danger">
                      {tPdp("outOfStock")}
                    </span>
                  ) : activeStock <= 3 ? (
                    <span className="font-medium text-warning">
                      {tCatalog("lowStock", { count: activeStock })}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {tPdp("inStockCount", { count: activeStock })}
                    </span>
                  )}
                </p>
              )}
            </div>

            <div className="mt-5 rounded-xl border border-border bg-surface-warm/70 p-4">
              <label
                htmlFor="modal-bd-delivery-zone"
                className="flex items-center gap-1.5 text-xs font-medium text-ink"
              >
                <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
                {tPdp("deliveryTo")}
              </label>
              <select
                id="modal-bd-delivery-zone"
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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ink-muted">
                  {tPdp("eta", { days: deliveryEstimate.etaDays })}
                </span>
                {activePrice >= BD_FREE_SHIPPING_THRESHOLD_PAISA ? (
                  <span className="font-medium text-success">
                    {tPdp("freeShippingUnlocked")}
                  </span>
                ) : (
                  <span className="tabular-price font-medium text-ink">
                    {tPdp("shippingFee")}:{" "}
                    {formatPaisaToBdt(deliveryEstimate.feePaisa, locale)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 border-t border-border pt-4 sm:flex-row">
            <button
              type="button"
              disabled={!activeVariant || activeStock <= 0}
              onClick={() => {
                if (addToBag(product, variantIdx)) {
                  onClose();
                  setBagOpen(true);
                }
              }}
              className="haat-press flex-1 min-h-[46px] rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
            >
              {tPdp("addToBag")}
            </button>
            <Link
              href={`/products/${product.slug}`}
              onClick={onClose}
              className="haat-press inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-md border border-border bg-surface px-4 text-xs font-medium text-ink hover:bg-surface-warm"
            >
              {tPdp("viewFullPage")}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
