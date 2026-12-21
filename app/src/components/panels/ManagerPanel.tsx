"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  Archive,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FilePenLine,
  Megaphone,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { PortalOptionsNav } from "@/components/panels/PortalOptionsNav";
import { formatPaisaToBdt } from "@/lib/format";
import type {
  ManagerProductRow,
  OrderSummaryRow,
} from "@/modules/rbac/queries";

const STATUS_BADGE: Record<string, string> = {
  active: "bg-success/10 text-success border-success/30",
  draft: "bg-warning/10 text-warning border-warning/30",
  archived: "bg-surface-warm text-ink-muted border-border-strong",
};

type StatusFilter = "all" | "active" | "draft" | "archived";

const ORDERS_AWAITING_ACTION = new Set([
  "pending_payment",
  "paid",
  "cod_confirmed",
  "processing",
]);

export function ManagerPanel({
  locale,
  products: initialProducts,
  orders,
}: {
  locale: "en" | "bn";
  products: ManagerProductRow[];
  orders: OrderSummaryRow[];
}) {
  const t = useTranslations("panels");
  const [products, setProducts] = useState(initialProducts);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [updatedId, setUpdatedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const productStatusLabel = (status: string): string => {
    if (status === "active") return t("sellerStatusActive");
    if (status === "draft") return t("sellerStatusDraft");
    if (status === "archived") return t("sellerStatusArchived");
    return status;
  };

  const orderStatusLabel = (status: string): string => {
    if (status === "pending_payment") return t("orderStatusPendingPayment");
    if (status === "paid") return t("orderStatusPaid");
    if (status === "cod_confirmed") return t("orderStatusCodConfirmed");
    if (status === "processing") return t("orderStatusProcessing");
    if (status === "shipped") return t("orderStatusShipped");
    if (status === "delivered") return t("orderStatusDelivered");
    if (status === "cancelled") return t("orderStatusCancelled");
    if (status === "refunded") return t("orderStatusRefunded");
    return status;
  };

  const pendingReviewCount = products.filter(
    (product) => product.status === "draft"
  ).length;
  const activeProductsCount = products.filter(
    (product) => product.status === "active"
  ).length;
  const archivedProductsCount = products.filter(
    (product) => product.status === "archived"
  ).length;
  const ordersAwaitingAction = orders.filter((order) =>
    ORDERS_AWAITING_ACTION.has(order.status)
  ).length;

  const totalProducts = products.length;
  const pct = (count: number) =>
    totalProducts > 0 ? Math.round((count / totalProducts) * 100) : 0;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProducts = products.filter((product) => {
    if (statusFilter !== "all" && product.status !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      product.titleEn,
      product.titleBn,
      product.sellerName ?? "",
      product.sellerNameBn ?? "",
      product.categorySlug ?? "",
      product.slug,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const kpis = [
    {
      key: "pending-review",
      label: t("managerKpiPendingReview"),
      hint: t("managerKpiPendingReviewHint"),
      value: pendingReviewCount,
      icon: Clock,
      badgeClass: "border-warning/30 bg-warning/10 text-warning",
    },
    {
      key: "active-products",
      label: t("managerKpiActiveProducts"),
      hint: t("managerKpiActiveProductsHint"),
      value: activeProductsCount,
      icon: CheckCircle2,
      badgeClass: "border-success/30 bg-success/10 text-success",
    },
    {
      key: "orders-action",
      label: t("managerKpiOrdersAction"),
      hint: t("managerKpiOrdersActionHint"),
      value: ordersAwaitingAction,
      icon: Store,
      badgeClass: "border-primary/30 bg-primary/10 text-primary",
    },
  ];

  async function moderate(productId: string, status: "active" | "draft" | "archived") {
    if (pendingId) return;
    setPendingId(productId);
    setUpdatedId(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/rbac/moderate-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, status }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        title?: string;
        product?: { id: string; status: string };
      };
      if (!res.ok || !data.product) {
        setErrorMsg(data.title ?? t("managerError"));
        return;
      }
      const nextStatus = data.product.status;
      setProducts((prev) =>
        prev.map((row) =>
          row.id === productId ? { ...row, status: nextStatus } : row
        )
      );
      setUpdatedId(productId);
    } catch {
      setErrorMsg(t("managerError"));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <main className="haat-stagger mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PortalOptionsNav role="manager" locale={locale} activeKey="moderation" />
      <section className="haat-card-elevated rounded-2xl p-6 sm:p-8">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t("badge")} · {t("managerTitle")}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          {t("managerTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          {t("managerSubtitle")}
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-surface px-3 py-1 text-xs text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          {t("managerModerationNote")}
        </p>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="haat-toast mt-5 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </div>
      )}
      {updatedId && (
        <p
          role="status"
          className="haat-toast mt-5 inline-flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("managerUpdated")}
        </p>
      )}

      <section className="mt-6" aria-labelledby="manager-quick-links-title">
        <h2
          id="manager-quick-links-title"
          className="font-display text-xl font-medium text-ink"
        >
          {t("managerQuickLinksTitle")}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Link
            href="/ads"
            className="haat-card-elevated group flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
          >
            <span className="flex items-start gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Megaphone className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display text-lg font-medium text-ink">
                  {t("managerRunAds")}
                </span>
                <span className="mt-1 block text-sm text-ink-muted">
                  {t("managerRunAdsBody")}
                </span>
              </span>
            </span>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
          <Link
            href="/ads/admin"
            className="haat-card-elevated group flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
          >
            <span className="flex items-start gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display text-lg font-medium text-ink">
                  {t("managerAdModeration")}
                </span>
                <span className="mt-1 block text-sm text-ink-muted">
                  {t("managerAdModerationBody")}
                </span>
              </span>
            </span>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </section>

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-5 sm:p-6"
        aria-labelledby="manager-kpis-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="manager-kpis-title"
            className="font-display text-xl font-medium text-ink"
          >
            {t("managerStatusSummaryTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted">
            {t("managerProductsTitle")} · {totalProducts}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <article key={kpi.key} className="haat-card-elevated rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      {kpi.label}
                    </p>
                    <p className="tabular-price mt-2 text-2xl font-semibold text-ink">
                      {kpi.value}
                    </p>
                  </div>
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${kpi.badgeClass}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {kpi.hint}
                </p>
              </article>
            );
          })}
        </div>

      </section>

      <section
        className="haat-card-elevated mt-6 rounded-2xl p-6"
        aria-labelledby="manager-products-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="manager-products-title" className="font-display text-2xl font-medium text-ink">
            {t("managerProductsTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {totalProducts}
          </span>
        </div>

        <div className="mt-4 grid gap-3 rounded-xl border border-border-strong bg-bg p-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="relative">
            <label htmlFor="manager-product-search" className="sr-only">
              {t("managerSearchLabel")}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="manager-product-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("managerSearchPlaceholder")}
              className="haat-field min-h-[44px] w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-sm text-ink"
            />
          </div>
          <div>
            <label htmlFor="manager-product-status" className="sr-only">
              {t("managerFilterStatus")}
            </label>
            <select
              id="manager-product-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="haat-field min-h-[44px] w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-ink sm:w-auto"
            >
              <option value="all">{t("managerFilterAll")}</option>
              <option value="active">{t("sellerStatusActive")}</option>
              <option value="draft">{t("sellerStatusDraft")}</option>
              <option value="archived">{t("sellerStatusArchived")}</option>
            </select>
          </div>
        </div>
        <p className="mt-2 text-xs text-ink-muted" role="status" aria-live="polite">
          {t("managerFilterResults", {
            shown: filteredProducts.length,
            total: totalProducts,
          })}
        </p>

        {products.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("managerProductsEmpty")}
          </p>
        ) : filteredProducts.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("managerNoMatches")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 grid gap-4 lg:grid-cols-2">
            {filteredProducts.map((product) => {
              const isPending = pendingId === product.id;
              return (
                <article
                  key={product.id}
                  className="rounded-xl border border-border-strong bg-bg p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-ink-muted">
                        {product.categorySlug ?? "—"} ·{" "}
                        {locale === "bn"
                          ? product.sellerNameBn ?? product.sellerName ?? "—"
                          : product.sellerName ?? "—"}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-medium leading-snug text-ink">
                        {locale === "bn" ? product.titleBn : product.titleEn}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_BADGE[product.status] ?? STATUS_BADGE.archived
                      }`}
                    >
                      {productStatusLabel(product.status)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="tabular-price text-sm font-semibold text-ink">
                      {formatPaisaToBdt(product.basePricePaisa, locale)}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {product.status !== "active" && (
                        <button
                          type="button"
                          disabled={isPending || Boolean(pendingId)}
                          onClick={() => void moderate(product.id, "active")}
                          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("managerActivate")}
                        </button>
                      )}
                      {product.status === "active" && (
                        <button
                          type="button"
                          disabled={isPending || Boolean(pendingId)}
                          onClick={() => void moderate(product.id, "draft")}
                          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm disabled:opacity-50"
                        >
                          <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("managerDraft")}
                        </button>
                      )}
                      {product.status !== "archived" && (
                        <button
                          type="button"
                          disabled={isPending || Boolean(pendingId)}
                          onClick={() => void moderate(product.id, "archived")}
                          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:border-danger hover:text-danger disabled:opacity-50"
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("managerArchive")}
                        </button>
                      )}
                      {product.status === "active" && (
                        <Link
                          href={`/products/${product.slug}`}
                          className="haat-press inline-flex min-h-[40px] items-center rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-primary hover:border-primary"
                        >
                          {t("sellerViewShop")}
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-4 sm:p-5"
        aria-label={t("managerStatusSummaryTitle")}
      >
        <div className="rounded-xl border border-border-strong bg-surface p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              {t("sellerStatusActive")} ({activeProductsCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
              {t("sellerStatusDraft")} ({pendingReviewCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-ink-muted" aria-hidden="true" />
              {t("sellerStatusArchived")} ({archivedProductsCount})
            </span>
          </div>
          <div
            className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-warm"
            role="img"
            aria-label={t("managerStatusSummaryTitle")}
          >
            {activeProductsCount > 0 && (
              <div
                className="haat-progress h-full bg-success"
                style={{ width: `${pct(activeProductsCount)}%` }}
              />
            )}
            {pendingReviewCount > 0 && (
              <div
                className="haat-progress h-full bg-warning"
                style={{ width: `${pct(pendingReviewCount)}%` }}
              />
            )}
            {archivedProductsCount > 0 && (
              <div
                className="haat-progress h-full bg-ink-muted"
                style={{ width: `${pct(archivedProductsCount)}%` }}
              />
            )}
          </div>
        </div>
      </section>

      <section
        id="orders"
        className="haat-section-band mt-6 scroll-mt-24 rounded-2xl border border-border-strong p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Store className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("managerOrdersTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {orders.length}
          </span>
        </div>

        {orders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface p-5 text-sm text-ink-muted">
            {t("managerOrdersEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 overflow-x-auto rounded-xl border border-border-strong bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 font-medium">{t("managerOrderNumber")}</th>
                  <th className="px-4 py-3 font-medium">{t("managerOrderBuyer")}</th>
                  <th className="px-4 py-3 font-medium">{t("managerOrderStatus")}</th>
                  <th className="px-4 py-3 font-medium">{t("managerOrderTotal")}</th>
                  <th className="px-4 py-3 font-medium">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-border/60 last:border-b-0">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-ink">
                      {order.number}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      {order.buyerLabel}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="rounded-full border border-border-strong bg-surface-warm px-2.5 py-0.5 font-medium text-ink">
                        {orderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="tabular-price px-4 py-3 text-xs font-semibold text-ink">
                      {formatPaisaToBdt(order.totalPaisa, locale)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      {new Date(order.createdAt).toLocaleDateString(
                        locale === "bn" ? "bn-BD" : "en-BD",
                        { timeZone: "Asia/Dhaka" }
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
