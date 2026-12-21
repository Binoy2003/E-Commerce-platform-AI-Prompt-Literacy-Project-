"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  Check,
  CheckCircle2,
  ImageIcon,
  PackagePlus,
} from "lucide-react";
import {
  createSellerProductSchema,
  SELLER_PRODUCT_CATEGORIES,
  VERIFIED_HERO_ASSET_OPTIONS,
  VERIFIED_MACRO_ASSET_OPTIONS,
  type VerifiedHeroImage,
  type VerifiedMacroImage,
} from "@/lib/seller-product-schema";
import { formatPaisaToBdt } from "@/lib/format";
import { isHaatRole, type HaatRole } from "@/lib/rbac";
import { SiteHeader } from "./SiteHeader";
import { Footer } from "./Footer";

interface PanelUser {
  id: string;
  email?: string | null;
  name?: string | null;
  role: string;
}

interface CreatedProduct {
  id: string;
  slug: string;
  variantId: string;
  sku: string;
  sellerId: string;
  stockQty: number;
  titleEn: string;
  titleBn: string;
}

const FIELD_CLASS =
  "haat-field mt-1 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink";

export function ManualProductPanel({
  locale,
  _user,
  userRole = null,
}: {
  locale: "en" | "bn";
  _user?: PanelUser | null;
  userRole?: HaatRole | null;
}) {
  const t = useTranslations("sellerPanel");
  const resolvedRole = isHaatRole(userRole)
    ? userRole
    : isHaatRole(_user?.role)
      ? _user.role
      : null;

  const [categorySlug, setCategorySlug] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionBn, setDescriptionBn] = useState("");
  const [craftOriginEn, setCraftOriginEn] = useState("");
  const [craftOriginBn, setCraftOriginBn] = useState("");
  const [priceBdt, setPriceBdt] = useState("");
  const [stockQty, setStockQty] = useState("");
  const [variantLabelEn, setVariantLabelEn] = useState("Standard");
  const [variantLabelBn, setVariantLabelBn] = useState("স্ট্যান্ডার্ড");
  const [heroImage, setHeroImage] = useState<string>(
    VERIFIED_HERO_ASSET_OPTIONS[0].path
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setUploadingImage(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/seller/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; title?: string };
      if (!res.ok || !data.url) {
        setUploadError(
          data.title ??
            (locale === "bn"
              ? "ছবি আপলোড করা যায়নি।"
              : "Failed to upload image.")
        );
        return;
      }
      setHeroImage(data.url);
    } catch {
      setUploadError(
        locale === "bn"
          ? "ছবি আপলোডে নেটওয়ার্ক ত্রুটি।"
          : "Network error while uploading image."
      );
    } finally {
      setUploadingImage(false);
    }
  }
  const [macroImage, setMacroImage] = useState<VerifiedMacroImage>(
    VERIFIED_MACRO_ASSET_OPTIONS[0].path
  );

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [createdProduct, setCreatedProduct] = useState<CreatedProduct | null>(null);

  const numericPrice = Number(priceBdt);
  const hasValidPrice =
    priceBdt.trim().length > 0 &&
    Number.isFinite(numericPrice) &&
    numericPrice > 0;
  const pricePreview = hasValidPrice
    ? formatPaisaToBdt(Math.round(numericPrice * 100), locale)
    : null;

  const selectedCategory = SELLER_PRODUCT_CATEGORIES.find(
    (category) => category.slug === categorySlug
  );
  const displayTitle = locale === "bn" ? titleBn : titleEn;
  const displayDescription = locale === "bn" ? descriptionBn : descriptionEn;
  const displayOrigin = locale === "bn" ? craftOriginBn : craftOriginEn;
  const displayVariant = locale === "bn" ? variantLabelBn : variantLabelEn;
  const hasPreviewContent = Boolean(
    displayTitle.trim() ||
      displayDescription.trim() ||
      selectedCategory ||
      pricePreview
  );

  function resetForm() {
    setCategorySlug("");
    setTitleEn("");
    setTitleBn("");
    setDescriptionEn("");
    setDescriptionBn("");
    setCraftOriginEn("");
    setCraftOriginBn("");
    setPriceBdt("");
    setStockQty("");
    setVariantLabelEn("Standard");
    setVariantLabelBn("স্ট্যান্ডার্ড");
    setHeroImage(VERIFIED_HERO_ASSET_OPTIONS[0].path);
    setMacroImage(VERIFIED_MACRO_ASSET_OPTIONS[0].path);
    setErrorMsg(null);
    setFieldErrors({});
  }

  function handleAddAnother() {
    setCreatedProduct(null);
    resetForm();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setFieldErrors({});

    setBusy(true);
    try {
      // Client-side schema validation (shared with /api/seller/products)
      const parsedPriceBdt =
        priceBdt.trim() === "" ? Number.NaN : Number(priceBdt.trim());
      const parsedStockQty =
        stockQty.trim() === "" ? Number.NaN : Number(stockQty.trim());
      const result = createSellerProductSchema.safeParse({
        categorySlug,
        titleEn: titleEn.trim(),
        titleBn: titleBn.trim(),
        descriptionEn: descriptionEn.trim(),
        descriptionBn: descriptionBn.trim(),
        craftOriginEn: craftOriginEn.trim(),
        craftOriginBn: craftOriginBn.trim(),
        priceBdt: parsedPriceBdt,
        stockQty: parsedStockQty,
        variantLabelEn: variantLabelEn.trim(),
        variantLabelBn: variantLabelBn.trim(),
        heroImage,
        macroImage,
      });

      if (!result.success) {
        const flat = result.error.flatten().fieldErrors;
        const errors: Record<string, string[]> = {};
        for (const [field, msgs] of Object.entries(flat)) {
          if (msgs && msgs.length > 0) errors[field] = msgs;
        }
        setFieldErrors(errors);
        setErrorMsg(t("errorValidation"));
        setBusy(false);
        return;
      }

      const payload = {
        categorySlug: result.data.categorySlug,
        titleEn: result.data.titleEn,
        titleBn: result.data.titleBn,
        descriptionEn: result.data.descriptionEn,
        descriptionBn: result.data.descriptionBn,
        craftOriginEn: result.data.craftOriginEn,
        craftOriginBn: result.data.craftOriginBn,
        priceBdt: result.data.priceBdt,
        stockQty: result.data.stockQty,
        variantLabelEn: result.data.variantLabelEn,
        variantLabelBn: result.data.variantLabelBn,
        heroImage: result.data.heroImage,
        macroImage: result.data.macroImage,
      };

      const res = await fetch("/api/seller/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        title?: string;
        errors?: Record<string, string[]>;
        product?: Omit<CreatedProduct, "titleEn" | "titleBn">;
      };

      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        if (res.status === 401) {
          setErrorMsg(t("errorUnauthorized"));
        } else if (res.status === 403) {
          setErrorMsg(t("errorForbidden"));
        } else if (res.status === 400) {
          setErrorMsg(t("errorValidation"));
        } else if (res.status === 409) {
          setErrorMsg(t("errorConflict"));
        } else if (res.status === 429) {
          setErrorMsg(t("errorRateLimit"));
        } else {
          setErrorMsg(data.title ?? t("errorGeneric"));
        }
        return;
      }

      if (!data.product) {
        setErrorMsg(t("errorGeneric"));
        return;
      }

      setCreatedProduct({
        ...data.product,
        titleEn: titleEn.trim(),
        titleBn: titleBn.trim(),
      });
    } catch {
      setErrorMsg(t("errorNetwork"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg text-ink">
      <SiteHeader locale={locale} userRole={resolvedRole} active="panel" />

      <main className="haat-stagger mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <section className="haat-glass rounded-2xl border p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            <PackagePlus className="h-4 w-4" />
            {t("badge")}
          </div>
          <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">{t("subtitle")}</p>
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="haat-toast mt-6 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {errorMsg}
          </div>
        )}

        {createdProduct ? (
          <section className="haat-glass mt-8 rounded-2xl border p-6 sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-medium text-ink">
              {t("successTitle")}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-muted">
              {t("successBody", {
                title:
                  locale === "bn" ? createdProduct.titleBn : createdProduct.titleEn,
              })}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`/${locale}#collections`}
                className="haat-press inline-flex min-h-[44px] items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
              >
                {t("viewStorefront")}
              </a>
              <button
                type="button"
                onClick={handleAddAnother}
                className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
              >
                {t("addAnother")}
              </button>
            </div>
          </section>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <section className="haat-glass rounded-2xl border p-5 sm:p-6 lg:col-span-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                {t("formEyebrow")}
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-medium text-ink">
                {t("formTitle")}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">{t("formSubtitle")}</p>

              {errorMsg && (
                <div
                  role="alert"
                  className="haat-toast mt-5 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="product-category" className="block text-xs font-medium text-ink">
                      {t("categoryLabel")}
                    </label>
                    <select
                      id="product-category"
                      required
                      value={categorySlug}
                      onChange={(e) => setCategorySlug(e.target.value)}
                      className={FIELD_CLASS}
                    >
                      <option value="">{t("categoryPlaceholder")}</option>
                      {SELLER_PRODUCT_CATEGORIES.map((category) => (
                        <option key={category.slug} value={category.slug}>
                          {locale === "bn" ? category.nameBn : category.nameEn}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.categorySlug && (
                      <p className="mt-1 text-xs text-danger">{fieldErrors.categorySlug[0]}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="product-title-en" className="block text-xs font-medium text-ink">
                      {t("titleEnLabel")}
                    </label>
                    <input
                      id="product-title-en"
                      type="text"
                      required
                      maxLength={160}
                      value={titleEn}
                      onChange={(e) => setTitleEn(e.target.value)}
                      className={FIELD_CLASS}
                    />
                    {fieldErrors.titleEn && (
                      <p className="mt-1 text-xs text-danger">{fieldErrors.titleEn[0]}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="product-title-bn" className="block text-xs font-medium text-ink">
                      {t("titleBnLabel")}
                    </label>
                    <input
                      id="product-title-bn"
                      type="text"
                      required
                      maxLength={160}
                      value={titleBn}
                      onChange={(e) => setTitleBn(e.target.value)}
                      className={FIELD_CLASS}
                    />
                    {fieldErrors.titleBn && (
                      <p className="mt-1 text-xs text-danger">{fieldErrors.titleBn[0]}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="product-description-en"
                      className="block text-xs font-medium text-ink"
                    >
                      {t("descriptionEnLabel")}
                    </label>
                    <textarea
                      id="product-description-en"
                      required
                      maxLength={3000}
                      rows={4}
                      value={descriptionEn}
                      onChange={(e) => setDescriptionEn(e.target.value)}
                      className={`${FIELD_CLASS} min-h-[104px] py-2`}
                    />
                    {fieldErrors.descriptionEn && (
                      <p className="mt-1 text-xs text-danger">{fieldErrors.descriptionEn[0]}</p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="product-description-bn"
                      className="block text-xs font-medium text-ink"
                    >
                      {t("descriptionBnLabel")}
                    </label>
                    <textarea
                      id="product-description-bn"
                      required
                      maxLength={3000}
                      rows={4}
                      value={descriptionBn}
                      onChange={(e) => setDescriptionBn(e.target.value)}
                      className={`${FIELD_CLASS} min-h-[104px] py-2`}
                    />
                    {fieldErrors.descriptionBn && (
                      <p className="mt-1 text-xs text-danger">{fieldErrors.descriptionBn[0]}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="product-origin-en"
                      className="block text-xs font-medium text-ink"
                    >
                      {t("originEnLabel")}
                    </label>
                    <input
                      id="product-origin-en"
                      type="text"
                      required
                      maxLength={120}
                      placeholder={t("originPlaceholderEn")}
                      value={craftOriginEn}
                      onChange={(e) => setCraftOriginEn(e.target.value)}
                      className={FIELD_CLASS}
                    />
                    {fieldErrors.craftOriginEn && (
                      <p className="mt-1 text-xs text-danger">{fieldErrors.craftOriginEn[0]}</p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="product-origin-bn"
                      className="block text-xs font-medium text-ink"
                    >
                      {t("originBnLabel")}
                    </label>
                    <input
                      id="product-origin-bn"
                      type="text"
                      required
                      maxLength={120}
                      placeholder={t("originPlaceholderBn")}
                      value={craftOriginBn}
                      onChange={(e) => setCraftOriginBn(e.target.value)}
                      className={FIELD_CLASS}
                    />
                    {fieldErrors.craftOriginBn && (
                      <p className="mt-1 text-xs text-danger">{fieldErrors.craftOriginBn[0]}</p>
                    )}
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="product-price" className="block text-xs font-medium text-ink">
                        {t("priceLabel")}
                      </label>
                      <input
                        id="product-price"
                        type="number"
                        required
                        min={1}
                        step="0.01"
                        inputMode="decimal"
                        placeholder={t("pricePlaceholder")}
                        value={priceBdt}
                        onChange={(e) => setPriceBdt(e.target.value)}
                        className={FIELD_CLASS}
                      />
                      <p className="mt-1 text-xs text-ink-muted">{t("priceHint")}</p>
                      {pricePreview && (
                        <p className="tabular-price mt-1 text-xs font-semibold text-primary">
                          {t("pricePreview", { price: pricePreview })}
                        </p>
                      )}
                      {fieldErrors.priceBdt && (
                        <p className="mt-1 text-xs text-danger">{fieldErrors.priceBdt[0]}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="product-stock" className="block text-xs font-medium text-ink">
                        {t("stockLabel")}
                      </label>
                      <input
                        id="product-stock"
                        type="number"
                        required
                        min={0}
                        max={100000}
                        step={1}
                        inputMode="numeric"
                        placeholder={t("stockPlaceholder")}
                        value={stockQty}
                        onChange={(e) => setStockQty(e.target.value)}
                        className={FIELD_CLASS}
                      />
                      <p className="mt-1 text-xs text-ink-muted">{t("stockHint")}</p>
                      {fieldErrors.stockQty && (
                        <p className="mt-1 text-xs text-danger">{fieldErrors.stockQty[0]}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="product-variant-en"
                        className="block text-xs font-medium text-ink"
                      >
                        {t("variantEnLabel")}
                      </label>
                      <input
                        id="product-variant-en"
                        type="text"
                        required
                        maxLength={120}
                        placeholder={t("variantPlaceholderEn")}
                        value={variantLabelEn}
                        onChange={(e) => setVariantLabelEn(e.target.value)}
                        className={FIELD_CLASS}
                      />
                      {fieldErrors.variantLabelEn && (
                        <p className="mt-1 text-xs text-danger">{fieldErrors.variantLabelEn[0]}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="product-variant-bn"
                        className="block text-xs font-medium text-ink"
                      >
                        {t("variantBnLabel")}
                      </label>
                      <input
                        id="product-variant-bn"
                        type="text"
                        required
                        maxLength={120}
                        placeholder={t("variantPlaceholderBn")}
                        value={variantLabelBn}
                        onChange={(e) => setVariantLabelBn(e.target.value)}
                        className={FIELD_CLASS}
                      />
                      {fieldErrors.variantLabelBn && (
                        <p className="mt-1 text-xs text-danger">{fieldErrors.variantLabelBn[0]}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-ink">{t("heroImageLabel")}</p>
                      <p className="mt-1 text-xs text-ink-muted">{t("heroImageHint")}</p>
                    </div>
                    <label className="haat-press inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-primary bg-primary/10 px-4 text-xs font-semibold text-primary hover:bg-primary/20">
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={uploadingImage}
                        onChange={(e) => {
                          void handleImageUpload(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                        className="sr-only"
                      />
                      {uploadingImage
                        ? locale === "bn"
                          ? "আপলোড হচ্ছে…"
                          : "Uploading…"
                        : locale === "bn"
                          ? "নিজের ছবি আপলোড করুন"
                          : "Upload Real Image"}
                    </label>
                  </div>
                  {uploadError && (
                    <p className="mt-2 text-xs text-danger">{uploadError}</p>
                  )}
                  {heroImage.startsWith("/api/uploads/") && (
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-primary/40 bg-surface-warm p-2.5">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                        <Image
                          src={heroImage}
                          alt={locale === "bn" ? "আপলোডকৃত ছবি" : "Uploaded preview"}
                          fill
                          unoptimized
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <p className="text-xs font-medium text-ink">
                        {locale === "bn"
                          ? "আপনার নিজস্ব ছবি নির্বাচিত হয়েছে"
                          : "Your uploaded product photo is selected"}
                      </p>
                    </div>
                  )}
                  <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                    {VERIFIED_HERO_ASSET_OPTIONS.map((asset) => {
                      const selected = heroImage === asset.path;
                      const label = locale === "bn" ? asset.labelBn : asset.labelEn;
                      return (
                        <button
                          key={asset.path}
                          type="button"
                          aria-pressed={selected}
                          aria-label={t("selectImage", { name: label })}
                          title={label}
                          onClick={() => setHeroImage(asset.path)}
                          className={`haat-press relative rounded-lg border-2 bg-bg p-1.5 text-left ${
                            selected
                              ? "border-primary"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <span className="relative block aspect-square overflow-hidden rounded-md bg-surface-warm">
                            <Image
                              src={asset.path}
                              alt=""
                              fill
                              loading="lazy"
                              sizes="(max-width: 640px) 30vw, 128px"
                              className="object-cover"
                            />
                            {selected && (
                              <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-fg">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </span>
                          <span className="mt-1 block truncate text-[11px] text-ink-muted">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {fieldErrors.heroImage && (
                    <p className="mt-1 text-xs text-danger">{fieldErrors.heroImage[0]}</p>
                  )}
                </div>

                <div className="border-t border-border pt-6">
                  <p className="text-xs font-medium text-ink">{t("macroImageLabel")}</p>
                  <p className="mt-1 text-xs text-ink-muted">{t("macroImageHint")}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                    {VERIFIED_MACRO_ASSET_OPTIONS.map((asset) => {
                      const selected = macroImage === asset.path;
                      const label = locale === "bn" ? asset.labelBn : asset.labelEn;
                      return (
                        <button
                          key={asset.path}
                          type="button"
                          aria-pressed={selected}
                          aria-label={t("selectImage", { name: label })}
                          title={label}
                          onClick={() => setMacroImage(asset.path)}
                          className={`haat-press relative rounded-lg border-2 bg-bg p-1.5 text-left ${
                            selected
                              ? "border-primary"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          <span className="relative block aspect-square overflow-hidden rounded-md bg-surface-warm">
                            <Image
                              src={asset.path}
                              alt=""
                              fill
                              loading="lazy"
                              sizes="(max-width: 640px) 30vw, 128px"
                              className="object-cover"
                            />
                            {selected && (
                              <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-fg">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </span>
                          <span className="mt-1 block truncate text-[11px] text-ink-muted">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {fieldErrors.macroImage && (
                    <p className="mt-1 text-xs text-danger">{fieldErrors.macroImage[0]}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
                  <button
                    type="submit"
                    disabled={busy}
                    className="haat-press inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                  >
                    <PackagePlus className="h-4 w-4" />
                    {busy ? t("submitting") : t("submitBtn")}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={resetForm}
                    className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm disabled:opacity-50"
                  >
                    {t("resetBtn")}
                  </button>
                  <p className="basis-full text-xs text-ink-muted sm:basis-auto">
                    {t("requiredNote")}
                  </p>
                </div>
              </form>
            </section>

            <aside className="lg:col-span-4">
              <div className="haat-glass sticky top-24 rounded-2xl border p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-medium text-ink">
                    {t("previewTitle")}
                  </h2>
                  <span className="h-2 w-2 rounded-full bg-success" />
                </div>

                {hasPreviewContent ? (
                  <>
                    <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface-warm">
                      <Image
                        src={heroImage}
                        alt={t("previewHeroAlt")}
                        fill
                        loading="lazy"
                        sizes="(max-width: 1024px) 100vw, 360px"
                        className="object-cover"
                      />
                      <span className="absolute bottom-2 right-2 block h-14 w-14 overflow-hidden rounded-lg border-2 border-surface shadow-sm">
                        <Image
                          src={macroImage}
                          alt={t("previewMacroAlt")}
                          fill
                          loading="lazy"
                          sizes="56px"
                          className="object-cover"
                        />
                      </span>
                    </div>
                    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-accent">
                      {selectedCategory
                        ? locale === "bn"
                          ? selectedCategory.nameBn
                          : selectedCategory.nameEn
                        : t("previewEmptyTitle")}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-medium text-ink">
                      {displayTitle.trim() || titleEn.trim() || titleBn.trim() || t("previewEmptyTitle")}
                    </h3>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                      {displayDescription.trim() || t("previewEmptyBody")}
                    </p>
                    <dl className="mt-4 space-y-2 border-t border-border pt-4 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-ink-muted">{t("previewPrice")}</dt>
                        <dd className="tabular-price font-semibold text-ink">
                          {pricePreview ?? "—"}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-ink-muted">{t("previewOrigin")}</dt>
                        <dd className="text-right font-medium text-ink">
                          {displayOrigin.trim() || "—"}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-ink-muted">{t("previewStock")}</dt>
                        <dd className="tabular-price font-medium text-ink">
                          {stockQty.trim() !== "" && Number.isFinite(Number(stockQty))
                            ? t("previewStockValue", { count: Number(stockQty) })
                            : "—"}
                        </dd>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <dt className="text-ink-muted">{t("previewVariant")}</dt>
                        <dd className="text-right font-medium text-ink">
                          {displayVariant.trim() || "—"}
                        </dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <div className="mt-4 flex flex-col items-center rounded-xl border border-border bg-bg p-6 text-center text-xs text-ink-muted">
                    <ImageIcon className="mb-3 h-8 w-8 text-accent" />
                    <p className="font-medium text-ink">{t("previewEmptyTitle")}</p>
                    <p className="mt-1">{t("previewEmptyBody")}</p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer locale={locale} />
    </div>
  );
}
