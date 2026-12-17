"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/routing";
import { formatPaisaToBdt } from "@/lib/format";
import {
  filterDemoProducts,
  type DemoCategory,
  type DemoProduct,
} from "@/modules/catalog/demo-catalog";
import { useBag } from "./BagContext";

const ProductQuickViewModal = dynamic(
  () => import("./ProductQuickViewModal").then((m) => m.ProductQuickViewModal),
  { ssr: false }
);

const PAGE_SIZE = 12;

export function ShopCatalog({
  locale,
  products,
  categories,
}: {
  locale: "en" | "bn";
  products: DemoProduct[];
  categories: DemoCategory[];
}) {
  const searchParams = useSearchParams();
  const t = useTranslations("shop");
  const tCatalog = useTranslations("catalog");
  const tPdp = useTranslations("pdp");
  const { addToBag } = useBag();
  const [categorySlug, setCategorySlug] = useState(
    searchParams.get("category") ?? "all"
  );
  const [makerSlug, setMakerSlug] = useState(searchParams.get("maker") ?? "all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "rating">("featured");
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedProduct, setSelectedProduct] = useState<DemoProduct | null>(null);
  const [addedFlashId, setAddedFlashId] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  function handleQuickAdd(product: DemoProduct) {
    if (!addToBag(product)) return;
    setAddedFlashId(product.id);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setAddedFlashId(null), 1400);
  }

  const filtered = useMemo(() => {
    let result = filterDemoProducts(products, categorySlug, query);
    
    // Filter by maker if specified
    if (makerSlug && makerSlug !== "all") {
      result = result.filter((p) => p.sellerSlug === makerSlug);
    }
    
    // Sort results
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case "price_asc":
          return a.pricePaisa - b.pricePaisa;
        case "price_desc":
          return b.pricePaisa - a.pricePaisa;
        case "rating":
          return b.rating - a.rating;
        case "featured":
        default:
          return 0; // Default order from filterDemoProducts
      }
    });
    
    return result;
  }, [products, categorySlug, makerSlug, sortBy, query]);
  
  const visible = filtered.slice(0, visibleCount);

  function clearSearch() {
    setQuery("");
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <main className="pb-16">
      <section className="border-b border-border bg-surface-warm">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t("eyebrow")}
          </p>
          <h1 className="mt-2 max-w-2xl font-display text-3xl font-medium leading-tight text-ink sm:text-5xl">
            {t("title")}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            {t("subtitle")}
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            {products.length} · {tCatalog("openBoxCod")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCategorySlug("all");
                setMakerSlug("all");
                setVisibleCount(PAGE_SIZE);
              }}
              aria-pressed={categorySlug === "all" && makerSlug === "all"}
              className={`haat-press inline-flex min-h-[44px] items-center rounded-full border px-4 text-xs font-medium transition-colors ${
                categorySlug === "all" && makerSlug === "all"
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-border bg-surface text-ink hover:border-primary hover:bg-surface-warm"
              }`}
            >
              {t("filterAll")}
            </button>
            {categories.map((category) => (
              <button
                key={category.slug}
                type="button"
                onClick={() => {
                  setCategorySlug(category.slug);
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-pressed={categorySlug === category.slug}
                className={`haat-press inline-flex min-h-[44px] items-center rounded-full border px-4 text-xs font-medium transition-colors ${
                  categorySlug === category.slug
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-border bg-surface text-ink hover:border-primary hover:bg-surface-warm"
                }`}
              >
                {locale === "bn" ? category.nameBn : category.nameEn}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-4">
            <div className="relative w-full lg:max-w-sm">
              <label htmlFor="shop-search" className="sr-only">
                {t("searchLabel")}
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              />
              <input
                id="shop-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder={t("searchPlaceholder")}
                className="haat-field min-h-[44px] w-full rounded-full border border-border bg-surface pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted"
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label={tCatalog("clearSearch")}
                  className="haat-press absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <svg
                className="h-4 w-4 text-ink-muted"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M3 6h18M7 12h10M11 18h6" />
              </svg>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "featured" | "price_asc" | "price_desc" | "rating")}
                className="haat-field min-h-[44px] rounded-full border border-border bg-surface px-3 text-xs text-ink"
                aria-label="Sort by"
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs font-medium text-ink-muted" aria-live="polite">
          {t("resultsCount", {
            shown: visible.length,
            total: filtered.length,
          })}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border bg-surface-warm/60 px-6 py-14 text-center">
            <p className="text-sm text-ink-muted">{t("empty")}</p>
            <button
              type="button"
              onClick={() => {
                setCategorySlug("all");
                setMakerSlug("all");
                setQuery("");
                setVisibleCount(PAGE_SIZE);
              }}
              className="haat-press mt-4 min-h-[44px] rounded-full border border-border bg-surface px-5 text-xs font-medium text-ink hover:bg-surface-warm"
            >
              {t("clearFilters")}
            </button>
          </div>
        ) : (
          <div className="haat-stagger mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((product) => {
              const title = locale === "bn" ? product.titleBn : product.titleEn;
              const origin =
                locale === "bn" ? product.craftOriginBn : product.craftOriginEn;
              const maker = locale === "bn" ? product.makerBn : product.makerEn;
              const alt = locale === "bn" ? product.altBn : product.altEn;
              const isJustAdded = addedFlashId === product.id;
              const hasStock = product.variants.some((v) => v.stockCount > 0);
              return (
                <article
                  key={product.id}
                  className="haat-card-shadow group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-[4/5] w-full overflow-hidden bg-surface-warm text-left"
                  >
                    <Image
                      src={product.heroImage}
                      alt={alt}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className={`haat-media-fade object-cover ${
                        product.macroImage
                          ? "group-hover:opacity-0"
                          : "group-hover:scale-[1.03]"
                      }`}
                    />
                    {product.macroImage && (
                      <Image
                        src={product.macroImage}
                        alt=""
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="haat-media-fade object-cover opacity-0 group-hover:opacity-100"
                      />
                    )}
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-ink">
                        {origin}
                      </span>
                      {product.variants.length > 1 && (
                        <span className="rounded-full border border-border bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-primary">
                          {tCatalog("optionsCount", {
                            count: product.variants.length,
                          })}
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="truncate">{maker}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-medium text-ink">
                        <Star
                          className="h-3.5 w-3.5 fill-marigold text-marigold"
                          aria-hidden="true"
                        />
                        {product.rating.toFixed(1)}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-lg font-medium leading-snug text-ink">
                      <Link
                        href={`/products/${product.slug}`}
                        className="transition-colors hover:text-primary"
                      >
                        {title}
                      </Link>
                    </h2>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="tabular-price text-base font-semibold text-ink">
                        {formatPaisaToBdt(product.pricePaisa, locale)}
                      </span>
                      {product.compareAtPaisa && (
                        <span className="tabular-price text-xs text-ink-muted line-through">
                          {formatPaisaToBdt(product.compareAtPaisa, locale)}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={
                          product.stockCount <= 0
                            ? "font-medium text-danger"
                            : product.stockCount <= 3
                              ? "font-medium text-warning"
                              : "text-success"
                        }
                      >
                        {product.stockCount <= 0
                          ? locale === "bn"
                            ? "স্টক শেষ"
                            : "Out of stock"
                          : product.stockCount <= 3
                            ? tCatalog("lowStock", { count: product.stockCount })
                            : tCatalog("inStock")}
                      </span>
                      <Link
                        href={`/products/${product.slug}`}
                        className="haat-press inline-flex min-h-[36px] items-center gap-1 font-semibold text-primary hover:text-primary-hover"
                      >
                        {t("viewPiece")}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                      <button
                        type="button"
                        disabled={!hasStock}
                        onClick={() => handleQuickAdd(product)}
                        className={`haat-press flex-1 min-h-[44px] rounded-md bg-primary px-3 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50 ${
                          isJustAdded ? "haat-pop" : ""
                        }`}
                      >
                        {isJustAdded ? tPdp("addedToBag") : tCatalog("addToBag")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="haat-press min-h-[44px] rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-warm"
                      >
                        {tCatalog("quickView")}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {visible.length < filtered.length && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              className="haat-press min-h-[48px] rounded-full border border-border bg-surface px-6 text-sm font-medium text-ink hover:bg-surface-warm"
            >
              {tCatalog("loadMore")}
            </button>
          </div>
        )}
      </section>

      {selectedProduct !== null && (
        <ProductQuickViewModal
          locale={locale}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </main>
  );
}
