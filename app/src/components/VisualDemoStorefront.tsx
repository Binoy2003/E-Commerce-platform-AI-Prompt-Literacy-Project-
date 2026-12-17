"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  Check,
  LayoutGrid,
  MapPin,
  MessageSquare,
  Minus,
  PackagePlus,
  Pause,
  Play,
  Plus,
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
import {
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  estimateBdShippingPaisa,
  formatPaisaToBdt,
} from "@/lib/format";
import { getPanelRouteForRole, isHaatRole, type HaatRole } from "@/lib/rbac";
import { BrandWordmark } from "./BrandWordmark";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";

interface BagItem {
  product: DemoProduct;
  sku: string;
  variantLabel: string;
  unitPricePaisa: number;
  maxStock: number;
  qty: number;
}

interface ConciergeMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestedProduct?: DemoProduct;
  approved?: boolean;
}

const DEMO_BD_DISTRICTS: Array<{
  division: string;
  district: string;
  upazila?: string;
  labelEn: string;
  labelBn: string;
}> = [
  {
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Dhanmondi",
    labelEn: "Dhaka Metro (Dhanmondi / Gulshan / Uttara)",
    labelBn: "ঢাকা মেট্রো (ধানমন্ডি / গুলশান / উত্তরা)",
  },
  {
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Savar",
    labelEn: "Savar / Gazipur (Dhaka Suburb)",
    labelBn: "সাভার / গাজীপুর (ঢাকা উপশহর)",
  },
  {
    division: "Chattogram",
    district: "Chattogram",
    labelEn: "Chattogram City",
    labelBn: "চট্টগ্রাম শহর",
  },
  {
    division: "Sylhet",
    district: "Sylhet",
    labelEn: "Sylhet City",
    labelBn: "সিলেট শহর",
  },
  {
    division: "Rajshahi",
    district: "Rajshahi",
    labelEn: "Rajshahi",
    labelBn: "রাজশাহী",
  },
  {
    division: "Khulna",
    district: "Jashore",
    labelEn: "Khulna / Jashore",
    labelBn: "খুলনা / যশোর",
  },
];

