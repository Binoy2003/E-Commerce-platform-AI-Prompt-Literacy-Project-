"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image, { getImageProps } from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Check,
  LayoutGrid,
  MapPin,
  MessageSquare,
  PackagePlus,
  Pause,
  Play,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  User,
  X,
  ZoomIn,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import {
  DEMO_CATEGORIES,
  filterDemoProducts,
  type DemoCategory,
  type DemoProduct,
} from "@/modules/catalog/demo-catalog";
import { formatPaisaToBdt } from "@/lib/format";
import type { ConciergeMatch } from "@/lib/concierge-engine";
import { getPanelRouteForRole, isHaatRole, type HaatRole } from "@/lib/rbac";
import { useBag } from "./BagContext";
import { BrandWordmark } from "./BrandWordmark";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";

const ProductQuickViewModal = dynamic(
  () => import("./ProductQuickViewModal").then((m) => m.ProductQuickViewModal),
  { ssr: false }
);

interface ConciergeMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestedMatch?: ConciergeMatch;
  approved?: boolean;
}

interface ConciergeApiResponse {
  reply: string;
  intent: string;
  source: "catalog" | "knowledge";
  matches: ConciergeMatch[];
}

const PRODUCT_PAGE_SIZE = 12;

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isConciergeMatch(value: unknown): value is ConciergeMatch {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.slug === "string" &&
    typeof record.titleEn === "string" &&
    typeof record.titleBn === "string" &&
    typeof record.pricePaisa === "number" &&
    Number.isFinite(record.pricePaisa) &&
    typeof record.sellerName === "string" &&
    typeof record.categorySlug === "string" &&
    typeof record.imageUrl === "string"
  );
}

function parseConciergeResponse(data: unknown): ConciergeApiResponse | null {
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  if (typeof record.reply !== "string" || typeof record.intent !== "string") {
    return null;
  }
  if (record.source !== "catalog" && record.source !== "knowledge") {
    return null;
  }
  const rawMatches = Array.isArray(record.matches) ? record.matches : [];
  const matches = rawMatches.filter(isConciergeMatch);
  return {
    reply: record.reply,
    intent: record.intent,
    source: record.source,
    matches,
  };
}

