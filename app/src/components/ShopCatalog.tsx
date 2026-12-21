"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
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
import { Link, useRouter } from "@/i18n/routing";
import { formatPaisaToBdt } from "@/lib/format";
import { createSearchQueryMatcher } from "@/lib/search-normalize";
import {
  matchesDemoProductQuery,
  type DemoCategory,
  type DemoProduct,
} from "@/modules/catalog/demo-catalog";
import { useBag } from "./BagContext";
import { SponsoredAdsStrip } from "./SponsoredAdsStrip";
import { VoiceSearchButton } from "./VoiceSearchButton";

const ProductQuickViewModal = dynamic(
  () => import("./ProductQuickViewModal").then((m) => m.ProductQuickViewModal),
  { ssr: false }
);

const PAGE_SIZE = 12;
const SUGGEST_DEBOUNCE_MS = 180;

interface SearchSuggestion {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  pricePaisa: number;
  heroUrl: string;
  categorySlug: string;
  sellerName: string;
}

function parseSuggestionsPayload(
  payload: unknown
): { suggestions: SearchSuggestion[]; normalizedQuery: string } | null {
  if (typeof payload !== "object" || payload === null) return null;
  const record = payload as Record<string, unknown>;
  if (!Array.isArray(record.suggestions)) return null;

  const suggestions: SearchSuggestion[] = [];
  for (const entry of record.suggestions) {
    if (typeof entry !== "object" || entry === null) continue;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.id !== "string" ||
      typeof item.slug !== "string" ||
      typeof item.titleEn !== "string" ||
      typeof item.titleBn !== "string" ||
      typeof item.pricePaisa !== "number" ||
      typeof item.heroUrl !== "string" ||
      typeof item.categorySlug !== "string" ||
      typeof item.sellerName !== "string"
    ) {
      continue;
    }
    suggestions.push({
      id: item.id,
      slug: item.slug,
      titleEn: item.titleEn,
      titleBn: item.titleBn,
      pricePaisa: item.pricePaisa,
      heroUrl: item.heroUrl,
      categorySlug: item.categorySlug,
      sellerName: item.sellerName,
    });
  }

  return {
    suggestions,
    normalizedQuery:
      typeof record.normalizedQuery === "string" ? record.normalizedQuery : "",
  };
}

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
  const router = useRouter();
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
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  // Deep links (`/?q=kansa`) must not pop the typeahead open before the user
  // has actually focused or typed in the search field (P2 polish).
  const [hasInteracted, setHasInteracted] = useState(false);
  const flashTimerRef = useRef<number | null>(null);
  const blurTimerRef = useRef<number | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const searchFocusedRef = useRef(false);
  const suggestRequestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!hasInteracted || !trimmedQuery) {
      suggestRequestIdRef.current += 1;
      setSuggestions([]);
      setSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
      return;
    }

    const requestId = suggestRequestIdRef.current + 1;
    suggestRequestIdRef.current = requestId;
    const controller = new AbortController();

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(
            `/api/search/suggest?q=${encodeURIComponent(trimmedQuery)}&limit=8`,
            { signal: controller.signal }
          );
          if (requestId !== suggestRequestIdRef.current) return;
          if (!response.ok) {
            setSuggestions([]);
            setSuggestionsOpen(false);
            return;
          }
          const payload: unknown = await response.json();
          if (requestId !== suggestRequestIdRef.current) return;
          const parsed = parseSuggestionsPayload(payload);
          if (!parsed) {
            setSuggestions([]);
            setSuggestionsOpen(false);
            return;
          }
          setSuggestions(parsed.suggestions);
          setActiveSuggestionIndex(-1);
          setSuggestionsOpen(
            parsed.suggestions.length > 0 && searchFocusedRef.current
          );
        } catch (err: unknown) {
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (requestId !== suggestRequestIdRef.current) return;
          setSuggestions([]);
          setSuggestionsOpen(false);
        }
      })();
    }, SUGGEST_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, hasInteracted]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!searchBoxRef.current) return;
      if (event.target instanceof Node && !searchBoxRef.current.contains(event.target)) {
        setSuggestionsOpen(false);
        setActiveSuggestionIndex(-1);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, []);

  function handleSearchFocus() {
    if (blurTimerRef.current !== null) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    searchFocusedRef.current = true;
    setHasInteracted(true);
    // Refocusing after a blur re-opens whatever was already fetched.
    if (suggestions.length > 0) setSuggestionsOpen(true);
  }

  function handleSearchBlur(event: FocusEvent<HTMLInputElement>) {
    const nextTarget = event.relatedTarget;
    if (blurTimerRef.current !== null) window.clearTimeout(blurTimerRef.current);
    // Short delay so mousedown on a suggestion still lands before we close.
    blurTimerRef.current = window.setTimeout(() => {
      blurTimerRef.current = null;
      if (nextTarget instanceof Node && searchBoxRef.current?.contains(nextTarget)) {
        return;
      }
      searchFocusedRef.current = false;
      setSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }, 120);
  }

  function selectSuggestion(suggestion: SearchSuggestion) {
    setSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    router.push(`/products/${suggestion.slug}`);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
      return;
    }
    if (!suggestionsOpen || suggestions.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex((index) =>
        index <= 0 ? suggestions.length - 1 : index - 1
      );
    } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      const chosen = suggestions[activeSuggestionIndex];
      if (chosen) {
        event.preventDefault();
        selectSuggestion(chosen);
      }
    }
  }

  function handleQuickAdd(product: DemoProduct) {
    if (!addToBag(product)) return;
    setAddedFlashId(product.id);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setAddedFlashId(null), 1400);
  }

  // The raw query is normalized exactly once per keystroke (P1-2); every
  // catalog item below is then scored by the pre-prepared matcher.
  const searchQuery = query.trim();
  const searchMatcher = useMemo(
    () => createSearchQueryMatcher(searchQuery),
    [searchQuery]
  );

  const filtered = useMemo(() => {
    let result = products.filter(
      (product) => categorySlug === "all" || product.categorySlug === categorySlug
    );

    if (searchQuery) {
      const categoryBySlug = new Map(
        categories.map((category) => [category.slug, category])
      );
      result = result
        .map((product) => {
          const category = categoryBySlug.get(product.categorySlug);
          const relevance = searchMatcher({
            titleEn: product.titleEn,
            titleBn: product.titleBn,
            categoryNameEn: category?.nameEn ?? product.categorySlug.replace(/-/g, " "),
            categoryNameBn: category?.nameBn,
            district: `${product.craftOriginEn} ${product.craftOriginBn}`,
            slug: product.slug,
          });
          const fallbackMatch =
            relevance === 0 && matchesDemoProductQuery(product, searchQuery);
          return { product, score: relevance > 0 ? relevance : fallbackMatch ? 1 : 0 };
        })
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.product);
    }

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
          return 0; // Preserve relevance / default order
      }
    });

    return result;
  }, [products, categories, categorySlug, makerSlug, sortBy, searchQuery, searchMatcher]);

  const visible = filtered.slice(0, visibleCount);
  const activeSuggestionId =
    suggestionsOpen && activeSuggestionIndex >= 0
      ? suggestions[activeSuggestionIndex]?.id
      : undefined;

  function clearSearch() {
    setQuery("");
    setSuggestions([]);
    setSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <main className="pb-16">
      <section className="haat-section-band">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="haat-section-header max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {t("eyebrow")}
            </p>
            <h1 className="mt-1.5 max-w-2xl font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {t("title")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
              {t("subtitle")}
            </p>
          </div>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border-strong/70 bg-surface px-3 py-1 text-xs font-medium text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            {products.length} · {tCatalog("openBoxCod")}
          </p>
        </div>
      </section>

      <section className="bg-bg py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
            <div
              ref={searchBoxRef}
              className="flex w-full items-center gap-2 lg:max-w-xl"
            >
              <div className="relative min-w-0 flex-1">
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
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={suggestionsOpen && suggestions.length > 0}
                  aria-controls={
                    suggestionsOpen && suggestions.length > 0
                      ? "shop-search-suggestions"
                      : undefined
                  }
                  aria-activedescendant={
                    activeSuggestionId
                      ? `shop-search-option-${activeSuggestionId}`
                      : undefined
                  }
                  autoComplete="off"
                  maxLength={80}
                  value={query}
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  onChange={(e) => {
                    setHasInteracted(true);
                    setQuery(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={t("searchPlaceholder")}
                  className="haat-field min-h-[44px] w-full rounded-full border border-border-strong/70 bg-surface pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted"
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
                {suggestionsOpen && suggestions.length > 0 && (
                  <ul
                    id="shop-search-suggestions"
                    role="listbox"
                    aria-label={locale === "bn" ? "খোঁজার প্রস্তাব" : "Search suggestions"}
                    className="haat-card-shadow absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-2xl border border-border-strong bg-surface py-1"
                  >
                    {suggestions.map((suggestion, index) => {
                      const isActive = index === activeSuggestionIndex;
                      return (
                        <li key={suggestion.id} role="presentation">
                          <button
                            id={`shop-search-option-${suggestion.id}`}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            tabIndex={-1}
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setActiveSuggestionIndex(index)}
                            onClick={() => selectSuggestion(suggestion)}
                            className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                              isActive ? "bg-surface-warm" : "hover:bg-surface-warm"
                            }`}
                          >
                            <Image
                              src={suggestion.heroUrl}
                              alt=""
                              width={40}
                              height={40}
                              className="h-10 w-10 shrink-0 rounded-lg border border-border-strong/60 object-cover"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-ink">
                                {locale === "bn" ? suggestion.titleBn : suggestion.titleEn}
                              </span>
                              <span className="block truncate text-xs text-ink-muted">
                                {suggestion.sellerName}
                              </span>
                            </span>
                            <span className="tabular-price shrink-0 text-xs font-semibold text-ink">
                              {formatPaisaToBdt(suggestion.pricePaisa, locale)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <VoiceSearchButton
                locale={locale}
                onTranscript={(text) => {
                  setHasInteracted(true);
                  setQuery(text);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="shrink-0"
              />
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
                aria-label={t("sortBy")}
              >
                <option value="featured">{t("sortFeatured")}</option>
                <option value="price_asc">{t("sortPriceAsc")}</option>
                <option value="price_desc">{t("sortPriceDesc")}</option>
                <option value="rating">{t("sortTopRated")}</option>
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

        <SponsoredAdsStrip locale={locale} products={products} />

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
                  className="haat-card-elevated group flex flex-col overflow-hidden rounded-2xl"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-[4/5] w-full overflow-hidden border-b border-border-strong/60 bg-surface-warm text-left"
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
                      <span className="rounded-full border border-border-strong/60 bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-ink">
                        {origin}
                      </span>
                      {product.variants.length > 1 && (
                        <span className="rounded-full border border-border-strong/60 bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-primary">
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
                      <span className="tabular-price inline-flex items-center rounded-full border border-border-strong/70 bg-surface-warm/80 px-2.5 py-0.5 text-base font-semibold text-ink">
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
        </div>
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