const PRODUCT_PAGE_SIZE = 12;

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function VisualDemoStorefront({
  locale,
  products,
  categories = DEMO_CATEGORIES,
  catalogSource,
  isIsolatedDemo,
  userRole = null,
}: {
  locale: "en" | "bn";
  products: DemoProduct[];
  categories?: DemoCategory[];
  catalogSource: "postgres_rls" | "static_fallback";
  isIsolatedDemo: boolean;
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
  const tBag = useTranslations("bag");

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PRODUCT_PAGE_SIZE);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [conciergeInput, setConciergeInput] = useState("");
  const [heroPrompt, setHeroPrompt] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<DemoProduct | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [showMacroInModal, setShowMacroInModal] = useState(false);
  const [deliveryIdx, setDeliveryIdx] = useState(0);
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
      if (selectedProduct) setSelectedProduct(null);
      else if (conciergeOpen) setConciergeOpen(false);
      else if (bagOpen) setBagOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedProduct, conciergeOpen, bagOpen]);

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

  const activeDelivery = DEMO_BD_DISTRICTS[deliveryIdx] ?? DEMO_BD_DISTRICTS[0]!;
  const deliveryEstimate = estimateBdShippingPaisa(
    activeDelivery.division,
    activeDelivery.district,
    activeDelivery.upazila
  );

  const bagCount = bag.reduce((sum, item) => sum + item.qty, 0);
  const bagSubtotal = bag.reduce((sum, item) => sum + item.unitPricePaisa * item.qty, 0);
  const bagShipping =
    bagSubtotal === 0 || bagSubtotal >= BD_FREE_SHIPPING_THRESHOLD_PAISA
      ? 0
      : deliveryEstimate.feePaisa;
  const freeShippingRemaining = Math.max(0, BD_FREE_SHIPPING_THRESHOLD_PAISA - bagSubtotal);

  function addToBag(product: DemoProduct, variantIdx = 0) {
    const variant = product.variants[variantIdx] ?? product.variants[0];
    if (!variant || variant.stockCount <= 0) return;
    const variantLabel = locale === "bn" ? variant.labelBn : variant.labelEn;

    setBag((prev) => {
      const existing = prev.find((i) => i.sku === variant.sku);
      if (existing) {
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
          variantLabel,
          unitPricePaisa: variant.pricePaisa,
          maxStock: variant.stockCount,
          qty: 1,
        },
      ];
    });

    setAddedFlashId(product.id);
    if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setAddedFlashId(null), 1400);
  }

  function updateBagQty(sku: string, delta: number) {
    setBag((prev) =>
      prev
        .map((item) => {
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return { ...item, qty: 0 };
          return { ...item, qty: Math.min(Math.max(1, item.maxStock), nextQty) };
        })
        .filter((item) => item.qty > 0)
    );
  }

  function handleConciergeAsk(rawQuery: string) {
    const query = rawQuery.trim();
    if (!query) return;

    const q = query.toLowerCase();
    let reply = "";
    let match: DemoProduct | undefined;

    if (q.includes("panjabi") || q.includes("পাঞ্জাবি") || q.includes("summer") || q.includes("গরম")) {
      match = products.find((p) => p.slug.includes("panjabi")) ?? products[1];
      reply =
        locale === "bn"
          ? `ঢাকার গরমের জন্য "${match?.titleBn}" দারুণ মানাবে — প্রাকৃতিক নীল রঙে হাতে বোনা সুতি, দাম ${formatPaisaToBdt(match?.pricePaisa ?? 245_000, "bn")}। নিচে অনুমোদন দিলে আপনার ব্যাগে যোগ করে দিচ্ছি।`
          : `For humid Dhaka weather, "${match?.titleEn}" is woven in breathable natural-dyed indigo cotton at ${formatPaisaToBdt(match?.pricePaisa ?? 245_000, "en")} (open-box COD eligible). Approve below to add it to your bag.`;
    } else if (
      q.includes("padma") ||
      q.includes("jessore") ||
      q.includes("jashore") ||
      q.includes("kantha") ||
      q.includes("পদ্মা") ||
      q.includes("কাঁথা")
    ) {
      match = products.find((p) => p.slug.includes("kantha-cotton-throw")) ?? products[2];
      reply =
        locale === "bn"
          ? `পদ্মা নকশী কাঁথা সংঘের ১৪ জন নারী শিল্পীর হাতে তৈরি "${match?.titleBn}" (${formatPaisaToBdt(match?.pricePaisa ?? 360_000, "bn")}) এখন স্টকে আছে এবং এতে ফ্রি ডেলিভারি প্রযোজ্য।`
          : `Crafted by 14 women artisans at Padma Kantha Guild in Jhikargacha, "${match?.titleEn}" (${formatPaisaToBdt(match?.pricePaisa ?? 360_000, "en")}) ships with free maker delivery and open-box COD.`;
    } else if (
      q.includes("banik") ||
      q.includes("brass") ||
      q.includes("lamp") ||
      q.includes("dhamrai") ||
      q.includes("পিতল") ||
      q.includes("প্রদীপ") ||
      q.includes("ধামরাই")
    ) {
      match = products.find((p) => p.slug.includes("brass-lamp")) ?? products[4];
      reply =
        locale === "bn"
          ? `ধামরাইয়ের বণিক কাঁসা-পিতল কর্মশালার "${match?.titleBn}" (${formatPaisaToBdt(match?.pricePaisa ?? 285_000, "bn")}) হাতে পেটানো ঐতিহ্যবাহী পিতলের তৈরি এবং ফ্রি ডেলিভারি প্রযোজ্য।`
          : `Cast and hand-hammered by Banik Brass Workshop in Dhamrai, "${match?.titleEn}" (${formatPaisaToBdt(match?.pricePaisa ?? 285_000, "en")}) ships with free delivery and open-box COD.`;
    } else if (
      q.includes("karim") ||
      q.includes("tangail") ||
      q.includes("jamdani") ||
      q.includes("করিম") ||
      q.includes("টাঙ্গাইল") ||
      q.includes("sylhet") ||
      q.includes("সিলেট") ||
      q.includes("delivery") ||
      q.includes("koto din") ||
      q.includes("কত দিন")
    ) {
      match = products.find((p) => p.slug.includes("jamdani")) ?? products[0];
      reply =
        locale === "bn"
          ? `করিম হ্যান্ডলুম কালেক্টিভের "${match?.titleBn}" (${formatPaisaToBdt(match?.pricePaisa ?? 420_000, "bn")}) সিলেটে পৌঁছাতে ৩–৫ কর্মদিবস লাগে। যেহেতু মূল্য ৳২,৫০০-এর বেশি, ডেলিভারি সম্পূর্ণ ফ্রি!`
          : `Karim Handloom Collective's "${match?.titleEn}" (${formatPaisaToBdt(match?.pricePaisa ?? 420_000, "en")}) arrives in Sylhet in 3–5 working days (1–2 days in Dhaka) with free maker shipping and open-box COD.`;
    } else {
      match = products.find((p) => p.slug.includes("tea")) ?? products[3];
      reply =
        locale === "bn"
          ? `৳২,৫০০ টাকার মধ্যে উপহারের জন্য "${match?.titleBn}" (${formatPaisaToBdt(match?.pricePaisa ?? 165_000, "bn")}) সবচেয়ে পছন্দের — ধামরাইয়ের পোড়ামাটির কেটলি ও শ্রীমঙ্গলের খাঁটি চা পাতা একসাথে।`
          : `Under ৳2,500, our top gift pick is "${match?.titleEn}" (${formatPaisaToBdt(match?.pricePaisa ?? 165_000, "en")}) — kiln-fired Dhamrai terracotta teapot + 2 cups paired with single-estate Sreemangal tea.`;
    }

    setMessages((prev) => [
      ...prev,
      { id: makeId("u"), role: "user", text: query },
      {
        id: makeId("a"),
        role: "assistant",
        text: reply,
        suggestedProduct: match,
        approved: false,
      },
    ]);
    setConciergeInput("");
  }

  function approveConciergeProposal(msgId: string, product: DemoProduct) {
    addToBag(product, 0);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, approved: true } : m))
    );
  }

  const activeVariant =
    selectedProduct?.variants[selectedVariantIdx] ?? selectedProduct?.variants[0];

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
            {isIsolatedDemo && (
              <Link
                href="/account"
                className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                {locale === "bn" ? "ডেমো প্রোফাইল →" : "Demo Personas →"}
              </Link>
            )}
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
            {isHaatRole(userRole) && (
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
                    if (heroPrompt.trim()) {
                      setConciergeOpen(true);
                      handleConciergeAsk(heroPrompt);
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
                    className="haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-surface-warm px-4 text-xs font-medium text-ink hover:bg-border/60"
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
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="haat-reveal-scroll">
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
                  className={`haat-card-shadow group flex flex-col overflow-hidden rounded-2xl border bg-surface text-left ${
                    categoryFilter === cat.slug
                      ? "border-primary/60 ring-1 ring-primary/30"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-warm">
                    <Image
                      src={cat.image}
                      alt={title}
                      fill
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
        </section>

        {/* Curated Editorial Product Grid with Lazy Macro-Weave Hover */}
        <section id="collections" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="haat-reveal-scroll flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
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
              const firstVariantStock = product.variants[0]?.stockCount ?? 0;
              const outOfStock = firstVariantStock <= 0;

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
                  className="haat-card-shadow group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(product);
                      setSelectedVariantIdx(0);
                      setShowMacroInModal(false);
                    }}
                    className="relative aspect-[4/5] w-full overflow-hidden bg-surface-warm text-left"
                  >
                    <Image
                      src={product.heroImage}
                      alt={alt}
                      fill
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
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="haat-media-fade object-cover opacity-0 group-hover:opacity-100"
                      />
                    )}

                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-ink">
                        {origin}
                      </span>
                      {product.compareAtPaisa && (
                        <span className="haat-shimmer rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-fg">
                          {locale === "bn" ? "উৎসবের ছাড়" : "Festive Edit"}
                        </span>
                      )}
                    </div>

                    {product.macroImage && (
                      <span className="haat-badge-float absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-ink-muted">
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
                        onClick={() => {
                          setSelectedProduct(product);
                          setSelectedVariantIdx(0);
                          setShowMacroInModal(false);
                        }}
                        className="text-left hover:text-primary transition-colors"
                      >
                        {title}
                      </button>
                    </h3>

                    <div className="mt-3 flex items-baseline gap-2.5">
                      <span className="tabular-price text-lg font-semibold text-ink">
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
                        onClick={() => addToBag(product, 0)}
                        className={`haat-press flex-1 min-h-[44px] rounded-md bg-primary px-4 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50 ${
                          isJustAdded ? "haat-pop" : ""
                        }`}
                      >
                        {isJustAdded ? tPdp("addedToBag") : tCatalog("addToBag")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(product);
                          setSelectedVariantIdx(0);
                          setShowMacroInModal(false);
                        }}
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
        </section>

        {/* Meet the Makers — 3 Human Documentary Reels with Lazy IntersectionObserver Video */}
        <section
          id="makers"
          ref={makersSectionRef}
          className="kantha-texture mt-20 border-y border-border bg-surface-warm/80 py-16"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="haat-reveal-scroll flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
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
                  className="haat-card-shadow group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-warm">
                    <Image
                      src={maker.img}
                      alt={maker.alt}
                      fill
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
                      <span className="haat-shimmer inline-flex items-center gap-1.5 rounded-full bg-surface-warm px-3 py-1 text-[11px] font-medium text-success">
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
                      onClick={() => {
                        setConciergeOpen(true);
                        handleConciergeAsk(maker.prompt);
                      }}
                      className="haat-press mt-6 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-md border border-border px-4 text-xs font-medium text-ink hover:bg-surface-warm"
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
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={locale === "bn" ? selectedProduct.titleBn : selectedProduct.titleEn}
          className="haat-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--overlay-scrim)" }}
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="haat-modal relative grid max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              aria-label={tPdp("close")}
              className="haat-icon-btn absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-surface-warm"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative min-h-[360px] overflow-hidden bg-surface-warm md:col-span-6 md:min-h-[480px]">
              <Image
                src={selectedProduct.heroImage}
                alt={locale === "bn" ? selectedProduct.altBn : selectedProduct.altEn}
                fill
                sizes="(max-width: 768px) 100vw, 448px"
                className={`haat-media-fade object-cover ${
                  showMacroInModal && selectedProduct.macroImage ? "opacity-0" : "opacity-100"
                }`}
              />
              {selectedProduct.macroImage && (
                <Image
                  src={selectedProduct.macroImage}
                  alt={locale === "bn" ? `${selectedProduct.altBn} — সূক্ষ্ম বুনন` : `${selectedProduct.altEn} — macro weave`}
                  fill
                  sizes="(max-width: 768px) 100vw, 448px"
                  className={`haat-media-fade object-cover ${
                    showMacroInModal ? "opacity-100" : "opacity-0"
                  }`}
                />
              )}
              {selectedProduct.macroImage && (
                <div className="absolute bottom-4 left-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMacroInModal(false)}
                    className={`haat-press min-h-[44px] rounded-full px-4 text-xs font-medium ${
                      !showMacroInModal
                        ? "bg-primary text-primary-fg"
                        : "bg-surface/90 text-ink"
                    }`}
                  >
                    {tPdp("viewFull")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMacroInModal(true)}
                    className={`haat-press min-h-[44px] rounded-full px-4 text-xs font-medium ${
                      showMacroInModal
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
                  {locale === "bn" ? selectedProduct.craftOriginBn : selectedProduct.craftOriginEn}
                </p>
                <h2 className="mt-1 font-display text-2xl font-medium text-ink">
                  {locale === "bn" ? selectedProduct.titleBn : selectedProduct.titleEn}
                </h2>
                <p className="mt-3 text-sm text-ink-muted leading-relaxed">
                  {locale === "bn"
                    ? selectedProduct.descriptionBn
                    : selectedProduct.descriptionEn}
                </p>

                <div className="mt-4 flex items-baseline gap-3">
                  <span className="tabular-price text-2xl font-semibold text-ink">
                    {formatPaisaToBdt(
                      activeVariant?.pricePaisa ?? selectedProduct.pricePaisa,
                      locale
                    )}
                  </span>
                  {selectedProduct.compareAtPaisa && (
                    <span className="tabular-price text-sm text-ink-muted line-through">
                      {formatPaisaToBdt(selectedProduct.compareAtPaisa, locale)}
                    </span>
                  )}
                </div>

                <div className="mt-5">
                  <p className="text-xs font-medium text-ink">{tPdp("selectSize")}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedProduct.variants.map((v, idx) => (
                      <button
                        key={v.sku}
                        type="button"
                        disabled={v.stockCount <= 0}
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`haat-press min-h-[44px] rounded-md border px-3.5 text-xs font-medium disabled:opacity-45 ${
                          selectedVariantIdx === idx
                            ? "border-primary bg-primary text-primary-fg"
                            : "border-border bg-surface text-ink hover:bg-surface-warm"
                        }`}
                      >
                        {locale === "bn" ? v.labelBn : v.labelEn}
                      </button>
                    ))}
                  </div>
                  {activeVariant && (
                    <p className="mt-2 text-xs text-ink-muted">
                      {activeVariant.stockCount <= 3
                        ? tCatalog("lowStock", { count: activeVariant.stockCount })
                        : tCatalog("inStock")}
                    </p>
                  )}
                </div>

                <div className="mt-6 rounded-xl border border-border bg-surface-warm/70 p-4">
                  <label
                    htmlFor="bd-delivery-zone"
                    className="flex items-center gap-1.5 text-xs font-medium text-ink"
                  >
                    <Truck className="h-4 w-4 text-primary" />
                    {tPdp("deliveryTo")}
                  </label>
                  <select
                    id="bd-delivery-zone"
                    value={deliveryIdx}
                    onChange={(e) => setDeliveryIdx(Number(e.target.value))}
                    className="haat-field mt-2 min-h-[44px] w-full rounded-md border border-border bg-surface px-3 text-xs text-ink"
                  >
                    {DEMO_BD_DISTRICTS.map((d, i) => (
                      <option key={`${d.district}-${d.upazila ?? "all"}`} value={i}>
                        {locale === "bn" ? d.labelBn : d.labelEn}
                      </option>
                    ))}
                  </select>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-ink-muted">
                      {tPdp("eta", { days: deliveryEstimate.etaDays })}
                    </span>
                    {(activeVariant?.pricePaisa ?? selectedProduct.pricePaisa) >=
                    BD_FREE_SHIPPING_THRESHOLD_PAISA ? (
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

              <div className="mt-6 flex gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  disabled={!activeVariant || activeVariant.stockCount <= 0}
                  onClick={() => {
                    addToBag(selectedProduct, selectedVariantIdx);
                    setSelectedProduct(null);
                    setBagOpen(true);
                  }}
                  className="haat-press flex-1 min-h-[46px] rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                >
                  {tPdp("addToBag")}
                </button>
              </div>
            </div>
          </div>
        </div>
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
                  onClick={() => handleConciergeAsk(chip)}
                  className="haat-press min-h-[44px] rounded-full border border-border bg-surface-warm/70 px-3.5 py-2 text-[11px] font-medium text-ink hover:border-primary"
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
                    unoptimized
                  />
                </div>
              )}
              {messages.map((msg) => (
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

                  {msg.suggestedProduct && (
                    <div className="mt-2.5 w-full max-w-[92%] rounded-xl border border-border bg-surface p-3.5 shadow-sm">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-accent">
                        {tCon("approveTitle")}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-warm">
                          <Image
                            src={msg.suggestedProduct.heroImage}
                            alt={
                              locale === "bn"
                                ? msg.suggestedProduct.altBn
                                : msg.suggestedProduct.altEn
                            }
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">
                            {locale === "bn"
                              ? msg.suggestedProduct.titleBn
                              : msg.suggestedProduct.titleEn}
                          </p>
                          <p className="tabular-price mt-0.5 text-sm font-semibold text-primary">
                            {formatPaisaToBdt(msg.suggestedProduct.pricePaisa, locale)}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-ink-muted">{tCon("approveNote")}</p>
                      <button
                        type="button"
                        disabled={msg.approved}
                        onClick={() =>
                          approveConciergeProposal(msg.id, msg.suggestedProduct!)
                        }
                        className={`haat-press mt-3 min-h-[44px] w-full rounded-md px-4 text-xs font-medium ${
                          msg.approved
                            ? "bg-success/15 text-success cursor-default"
                            : "bg-primary text-primary-fg hover:bg-primary-hover"
                        }`}
                      >
                        {msg.approved ? tCon("approvedBtn") : tCon("approveBtn")}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleConciergeAsk(conciergeInput);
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
                className="haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-fg hover:bg-primary-hover"
              >
                <Send className="h-3.5 w-3.5" />
                {tCon("send")}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Slide-Over Bag Drawer */}
      {bagOpen && (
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
                <X className="h-4 w-4" />
              </button>
            </div>

            {bag.length > 0 && (
              <div className="border-b border-border bg-surface-warm/70 px-5 py-3 text-xs">
                {freeShippingRemaining === 0 ? (
                  <p className="font-medium text-success">
                    {tPdp("freeShippingUnlocked")}
                  </p>
                ) : (
                  <p className="text-ink-muted">
                    {locale === "bn"
                      ? `আরো ${formatPaisaToBdt(freeShippingRemaining, "bn")} যোগ করলেই ফ্রি ডেলিভারি!`
                      : `Add ${formatPaisaToBdt(freeShippingRemaining, "en")} more to unlock free delivery.`}
                  </p>
                )}
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
                  <div
                    className="haat-progress h-full rounded-full bg-success"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((bagSubtotal / BD_FREE_SHIPPING_THRESHOLD_PAISA) * 100)
                      )}%`,
                    }}
                  />
                </div>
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
                  {bag.map((item) => (
                    <li
                      key={item.sku}
                      className="flex gap-3.5 rounded-xl border border-border bg-surface p-3.5"
                    >
                      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-warm">
                        <Image
                          src={item.product.heroImage}
                          alt={locale === "bn" ? item.product.altBn : item.product.altEn}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {locale === "bn" ? item.product.titleBn : item.product.titleEn}
                          </p>
                          <p className="text-xs text-ink-muted">{item.variantLabel}</p>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-md border border-border">
                            <button
                              type="button"
                              aria-label={locale === "bn" ? "পরিমাণ কমান" : "Decrease quantity"}
                              onClick={() => updateBagQty(item.sku, -1)}
                              className="haat-press inline-flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-surface-warm"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="tabular-price px-2.5 text-xs font-medium">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={item.qty >= item.maxStock}
                              aria-label={locale === "bn" ? "পরিমাণ বাড়ান" : "Increase quantity"}
                              onClick={() => updateBagQty(item.sku, 1)}
                              className="haat-press inline-flex h-11 w-11 items-center justify-center rounded-md text-ink hover:bg-surface-warm disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="tabular-price text-sm font-semibold text-ink">
                            {formatPaisaToBdt(item.unitPricePaisa * item.qty, locale)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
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
                      {locale === "bn" ? activeDelivery.labelBn : activeDelivery.district})
                    </span>
                    <span className="tabular-price font-medium text-success">
                      {bagShipping === 0
                        ? tBag("freeLabel")
                        : formatPaisaToBdt(bagShipping, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 font-semibold text-ink">
                    <span>{tBag("total")}</span>
                    <span className="tabular-price">
                      {formatPaisaToBdt(bagSubtotal + bagShipping, locale)}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-ink-muted">{tBag("noSurpriseFees")}</p>
                <Link
                  href="/account"
                  className="haat-press mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
                >
                  {tBag("checkoutBtn")}
                </Link>
              </div>
            )}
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