export function VisualDemoStorefront({
  locale,
  products,
  categories = DEMO_CATEGORIES,
  catalogSource,
  userRole = null,
}: {
  locale: "en" | "bn";
  products: DemoProduct[];
  categories?: DemoCategory[];
  catalogSource: "postgres_rls" | "static_fallback";
  userRole?: HaatRole | null;
}) {
  const tBrand = useTranslations("brand");
  const tNav = useTranslations("nav");
  const tRoles = useTranslations("roles");
  const tHero = useTranslations("hero");
  const tCat = useTranslations("categories");
  const tCatalog = useTranslations("catalog");
  const tMakers = useTranslations("makers");
  const tPdp = useTranslations("pdp");
  const tCon = useTranslations("concierge");

  const { bagCount, setBagOpen, addToBag } = useBag();
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PRODUCT_PAGE_SIZE);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [conciergeInput, setConciergeInput] = useState("");
  const [conciergeLoading, setConciergeLoading] = useState(false);
  const conciergeInFlightRef = useRef(false);
  const [heroPrompt, setHeroPrompt] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<DemoProduct | null>(null);
  const [addedFlashId, setAddedFlashId] = useState<string | null>(null);
  // Lazy-mount macro weave images ONLY when hovered/focused (docs/plan/26)
  const [loadedMacroIds, setLoadedMacroIds] = useState<Record<string, boolean>>({});
  const flashTimerRef = useRef<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const makerVideoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const makersSectionRef = useRef<HTMLElement | null>(null);
  const [allowVideo, setAllowVideo] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [makersPlaying, setMakersPlaying] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [makersVisible, setMakersVisible] = useState(false);

  useEffect(() => {
    const mobileMq = window.matchMedia("(max-width: 767px)");
    setIsMobileViewport(mobileMq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    mobileMq.addEventListener("change", onMqChange);

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const navConn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const saveData = Boolean(navConn?.saveData);
    const slowNet = ["slow-2g", "2g", "3g"].includes(navConn?.effectiveType ?? "");
    if (!prefersReduced && !saveData && !slowNet) {
      setAllowVideo(true);
      setVideoPlaying(true);
      setMakersPlaying(true);
    }

    return () => mobileMq.removeEventListener("change", onMqChange);
  }, []);

  // Lazy below-the-fold Maker documentary loops via IntersectionObserver (docs/plan/22 Section 5)
  useEffect(() => {
    const el = makersSectionRef.current;
    if (!el || !allowVideo) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMakersVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [allowVideo]);

  // Keyboard Escape closes open dialogs cleanly (WCAG 2.2 AA)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (conciergeOpen) setConciergeOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [conciergeOpen]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  function toggleHeroVideo() {
    const el = videoRef.current;
    if (!el) return;
    if (videoPlaying) {
      el.pause();
      setVideoPlaying(false);
    } else {
      void el.play();
      setVideoPlaying(true);
    }
  }

  function toggleMakerVideos() {
    const next = !makersPlaying;
    for (const el of makerVideoRefs.current) {
      if (!el) continue;
      if (next) void el.play();
      else el.pause();
    }
    setMakersPlaying(next);
  }

  // Native <picture> art direction via Next.js getImageProps prevents mobile LCP double-download
  const heroAlt =
    locale === "bn"
      ? "ঢাকার ঐতিহ্যবাহী বারান্দায় টাঙ্গাইল জামদানি শাড়ি পরিহিতা নারী"
      : "Bangladeshi woman wearing handwoven Tangail Jamdani saree in a sunlit Dhaka heritage verandah";
  const {
    props: { srcSet: mobileHeroPosterSrcSet },
  } = getImageProps({
    alt: heroAlt,
    width: 720,
    height: 1280,
    priority: true,
    sizes: "100vw",
    src: "/assets/videos/hero-eid-mobile-poster.webp",
  });
  const { props: desktopHeroPosterProps } = getImageProps({
    alt: heroAlt,
    width: 1920,
    height: 1080,
    priority: true,
    sizes: "100vw",
    src: "/assets/videos/hero-eid-poster.webp",
  });

  const [messages, setMessages] = useState<ConciergeMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text:
        locale === "bn"
          ? "আসসালামু আলাইকুম! আমি হাট স্টোর কনসিয়ার্জ। উপহার বাছাই, ঢাকার গরমের আরামদায়ক কাপড়, বা ৬৪ জেলায় ডেলিভারি সময় জানতে আমাকে বাংলা, English বা Banglish-এ জিজ্ঞেস করুন।"
          : "Assalamu Alaikum! I am Haat Store Concierge. Ask me in English, বাংলা, or Banglish for Eid gifts, breathable Tangail weaves, or district delivery times. I never add anything without your explicit approval.",
    },
  ]);

  const filteredProducts = useMemo(
    () => filterDemoProducts(products, categoryFilter, searchQuery),
    [categoryFilter, products, searchQuery]
  );
  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  useEffect(() => {
    setVisibleCount(PRODUCT_PAGE_SIZE);
  }, [categoryFilter, searchQuery]);

  function handleAddToBag(product: DemoProduct, variantIdx?: number) {
    if (!addToBag(product, variantIdx)) return;
    setAddedFlashId(product.id);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setAddedFlashId(null), 1400);
  }

  async function handleConciergeAsk(rawQuery: string) {
    const query = rawQuery.trim();
    if (!query || conciergeInFlightRef.current) return;

    conciergeInFlightRef.current = true;
    setConciergeLoading(true);
    setMessages((prev) => [
      ...prev,
      { id: makeId("u"), role: "user", text: query },
    ]);
    setConciergeInput("");

    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, locale }),
      });
      if (!response.ok) {
        throw new Error(`Concierge request failed (${response.status})`);
      }

      const payload: unknown = await response.json();
      const parsed = parseConciergeResponse(payload);
      if (!parsed) {
        throw new Error("Invalid Concierge response");
      }

      const [primaryMatch] = parsed.matches;
      setMessages((prev) => [
        ...prev,
        {
          id: makeId("a"),
          role: "assistant",
          text: parsed.reply,
          suggestedMatch: primaryMatch,
          approved: false,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId("a"),
          role: "assistant",
          text:
            locale === "bn"
              ? "কনসিয়ার্জ সার্ভিসে এখন পৌঁছানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন, অথবা শপ পৃষ্ঠায় লাইভ ক্যাটালগ দেখুন।"
              : "I couldn't reach the Concierge service just now. Please try again in a moment, or browse the live catalog on the shop page.",
          approved: false,
        },
      ]);
    } finally {
      conciergeInFlightRef.current = false;
      setConciergeLoading(false);
    }
  }

  function approveConciergeProposal(msgId: string, product: DemoProduct) {
    handleAddToBag(product);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, approved: true } : m))
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink pb-20 md:pb-0">
      {/* Subtle Top Phase 1.5 Visual Demo Bar */}
      <div className="border-b border-border bg-surface-warm text-xs text-ink-muted">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-success" />
            <span className="font-medium text-ink">{tBrand("demoBadge")}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{tBrand("demoNote")}</span>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 font-medium text-ink">
              {catalogSource === "postgres_rls"
                ? locale === "bn"
                  ? "PostgreSQL 16 RLS লাইভ"
                  : "Postgres 16 RLS Live"
                : locale === "bn"
                  ? "স্ট্যাটিক প্রিভিউ"
                  : "Static Preview"}
            </span>
          </div>
        </div>
      </div>

      {/* Calm Editorial Sticky Glass Header */}
      <header className="haat-glass sticky top-0 z-40 border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <BrandWordmark locale={locale} />
            <nav
              aria-label={locale === "bn" ? "মূল নেভিগেশন" : "Main navigation"}
              className="hidden md:flex items-center gap-6 text-sm text-ink-muted"
            >
              <Link href="/shop" className="hover:text-ink transition-colors">
                {tNav("shop")}
              </Link>
              <Link href="/makers" className="hover:text-ink transition-colors">
                {tNav("makers")}
              </Link>
              <button
                type="button"
                onClick={() => setConciergeOpen(true)}
                className="haat-press inline-flex min-h-[44px] items-center gap-1.5 hover:text-ink"
              >
                <span className="h-2 w-2 rounded-full bg-marigold concierge-dot" />
                {tNav("concierge")}
              </button>
              <Link href="/account" className="hover:text-ink transition-colors">
                {tNav("account")}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {isHaatRole(userRole) ? (
              <Link
                href={getPanelRouteForRole(userRole)}
                aria-label={`${tNav("rolePanel")}: ${tRoles(userRole)}`}
                className="haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/40 bg-surface px-3 text-xs font-medium text-primary hover:border-primary hover:bg-surface-warm"
              >
                <PackagePlus className="h-4 w-4" />
                <span className="hidden lg:inline">
                  {tNav("rolePanel")} · {tRoles(userRole)}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="haat-press inline-flex min-h-[44px] items-center rounded-full border border-primary/40 bg-surface px-3.5 text-xs font-medium text-primary hover:border-primary hover:bg-surface-warm"
              >
                {tNav("login")}
              </Link>
            )}
            <LocaleSwitcher />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setConciergeOpen(true)}
              className="haat-press hidden sm:inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-surface px-4 text-xs font-medium text-ink hover:bg-surface-warm"
            >
              <span className="h-2 w-2 rounded-full bg-marigold haat-badge-float" />
              {tNav("openConcierge")}
            </button>
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label={tNav("cart")}
              className="haat-press relative inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-4 text-xs font-medium text-primary-fg hover:bg-primary-hover"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">{tNav("cart")}</span>
              <span className="tabular-price rounded-full bg-surface/20 px-1.5 py-0.5 text-[11px] font-semibold">
                {bagCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Full-Bleed Dhaka Golden-Hour Editorial Hero */}
        <section className="relative overflow-hidden border-b border-border bg-surface-warm">
          <div className="relative min-h-[560px] sm:min-h-[600px] lg:min-h-[640px] flex items-center">
            <div className="absolute inset-0">
              <picture className="absolute inset-0 block h-full w-full">
                <source media="(max-width: 767px)" srcSet={mobileHeroPosterSrcSet} />
                <img
                  {...desktopHeroPosterProps}
                  alt={heroAlt}
                  className="h-full w-full object-cover object-right md:object-center"
                />
              </picture>
              {allowVideo && (
                <video
                  key={isMobileViewport ? "mobile-hero" : "desktop-hero"}
                  ref={videoRef}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  poster={
                    isMobileViewport
                      ? "/assets/videos/hero-eid-mobile-poster.webp"
                      : "/assets/videos/hero-eid-poster.webp"
                  }
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover object-right md:object-center"
                >
                  <source
                    src={
                      isMobileViewport
                        ? "/assets/videos/hero-eid-mobile.webm"
                        : "/assets/videos/hero-eid-desktop.webm"
                    }
                    type="video/webm"
                  />
                  <source
                    src={
                      isMobileViewport
                        ? "/assets/videos/hero-eid-mobile.mp4"
                        : "/assets/videos/hero-eid-desktop.mp4"
                    }
                    type="video/mp4"
                  />
                </video>
              )}
              <div className="hero-editorial-scrim absolute inset-0" />
            </div>

            <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="haat-stagger max-w-xl">
                <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-accent">
                  <span className="h-px w-6 bg-accent" />
                  {tHero("eyebrow")}
                </p>

                <h1 className="mt-4 font-display text-4xl font-medium leading-[1.12] text-ink sm:text-5xl lg:text-[54px]">
                  {tHero("title")}
                </h1>

                <p className="mt-5 text-base text-ink-muted sm:text-lg leading-relaxed">
                  {tHero("subtitle")}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#collections"
                    className="haat-press inline-flex min-h-[48px] items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-fg hover:bg-primary-hover"
                  >
                    {tHero("primaryCta")}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setConciergeOpen(true)}
                    className="haat-press inline-flex min-h-[48px] items-center gap-2 rounded-md border border-border bg-surface/95 px-5 py-3 text-sm font-medium text-ink hover:bg-surface-warm"
                  >
                    <span className="h-2 w-2 rounded-full bg-marigold concierge-dot" />
                    {tHero("secondaryCta")}
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (heroPrompt.trim() && !conciergeLoading) {
                      setConciergeOpen(true);
                      void handleConciergeAsk(heroPrompt);
                      setHeroPrompt("");
                    }
                  }}
                  className="mt-7 flex items-center gap-2 rounded-lg border border-border bg-surface/95 p-1.5 shadow-sm"
                >
                  <input
                    type="text"
                    value={heroPrompt}
                    onChange={(e) => setHeroPrompt(e.target.value)}
                    placeholder={tHero("conciergePrompt")}
                    aria-label={tNav("openConcierge")}
                    className="haat-field min-h-[44px] flex-1 bg-transparent px-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={conciergeLoading}
                    className="haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-surface-warm px-4 text-xs font-medium text-ink hover:bg-border/60 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5 text-primary" />
                    {tCon("send")}
                  </button>
                </form>

                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-success" />
                    {tHero("trustCod")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-4 w-4 text-primary" />
                    {tHero("trustBkash")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-success" />
                    {tHero("trustVerified")}
                  </span>
                </div>
              </div>
            </div>

            {allowVideo && (
              <button
                type="button"
                onClick={toggleHeroVideo}
                aria-label={videoPlaying ? tHero("pauseFilm") : tHero("playFilm")}
                className="haat-icon-btn absolute bottom-4 right-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface/90 text-ink hover:bg-surface"
              >
                {videoPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            )}
          </div>
        </section>

        {/* Quiet 5-Pillar Category Strip */}
        <section className="haat-section-band py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="haat-reveal-scroll haat-section-header">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                {tCat("eyebrow")}
              </p>
              <h2 className="mt-1 font-display text-2xl font-medium text-ink sm:text-3xl">
                {tCat("title")}
              </h2>
            </div>

            <div className="haat-stagger mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((cat) => {
                const title = locale === "bn" ? cat.nameBn : cat.nameEn;
                const sub = locale === "bn" ? cat.subtitleBn : cat.subtitleEn;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat.slug);
                      setSearchQuery("");
                      document.getElementById("collections")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    aria-pressed={categoryFilter === cat.slug}
                    className={`haat-card-elevated group flex flex-col overflow-hidden rounded-2xl text-left ${
                      categoryFilter === cat.slug
                        ? "outline-2 outline-offset-2 outline-primary"
                        : ""
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border-strong/60 bg-surface-warm">
                      <Image
                        src={cat.image}
                        alt={title}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className="haat-img-zoom object-cover"
                      />
                    </div>
                    <div className="p-3.5">
                      <span className="block font-display text-sm font-medium text-ink group-hover:text-primary transition-colors">
                        {title}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-muted">{sub}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Curated Editorial Product Grid with Lazy Macro-Weave Hover */}
        <section id="collections" className="bg-bg py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="haat-reveal-scroll flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="haat-section-header max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-accent">
                {tCatalog("eyebrow")}
              </p>
              <h2 className="mt-1 font-display text-3xl font-medium text-ink sm:text-4xl">
                {tCatalog("title")}
              </h2>
              <p className="mt-2 text-sm text-ink-muted">{tCatalog("subtitle")}</p>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label={tCatalog("eyebrow")}>
              {[
                { id: "all", label: tCatalog("filterAll") },
                ...categories.map((cat) => ({
                  id: cat.slug,
                  label: locale === "bn" ? cat.nameBn : cat.nameEn,
                })),
              ].map((tab) => {
                const active = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="catalog-grid"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`haat-press min-h-[44px] rounded-full px-4 text-xs font-medium ${
                      active
                        ? "bg-primary text-primary-fg"
                        : "border border-border bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <label htmlFor="catalog-search" className="sr-only">
                {tCatalog("searchLabel")}
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              />
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tCatalog("searchPlaceholder")}
                className="min-h-[44px] w-full rounded-full border border-border bg-surface pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={tCatalog("clearSearch")}
                  className="haat-press absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <p className="text-xs font-medium text-ink-muted" aria-live="polite">
              {tCatalog("resultsCount", {
                shown: visibleProducts.length,
                total: filteredProducts.length,
              })}
            </p>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-border bg-surface-warm/60 px-6 py-12 text-center">
              <p className="text-sm text-ink-muted">{tCatalog("noResults")}</p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("all");
                  setSearchQuery("");
                }}
                className="haat-press mt-4 min-h-[44px] rounded-full border border-border bg-surface px-5 text-xs font-medium text-ink hover:bg-surface-warm"
              >
                {tCatalog("clearFilters")}
              </button>
            </div>
          ) : (
            <div
              id="catalog-grid"
              key={categoryFilter}
              className="haat-stagger mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
            {visibleProducts.map((product) => {
              const title = locale === "bn" ? product.titleBn : product.titleEn;
              const origin = locale === "bn" ? product.craftOriginBn : product.craftOriginEn;
              const maker = locale === "bn" ? product.makerBn : product.makerEn;
              const alt = locale === "bn" ? product.altBn : product.altEn;
              const isJustAdded = addedFlashId === product.id;
              const outOfStock = !product.variants.some((v) => v.stockCount > 0);

              return (
                <article
                  key={product.id}
                  onMouseEnter={() => {
                    if (product.macroImage && !loadedMacroIds[product.id]) {
                      setLoadedMacroIds((prev) => ({ ...prev, [product.id]: true }));
                    }
                  }}
                  onFocus={() => {
                    if (product.macroImage && !loadedMacroIds[product.id]) {
                      setLoadedMacroIds((prev) => ({ ...prev, [product.id]: true }));
                    }
                  }}
                  className="haat-card-elevated group flex flex-col overflow-hidden rounded-2xl"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                    className="relative aspect-[4/5] w-full overflow-hidden border-b border-border-strong/60 bg-surface-warm text-left"
                  >
                    <Image
                      src={product.heroImage}
                      alt={alt}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className={`haat-media-fade object-cover ${
                        product.macroImage ? "group-hover:opacity-0" : "group-hover:scale-[1.03]"
                      }`}
                    />
                    {product.macroImage && loadedMacroIds[product.id] && (
                      <Image
                        src={product.macroImage}
                        alt={locale === "bn" ? `${alt} — সূক্ষ্ম বুনন` : `${alt} — macro weave`}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="haat-media-fade object-cover opacity-0 group-hover:opacity-100"
                      />
                    )}

                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full border border-border-strong/60 bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-ink">
                        {origin}
                      </span>
                      {product.variants.length > 1 && (
                        <span className="rounded-full border border-border-strong/60 bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-primary">
                          {tCatalog("optionsCount", { count: product.variants.length })}
                        </span>
                      )}
                      {product.compareAtPaisa && (
                        <span className="haat-shimmer rounded-full border border-accent/40 bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-fg">
                          {locale === "bn" ? "উৎসবের ছাড়" : "Festive Edit"}
                        </span>
                      )}
                    </div>

                    {product.macroImage && (
                      <span className="haat-badge-float absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full border border-border-strong/60 bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                        <ZoomIn className="h-3 w-3 text-primary" />
                        {tCatalog("macroHint")}
                      </span>
                    )}
                  </button>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <span>{maker}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        <Star className="h-3.5 w-3.5 fill-marigold text-marigold" />
                        {product.rating.toFixed(1)}
                        <span className="text-ink-muted">({product.reviewCount})</span>
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-medium leading-snug text-ink">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="text-left hover:text-primary transition-colors"
                      >
                        {title}
                      </button>
                    </h3>

                    <div className="mt-3 flex items-baseline gap-2.5">
                      <span className="tabular-price inline-flex items-center rounded-full border border-border-strong/70 bg-surface-warm/80 px-2.5 py-0.5 text-lg font-semibold text-ink">
                        {formatPaisaToBdt(product.pricePaisa, locale)}
                      </span>
                      {product.compareAtPaisa && (
                        <span className="tabular-price text-sm text-ink-muted line-through">
                          {formatPaisaToBdt(product.compareAtPaisa, locale)}
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs">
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
                      <span className="text-ink-muted">{tCatalog("openBoxCod")}</span>
                    </div>

                    <div className="mt-5 flex items-center gap-2 pt-3 border-t border-border">
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleAddToBag(product)}
                        className={`haat-press flex-1 min-h-[44px] rounded-md bg-primary px-4 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50 ${
                          isJustAdded ? "haat-pop" : ""
                        }`}
                      >
                        {isJustAdded ? tPdp("addedToBag") : tCatalog("addToBag")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="haat-press min-h-[44px] rounded-md border border-border bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surface-warm"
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

          {visibleProducts.length < filteredProducts.length && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PRODUCT_PAGE_SIZE)}
                className="haat-press min-h-[48px] rounded-full border border-border bg-surface px-6 text-sm font-medium text-ink hover:bg-surface-warm"
              >
                {tCatalog("loadMore")}
              </button>
            </div>
          )}
          </div>
        </section>

        {/* Meet the Makers — 3 Human Documentary Reels with Lazy IntersectionObserver Video */}
        <section
          id="makers"
          ref={makersSectionRef}
          className="kantha-texture haat-section-band py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="haat-reveal-scroll flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="haat-section-header max-w-2xl">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-accent">
                  {tMakers("eyebrow")}
                </p>
                <h2 className="mt-1 font-display text-3xl font-medium text-ink sm:text-4xl">
                  {tMakers("title")}
                </h2>
                <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                  {tMakers("subtitle")}
                </p>
              </div>
              {allowVideo && makersVisible && (
                <button
                  type="button"
                  onClick={toggleMakerVideos}
                  aria-pressed={!makersPlaying}
                  className="haat-press inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full border border-border bg-surface px-4 text-xs font-medium text-ink hover:bg-bg"
                >
                  {makersPlaying ? (
                    <Pause className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-primary" />
                  )}
                  {makersPlaying
                    ? locale === "bn"
                      ? "কর্মশালার ভিডিও বিরতি"
                      : "Pause workshop films"
                    : locale === "bn"
                      ? "কর্মশালার ভিডিও চালান"
                      : "Play workshop films"}
                </button>
              )}
            </div>

            <div className="haat-stagger mt-10 grid gap-6 lg:grid-cols-3">
              {[
                {
                  img: "/assets/editorial/maker-tangail-loom.webp",
                  poster: "/assets/videos/makers/tangail-loom-poster.webp",
                  webm: "/assets/videos/makers/tangail-loom.webm",
                  mp4: "/assets/videos/makers/tangail-loom.mp4",
                  name: tMakers("tangailName"),
                  region: tMakers("tangailRegion"),
                  story: tMakers("tangailStory"),
                  prompt:
                    locale === "bn"
                      ? "করিম হ্যান্ডলুম টাঙ্গাইল জামদানি সম্পর্কে বলুন"
                      : "Tell me about Karim Handloom Collective Tangail Jamdani",
                  alt:
                    locale === "bn"
                      ? "টাঙ্গাইলের তাঁতি হাতে মাকু চালিয়ে জামদানি বুনছেন"
                      : "Master Bangladeshi weaver guiding a wooden shuttle across a Tangail handloom",
                },
                {
                  img: "/assets/editorial/maker-jessore-kantha.webp",
                  poster: "/assets/videos/makers/jessore-kantha-poster.webp",
                  webm: "/assets/videos/makers/jessore-kantha.webm",
                  mp4: "/assets/videos/makers/jessore-kantha.mp4",
                  name: tMakers("jessoreName"),
                  region: tMakers("jessoreRegion"),
                  story: tMakers("jessoreStory"),
                  prompt:
                    locale === "bn"
                      ? "পদ্মা নকশী কাঁথা সংঘ সম্পর্কে বলুন"
                      : "Tell me about Padma Kantha Guild Jessore Nakshi Kantha",
                  alt:
                    locale === "bn"
                      ? "যশোরের নারী শিল্পী রোদেলা বারান্দায় নকশী কাঁথা সেলাই করছেন"
                      : "Jessore woman artisan hand-stitching Nakshi Kantha embroidery in sunlit verandah",
                },
                {
                  img: "/assets/editorial/maker-dhamrai-brass.webp",
                  poster: "/assets/videos/makers/dhamrai-brass-poster.webp",
                  webm: "/assets/videos/makers/dhamrai-brass.webm",
                  mp4: "/assets/videos/makers/dhamrai-brass.mp4",
                  name: tMakers("dhamraiName"),
                  region: tMakers("dhamraiRegion"),
                  story: tMakers("dhamraiStory"),
                  prompt:
                    locale === "bn"
                      ? "ধামরাইয়ের বণিক কাঁসা-পিতল কর্মশালা সম্পর্কে বলুন"
                      : "Tell me about Banik Brass Workshop Dhamrai brass",
                  alt:
                    locale === "bn"
                      ? "ধামরাইয়ের কারিগর হাতে পেটানো পিতলের পাত্র তৈরি করছেন"
                      : "Master Dhamrai artisan hand-hammering an antique brass vessel over wooden anvil",
                },
              ].map((maker, idx) => (
                <article
                  key={maker.name}
                  className="haat-card-elevated group flex flex-col overflow-hidden rounded-2xl"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-border-strong/60 bg-surface-warm">
                    <Image
                      src={maker.img}
                      alt={maker.alt}
                      fill
                      loading="lazy"
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="haat-img-zoom object-cover"
                    />
                    {allowVideo && makersVisible && (
                      <video
                        ref={(el) => {
                          makerVideoRefs.current[idx] = el;
                        }}
                        autoPlay={makersPlaying}
                        muted
                        loop
                        playsInline
                        preload="none"
                        poster={maker.poster}
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full object-cover"
                      >
                        <source src={maker.webm} type="video/webm" />
                        <source src={maker.mp4} type="video/mp4" />
                      </video>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <span className="haat-shimmer inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-surface-warm px-3 py-1 text-[11px] font-medium text-success">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {tMakers("verifiedMaker")}
                      </span>
                      <h3 className="mt-4 font-display text-xl font-medium text-ink">
                        {maker.name}
                      </h3>
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin className="h-3.5 w-3.5 text-accent" />
                        {maker.region}
                      </p>
                      <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                        {maker.story}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={conciergeLoading}
                      onClick={() => {
                        setConciergeOpen(true);
                        void handleConciergeAsk(maker.prompt);
                      }}
                      className="haat-press mt-6 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-md border border-border px-4 text-xs font-medium text-ink hover:bg-surface-warm disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <MessageSquare className="h-4 w-4 text-primary" />
                      {tMakers("viewWorkshop")}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* PDP Quick-Inspect Modal */}
      {selectedProduct !== null && (
        <ProductQuickViewModal
          locale={locale}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {/* Calm Editorial Haat Concierge Side Drawer */}
      {conciergeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tCon("title")}
          className="haat-backdrop fixed inset-0 z-50 flex justify-end"
          style={{ backgroundColor: "var(--overlay-scrim)" }}
          onClick={() => setConciergeOpen(false)}
        >
          <div
            className="haat-drawer flex h-full w-full max-w-md flex-col border-l border-border bg-bg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kantha-texture flex items-start justify-between border-b border-border bg-surface-warm/90 p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-marigold concierge-dot" />
                  <h2 className="font-display text-xl font-medium text-ink">
                    {tCon("title")}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{tCon("subtitle")}</p>
              </div>
              <button
                type="button"
                onClick={() => setConciergeOpen(false)}
                aria-label={tCon("close")}
                className="haat-icon-btn inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-surface-warm"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-border bg-surface px-5 py-3">
              {[tCon("chip1"), tCon("chip2"), tCon("chip3")].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={conciergeLoading}
                  onClick={() => void handleConciergeAsk(chip)}
                  className="haat-press min-h-[44px] rounded-full border border-border bg-surface-warm/70 px-3.5 py-2 text-[11px] font-medium text-ink hover:border-primary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.length === 1 && (
                <div className="flex justify-center pt-2">
                  <Image
                    src="/assets/empty-states/empty-messages.svg"
                    alt=""
                    width={72}
                    height={72}
                    loading="lazy"
                    unoptimized
                  />
                </div>
              )}
              {messages.map((msg) => {
                const match = msg.suggestedMatch;
                const localProduct = match
                  ? products.find(
                      (product) =>
                        product.id === match.id || product.slug === match.slug
                    )
                  : undefined;
                const matchTitle = match
                  ? locale === "bn"
                    ? match.titleBn || match.titleEn
                    : match.titleEn
                  : "";
                const matchImage = localProduct?.heroImage ?? match?.imageUrl ?? "";
                const matchAlt = localProduct
                  ? locale === "bn"
                    ? localProduct.altBn
                    : localProduct.altEn
                  : matchTitle;

                return (
                  <div
                    key={msg.id}
                    className={`haat-anim-reveal flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-primary text-primary-fg"
                          : "border border-border bg-surface text-ink"
                      }`}
                    >
                      {msg.text}
                    </div>

                    {match && (
                      <div className="mt-2.5 w-full max-w-[92%] rounded-xl border border-border bg-surface p-3.5 shadow-sm">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-accent">
                          {tCon("approveTitle")}
                        </p>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-warm">
                            <Image
                              src={matchImage}
                              alt={matchAlt}
                              fill
                              loading="lazy"
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">
                              {matchTitle}
                            </p>
                            <p className="tabular-price mt-0.5 text-sm font-semibold text-primary">
                              {formatPaisaToBdt(match.pricePaisa, locale)}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                              {match.sellerName}
                            </p>
                          </div>
                        </div>
                        {localProduct ? (
                          <>
                            <p className="mt-2 text-[11px] text-ink-muted">
                              {tCon("approveNote")}
                            </p>
                            <button
                              type="button"
                              disabled={msg.approved}
                              onClick={() =>
                                approveConciergeProposal(msg.id, localProduct)
                              }
                              className={`haat-press mt-3 min-h-[44px] w-full rounded-md px-4 text-xs font-medium ${
                                msg.approved
                                  ? "bg-success/15 text-success cursor-default"
                                  : "bg-primary text-primary-fg hover:bg-primary-hover"
                              }`}
                            >
                              {msg.approved
                                ? tCon("approvedBtn")
                                : tCon("approveBtn")}
                            </button>
                          </>
                        ) : (
                          <Link
                            href={`/products/${match.slug}`}
                            className="haat-press mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-border bg-surface-warm px-4 text-xs font-medium text-ink hover:border-primary"
                          >
                            {locale === "bn"
                              ? "পণ্যটি দেখুন"
                              : "View product page"}
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {conciergeLoading && (
                <div
                  className="haat-anim-reveal flex items-start"
                  role="status"
                  aria-live="polite"
                >
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3 text-xs text-ink-muted">
                    <span
                      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-border border-t-primary"
                      aria-hidden="true"
                    />
                    {locale === "bn"
                      ? "লাইভ ক্যাটালগ খোঁজা হচ্ছে…"
                      : "Checking the live catalog…"}
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!conciergeLoading) {
                  void handleConciergeAsk(conciergeInput);
                }
              }}
              className="flex items-center gap-2 border-t border-border bg-surface p-4"
            >
              <input
                type="text"
                value={conciergeInput}
                onChange={(e) => setConciergeInput(e.target.value)}
                placeholder={tCon("placeholder")}
                aria-label={tCon("placeholder")}
                className="haat-field min-h-[44px] flex-1 rounded-md border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-ink-muted"
              />
              <button
                type="submit"
                disabled={conciergeLoading || !conciergeInput.trim()}
                className="haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {tCon("send")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label={locale === "bn" ? "মোবাইল নেভিগেশন" : "Mobile quick actions"}
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-border bg-surface/95 backdrop-blur-sm md:hidden"
      >
        <Link
          href="/shop"
          className="haat-press flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] text-ink-muted"
        >
          <LayoutGrid className="h-4 w-4 text-primary" />
          {tNav("shop")}
        </Link>
        <Link
          href="/makers"
          className="haat-press flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] text-ink-muted"
        >
          <MapPin className="h-4 w-4 text-marigold" />
          {tNav("makers")}
        </Link>
        <button
          type="button"
          onClick={() => setBagOpen(true)}
          className="haat-press flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] text-ink"
        >
          <ShoppingBag className="h-4 w-4 text-primary" />
          {tNav("cart")} ({bagCount})
        </button>
        <Link
          href="/account"
          className="haat-press flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] text-ink-muted"
        >
          <User className="h-4 w-4 text-ink-muted" />
          {tNav("account")}
        </Link>
      </nav>
    </div>
  );
}
