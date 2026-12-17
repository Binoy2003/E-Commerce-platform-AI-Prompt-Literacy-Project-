"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { DEMO_BD_DISTRICTS } from "@/lib/bd-delivery";
import {
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  estimateBdShippingPaisa,
  formatPaisaToBdt,
} from "@/lib/format";
import type { DemoProduct } from "@/modules/catalog/demo-catalog";
import { useBag } from "./BagContext";

export function ProductDetailView({
  locale,
  product,
}: {
  locale: "en" | "bn";
  product: DemoProduct;
}) {
  const t = useTranslations("pdp");
  const tCatalog = useTranslations("catalog");
  const { addToBag, setBagOpen, deliveryIdx, setDeliveryIdx } = useBag();
  const [variantIdx, setVariantIdx] = useState(() => {
    const firstInStock = product.variants.findIndex((v) => v.stockCount > 0);
    return firstInStock >= 0 ? firstInStock : 0;
  });
  const [showMacro, setShowMacro] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const flashRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashRef.current !== null) window.clearTimeout(flashRef.current);
    };
  }, []);

  const activeVariant = product.variants[variantIdx] ?? product.variants[0];
  const title = locale === "bn" ? product.titleBn : product.titleEn;
  const description =
    locale === "bn" ? product.descriptionBn : product.descriptionEn;
  const origin =
    locale === "bn" ? product.craftOriginBn : product.craftOriginEn;
  const maker = locale === "bn" ? product.makerBn : product.makerEn;
  const alt = locale === "bn" ? product.altBn : product.altEn;
  const activePrice = activeVariant?.pricePaisa ?? product.pricePaisa;
  const activeStock = activeVariant?.stockCount ?? 0;
  const displayImage =
    showMacro && product.macroImage ? product.macroImage : product.heroImage;
  const activeDelivery = DEMO_BD_DISTRICTS[deliveryIdx] ?? DEMO_BD_DISTRICTS[0]!;
  const deliveryEstimate = estimateBdShippingPaisa(
    activeDelivery.division,
    activeDelivery.district,
    activeDelivery.upazila
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <nav
        aria-label={locale === "bn" ? "ব্রেডক্রাম্ব" : "Breadcrumb"}
        className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted"
      >
        <Link href="/" className="hover:text-ink">
          {locale === "bn" ? "হোম" : "Home"}
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/shop" className="hover:text-ink">
          {locale === "bn" ? "দোকান" : "Shop"}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-surface-warm">
            <Image
              src={displayImage}
              alt={alt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="haat-media-fade object-cover"
            />
            {product.macroImage && (
              <button
                type="button"
                onClick={() => setShowMacro((value) => !value)}
                className="haat-press absolute bottom-4 right-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface/92 px-4 text-xs font-medium text-ink hover:bg-surface-warm"
              >
                <ZoomIn className="h-4 w-4 text-primary" aria-hidden="true" />
                {showMacro ? t("viewFull") : t("viewMacro")}
              </button>
            )}
            {product.compareAtPaisa && (
              <span className="haat-shimmer absolute left-4 top-4 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-fg">
                {locale === "bn" ? "উৎসবের ছাড়" : "Festive Edit"}
              </span>
            )}
          </div>

          {product.macroImage && (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setShowMacro(false)}
                aria-pressed={!showMacro}
                className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 bg-surface-warm ${
                  !showMacro ? "border-primary" : "border-border"
                }`}
              >
                <Image
                  src={product.heroImage}
                  alt=""
                  fill
                  loading="lazy"
                  sizes="30vw"
                  className="object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded-full bg-surface/92 px-2.5 py-0.5 text-[11px] font-medium text-ink">
                  {t("viewFull")}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowMacro(true)}
                aria-pressed={showMacro}
                className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 bg-surface-warm ${
                  showMacro ? "border-primary" : "border-border"
                }`}
              >
                <Image
                  src={product.macroImage}
                  alt=""
                  fill
                  loading="lazy"
                  sizes="30vw"
                  className="object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded-full bg-surface/92 px-2.5 py-0.5 text-[11px] font-medium text-ink">
                  {tCatalog("macroHint")}
                </span>
              </button>
            </div>
          )}
        </section>

        <section className="lg:col-span-5">
          <div className="haat-glass rounded-2xl border p-6 sm:p-8">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {t("origin")}: {origin}
            </p>
            <h1 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1 font-medium text-ink">
                <Star
                  className="h-3.5 w-3.5 fill-marigold text-marigold"
                  aria-hidden="true"
                />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
              <span>·</span>
              <span>
                {t("makerLabel")}:{" "}
                <Link href="/makers" className="text-primary hover:underline">
                  {maker}
                </Link>
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="tabular-price font-display text-3xl font-medium text-ink">
                {formatPaisaToBdt(activePrice, locale)}
              </span>
              {product.compareAtPaisa && product.compareAtPaisa > activePrice && (
                <span className="tabular-price text-sm text-ink-muted line-through">
                  {formatPaisaToBdt(product.compareAtPaisa, locale)}
                </span>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              {description}
            </p>

            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink">
                {t("chooseOption")}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.variants.map((variant, index) => {
                  const isSelected = index === variantIdx;
                  const out = variant.stockCount <= 0;
                  return (
                    <button
                      key={variant.sku}
                      type="button"
                      disabled={out}
                      onClick={() => setVariantIdx(index)}
                      aria-pressed={isSelected}
                      className={`haat-press inline-flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-3.5 py-1.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        isSelected
                          ? "border-primary bg-primary/10 text-ink"
                          : "border-border bg-surface text-ink hover:border-primary"
                      }`}
                    >
                      <span className="font-medium">
                        {locale === "bn" ? variant.labelBn : variant.labelEn}
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        {formatPaisaToBdt(variant.pricePaisa, locale)} ·{" "}
                        {out
                          ? t("outOfStock")
                          : t("inStockCount", { count: variant.stockCount })}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-ink-muted">
                <span className="font-mono">{activeVariant?.sku}</span> ·{" "}
                {activeStock <= 0 ? (
                  <span className="font-medium text-danger">{t("outOfStock")}</span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("inStockCount", { count: activeStock })}
                  </span>
                )}
              </p>
            </div>

            <div className="mt-5 rounded-xl border border-border bg-surface-warm/70 p-4">
              <label
                htmlFor="pdp-bd-delivery-zone"
                className="flex items-center gap-1.5 text-xs font-medium text-ink"
              >
                <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
                {t("deliveryTo")}
              </label>
              <select
                id="pdp-bd-delivery-zone"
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
                  {t("eta", { days: deliveryEstimate.etaDays })}
                </span>
                {activePrice >= BD_FREE_SHIPPING_THRESHOLD_PAISA ? (
                  <span className="font-medium text-success">
                    {t("freeShippingUnlocked")}
                  </span>
                ) : (
                  <span className="tabular-price font-medium text-ink">
                    {t("shippingFee")}:{" "}
                    {formatPaisaToBdt(deliveryEstimate.feePaisa, locale)}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                disabled={!activeVariant || activeStock <= 0}
                onClick={() => {
                  if (addToBag(product, variantIdx)) {
                    setJustAdded(true);
                    if (flashRef.current !== null) window.clearTimeout(flashRef.current);
                    flashRef.current = window.setTimeout(() => setJustAdded(false), 1400);
                    setBagOpen(true);
                  }
                }}
                className={`haat-press inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 ${
                  justAdded ? "haat-pop" : ""
                }`}
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {justAdded ? t("addedToBag") : t("addToBag")}
              </button>
              <Link
                href="/makers"
                className="haat-press inline-flex min-h-[48px] items-center justify-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
              >
                {t("askMaker")}
              </Link>
            </div>

            <div className="mt-6 space-y-2.5 rounded-xl border border-border bg-surface-warm/60 p-4 text-xs text-ink-muted">
              <p className="inline-flex items-start gap-2">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                {t("deliveryNote")}
              </p>
              <p className="inline-flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {tCatalog("openBoxCod")}
              </p>
            </div>
          </div>

          <Link
            href="/shop"
            className="haat-press mt-5 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t("backToShop")}
          </Link>
        </section>
      </div>
    </main>
  );
}
