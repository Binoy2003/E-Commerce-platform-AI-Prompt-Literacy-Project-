"use client";

import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  CheckCircle2,
  Layers,
  MapPin,
  PackagePlus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { formatPaisaToBdt } from "@/lib/format";
import type { SellerDashboardData } from "@/modules/rbac/queries";

export function SellerPanel({
  locale,
  data,
}: {
  locale: "en" | "bn";
  data: SellerDashboardData;
}) {
  const t = useTranslations("panels");

  return (
    <main className="haat-stagger mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="haat-glass rounded-2xl border p-6 sm:p-8">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t("badge")}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          {t("sellerTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          {t("sellerSubtitle")}
        </p>
      </section>

      {data.seller ? (
        <>
          <section className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="haat-card-shadow rounded-2xl border border-border bg-surface p-6 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {t("sellerWorkshop")}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-medium text-ink">
                {locale === "bn" ? data.seller.nameBn : data.seller.name}
              </h2>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                {locale === "bn" ? data.seller.regionBn : data.seller.regionEn}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 font-medium text-success">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {data.seller.status}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-warm px-3 py-1 text-ink-muted">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {data.products.length} · {data.activeCount} {t("sellerStatusActive")}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-warm px-3 py-1 text-ink-muted">
                  {t("sellerStockLabel")}: {data.totalStock}
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href={`/shop?maker=${data.seller.slug}`}
                  className="haat-press inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-bg px-4 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("sellerViewShop")}
                </Link>
              </div>
            </div>

            <Link
              href="/seller/products/new"
              className="haat-card-shadow group flex flex-col justify-between rounded-2xl border border-primary/30 bg-primary/5 p-6 transition-colors hover:border-primary lg:col-span-5"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-fg">
                <PackagePlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="mt-5">
                <span className="block font-display text-xl font-medium text-ink">
                  {t("sellerNewProduct")}
                </span>
                <span className="mt-1 block text-sm text-ink-muted">
                  {t("sellerNewProductBody")}
                </span>
              </span>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                {t("sellerNewProduct")}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </Link>
          </section>

          <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-medium text-ink">
                {t("sellerCatalogTitle")}
              </h2>
              <span className="text-xs text-ink-muted">
                {data.products.length}
              </span>
            </div>

            {data.products.length === 0 ? (
              <p className="mt-4 rounded-xl border border-border bg-surface-warm/60 p-5 text-sm text-ink-muted">
                {t("sellerCatalogEmpty")}
              </p>
            ) : (
              <div className="haat-stagger mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.products.map((product) => (
                  <article
                    key={product.id}
                    className="haat-card-shadow flex flex-col justify-between rounded-xl border border-border bg-bg p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                            product.status === "active"
                              ? "bg-success/10 text-success"
                              : product.status === "archived"
                                ? "bg-surface-warm text-ink-muted"
                                : "bg-warning/10 text-warning"
                          }`}
                        >
                          {product.status === "active" && (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          )}
                          {product.status === "active"
                            ? t("sellerStatusActive")
                            : product.status === "archived"
                              ? t("sellerStatusArchived")
                              : t("sellerStatusDraft")}
                        </span>
                        <span className="text-ink-muted">
                          {product.categorySlug ?? "—"}
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-display text-lg font-medium leading-snug text-ink">
                        {locale === "bn" ? product.titleBn : product.titleEn}
                      </h3>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-3 border-t border-border pt-3 text-xs">
                      <div>
                        <p className="text-ink-muted">{t("sellerPriceLabel")}</p>
                        <p className="tabular-price mt-0.5 text-sm font-semibold text-ink">
                          {formatPaisaToBdt(product.basePricePaisa, locale)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-ink-muted">{t("sellerStockLabel")}</p>
                        <p className="tabular-price mt-0.5 text-sm font-semibold text-ink">
                          {product.stockCount}
                        </p>
                      </div>
                      {product.status === "active" && data.seller?.slug && (
                        <Link
                          href={`/shop?maker=${data.seller.slug}`}
                          className="haat-press inline-flex min-h-[40px] items-center rounded-md border border-border bg-surface px-3 text-[11px] font-medium text-ink hover:border-primary"
                        >
                          {t("sellerViewShop")}
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="haat-glass mt-6 rounded-2xl border p-6 sm:p-8">
          <p className="text-sm text-ink-muted">{t("sellerNoWorkshop")}</p>
          <Link
            href="/seller/products/new"
            className="haat-press mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover"
          >
            <PackagePlus className="h-4 w-4" aria-hidden="true" />
            {t("sellerNewProduct")}
          </Link>
        </section>
      )}
    </main>
  );
}
