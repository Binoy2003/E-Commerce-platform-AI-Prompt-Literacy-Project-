"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  Armchair,
  ArrowLeft,
  CheckCircle2,
  HandCoins,
  Heart,
  MapPin,
  RotateCcw,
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
import { SmartFitWidget } from "./SmartFitWidget";

const DorDamModal = dynamic(
  () => import("./DorDamModal").then((mod) => mod.DorDamModal),
  { ssr: false }
);

const RoomVisualizerModal = dynamic(
  () => import("./RoomVisualizerModal").then((mod) => mod.RoomVisualizerModal),
  { ssr: false }
);

interface ReviewViewItem {
  id: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
  reviewerName: string;
}

interface ReviewsPayload {
  reviews: ReviewViewItem[];
  averageRating: number;
  totalCount: number;
}

type WishlistNotice = "signin" | "error" | null;
type ReviewNotice =
  | "signin"
  | "success"
  | "duplicate"
  | "error"
  | "rating"
  | null;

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
  const [dorDamOpen, setDorDamOpen] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const flashRef = useRef<number | null>(null);

  // Wishlist state (P2-09)
  const [authState, setAuthState] = useState<"unknown" | "authed" | "guest">(
    "unknown"
  );
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [wishlistNotice, setWishlistNotice] = useState<WishlistNotice>(null);

  // Reviews state (P2-09)
  const [reviews, setReviews] = useState<ReviewViewItem[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<ReviewNotice>(null);

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError(false);
    try {
      const res = await fetch(
        `/api/reviews?productId=${encodeURIComponent(product.id)}`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("Could not load reviews");
      const data = (await res.json()) as ReviewsPayload;
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setAverageRating(
        Number.isFinite(data.averageRating) ? data.averageRating : 0
      );
      setTotalCount(
        Number.isFinite(data.totalCount)
          ? data.totalCount
          : Array.isArray(data.reviews)
            ? data.reviews.length
            : 0
      );
    } catch {
      setReviewsError(true);
    } finally {
      setReviewsLoading(false);
    }
  }, [product.id]);

  useEffect(() => {
    let cancelled = false;

    async function loadWishlist() {
      try {
        const res = await fetch("/api/wishlist", { cache: "no-store" });
        if (res.status === 401) {
          if (!cancelled) setAuthState("guest");
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as {
          items?: Array<{ productId: string }>;
        };
        if (cancelled) return;
        setAuthState("authed");
        setWishlisted(
          Array.isArray(data.items) &&
            data.items.some((item) => item.productId === product.id)
        );
      } catch {
        // Guest/offline: leave heart untoggled until user acts.
      }
    }

    void loadWishlist();
    void loadReviews();

    return () => {
      cancelled = true;
    };
  }, [product.id, loadReviews]);

  async function handleWishlistToggle() {
    if (wishlistBusy) return;
    setWishlistBusy(true);
    setWishlistNotice(null);

    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });

      if (res.status === 401) {
        setAuthState("guest");
        setWishlistNotice("signin");
        return;
      }

      const data = (await res.json().catch(() => null)) as {
        wishlisted?: boolean;
      } | null;

      if (!res.ok || typeof data?.wishlisted !== "boolean") {
        setWishlistNotice("error");
        return;
      }

      setWishlisted(data.wishlisted);
      setAuthState("authed");
    } catch {
      setWishlistNotice("error");
    } finally {
      setWishlistBusy(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (reviewBusy) return;
    if (reviewRating < 1) {
      setReviewNotice("rating");
      return;
    }

    setReviewBusy(true);
    setReviewNotice(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          body: reviewBody,
        }),
      });

      if (res.status === 401) {
        setAuthState("guest");
        setReviewNotice("signin");
        return;
      }
      if (res.status === 409) {
        setReviewNotice("duplicate");
        return;
      }
      if (!res.ok) {
        setReviewNotice("error");
        return;
      }

      setReviewNotice("success");
      setReviewRating(0);
      setReviewTitle("");
      setReviewBody("");
      setAuthState("authed");
      await loadReviews();
    } catch {
      setReviewNotice("error");
    } finally {
      setReviewBusy(false);
    }
  }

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

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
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
              <button
                type="button"
                onClick={() => void handleWishlistToggle()}
                disabled={wishlistBusy}
                aria-pressed={wishlisted}
                aria-label={wishlisted ? t("wishlistSaved") : t("wishlistSave")}
                className={`haat-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  wishlisted
                    ? "border-danger/40 bg-danger/10 text-danger"
                    : "border-border bg-surface text-ink hover:border-primary hover:bg-surface-warm"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${
                    wishlisted ? "fill-danger text-danger" : "text-primary"
                  }`}
                  aria-hidden="true"
                />
                <span>{wishlisted ? t("wishlistSaved") : t("wishlistSave")}</span>
              </button>
              <Link
                href="/makers"
                className="haat-press inline-flex min-h-[48px] items-center justify-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
              >
                {t("askMaker")}
              </Link>
            </div>

            <div className="mt-3 grid gap-2.5 rounded-xl border border-border bg-surface-warm/60 p-4 text-xs text-ink-muted sm:grid-cols-2">
              <p className="inline-flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {tCatalog("openBoxCod")}
              </p>
              <p className="inline-flex items-start gap-2">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                {t("easyReturns")}
              </p>
              <p className="inline-flex items-start gap-2 sm:col-span-2">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                {t("deliveryNote")}
              </p>
            </div>

            {wishlistNotice && (
              <p
                role="status"
                className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
                  wishlistNotice === "error"
                    ? "border-danger/40 bg-danger/10 text-danger"
                    : "border-primary/30 bg-primary/5 text-ink-muted"
                }`}
              >
                {wishlistNotice === "signin"
                  ? t("wishlistSignIn")
                  : t("wishlistError")}
                {wishlistNotice === "signin" && (
                  <>
                    {" "}
                    <Link
                      href="/account"
                      className="font-medium text-primary hover:underline"
                    >
                      {t("reviewSignInLink")}
                    </Link>
                  </>
                )}
              </p>
            )}

            {product.categoryKey === "fashion" && (
              <div className="mt-5">
                <SmartFitWidget locale={locale} />
              </div>
            )}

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

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDorDamOpen(true)}
                className="haat-press haat-card-shadow inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md border border-accent/40 bg-surface px-4 text-xs font-medium text-accent hover:border-accent hover:bg-surface-warm"
              >
                <HandCoins className="h-4 w-4" aria-hidden="true" />
                {locale === "bn" ? "দরদাম করুন" : "Dor-Dam · Bargain"}
              </button>
              <button
                type="button"
                onClick={() => setRoomOpen(true)}
                className="haat-press haat-card-shadow inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md border border-primary/40 bg-surface px-4 text-xs font-medium text-primary hover:border-primary hover:bg-surface-warm"
              >
                <Armchair className="h-4 w-4" aria-hidden="true" />
                {locale === "bn"
                  ? "ঢাকার ঘরে দেখুন"
                  : "See in your Dhaka room"}
              </button>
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

      <section
        aria-labelledby="pdp-reviews-heading"
        className="mt-12 border-t border-border pt-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="pdp-reviews-heading"
              className="font-display text-2xl font-medium text-ink sm:text-3xl"
            >
              {t("reviewsTitle")}
            </h2>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <Star
                className="h-4 w-4 fill-marigold text-marigold"
                aria-hidden="true"
              />
              <span className="font-medium text-ink">
                {t("reviewsSummary", {
                  average: averageRating.toFixed(1),
                  count: totalCount,
                })}
              </span>
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {reviewsLoading ? (
              <p className="text-sm text-ink-muted">{t("reviewsLoading")}</p>
            ) : reviewsError ? (
              <p className="rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
                {t("reviewError")}
              </p>
            ) : reviews.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface-warm/60 p-5 text-sm text-ink-muted">
                {t("reviewsEmpty")}
              </p>
            ) : (
              <ul className="space-y-3">
                {reviews.map((review) => (
                  <li
                    key={review.id}
                    className="rounded-xl border border-border bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1"
                        aria-label={t("reviewStarAria", {
                          stars: review.rating,
                        })}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= review.rating
                                ? "fill-marigold text-marigold"
                                : "text-border"
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      {review.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-0.5 text-[11px] font-medium text-success">
                          <CheckCircle2
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          {t("reviewVerified")}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-sm font-semibold text-ink">
                      {review.title}
                    </h3>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                      {review.body}
                    </p>
                    <p className="mt-3 text-xs text-ink-muted">
                      {review.reviewerName} ·{" "}
                      {new Date(review.createdAt).toLocaleDateString(
                        locale === "bn" ? "bn-BD" : "en-BD"
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
              <h3 className="font-display text-lg font-medium text-ink">
                {t("reviewFormTitle")}
              </h3>
              {authState === "guest" && (
                <p className="mt-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-ink-muted">
                  {t("reviewSignInPrompt")}{" "}
                  <Link
                    href="/account"
                    className="font-medium text-primary hover:underline"
                  >
                    {t("reviewSignInLink")}
                  </Link>
                </p>
              )}
              <form
                onSubmit={(e) => void handleReviewSubmit(e)}
                className="mt-4 space-y-4"
              >
                <div>
                  <p className="text-xs font-medium text-ink">
                    {t("reviewRatingLabel")}
                  </p>
                  <div
                    className="mt-1.5 flex items-center gap-1"
                    role="group"
                    aria-label={t("reviewRatingLabel")}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          setReviewRating(star);
                          if (reviewNotice === "rating") setReviewNotice(null);
                        }}
                        aria-pressed={reviewRating >= star}
                        aria-label={t("reviewStarAria", { stars: star })}
                        className="haat-press inline-flex h-10 w-10 items-center justify-center rounded-md border border-transparent hover:border-border hover:bg-surface-warm"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= reviewRating
                              ? "fill-marigold text-marigold"
                              : "text-ink-muted"
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="pdp-review-title"
                    className="block text-xs font-medium text-ink"
                  >
                    {t("reviewTitleLabel")}
                  </label>
                  <input
                    id="pdp-review-title"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder={t("reviewTitlePlaceholder")}
                    className="haat-field mt-1 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pdp-review-body"
                    className="block text-xs font-medium text-ink"
                  >
                    {t("reviewBodyLabel")}
                  </label>
                  <textarea
                    id="pdp-review-body"
                    required
                    minLength={5}
                    maxLength={1500}
                    rows={4}
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    placeholder={t("reviewBodyPlaceholder")}
                    className="haat-field mt-1 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-ink"
                  />
                </div>
                {reviewNotice && (
                  <p
                    role="status"
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      reviewNotice === "success"
                        ? "border-success/40 bg-success/10 text-success"
                        : reviewNotice === "error" ||
                            reviewNotice === "rating" ||
                            reviewNotice === "duplicate"
                          ? "border-danger/40 bg-danger/10 text-danger"
                          : "border-primary/30 bg-primary/5 text-ink-muted"
                    }`}
                  >
                    {reviewNotice === "success"
                      ? t("reviewSuccess")
                      : reviewNotice === "duplicate"
                        ? t("reviewDuplicate")
                        : reviewNotice === "error"
                          ? t("reviewError")
                          : reviewNotice === "rating"
                            ? t("reviewRatingRequired")
                            : t("reviewSignInPrompt")}
                    {reviewNotice === "signin" && (
                      <>
                        {" "}
                        <Link
                          href="/account"
                          className="font-medium text-primary hover:underline"
                        >
                          {t("reviewSignInLink")}
                        </Link>
                      </>
                    )}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={reviewBusy}
                  className="haat-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                >
                  {reviewBusy ? t("reviewSubmitting") : t("reviewSubmit")}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {dorDamOpen && (
        <DorDamModal
          open={dorDamOpen}
          onClose={() => setDorDamOpen(false)}
          locale={locale}
          productId={product.id}
          productName={title}
          askingPricePaisa={activePrice}
        />
      )}

      {roomOpen && (
        <RoomVisualizerModal
          open={roomOpen}
          onClose={() => setRoomOpen(false)}
          locale={locale}
          imageSrc={product.heroImage}
          imageAlt={alt}
          productName={title}
        />
      )}
    </main>
  );
}
