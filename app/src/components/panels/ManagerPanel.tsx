"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  FilePenLine,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { formatPaisaToBdt } from "@/lib/format";
import type {
  ManagerProductRow,
  OrderSummaryRow,
} from "@/modules/rbac/queries";

const STATUS_BADGE: Record<string, string> = {
  active: "bg-success/10 text-success border-success/30",
  draft: "bg-warning/10 text-warning border-warning/30",
  archived: "bg-surface-warm text-ink-muted border-border",
};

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
      <section className="haat-glass rounded-2xl border p-6 sm:p-8">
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

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-medium text-ink">
            {t("managerProductsTitle")}
          </h2>
          <span className="text-xs text-ink-muted">{products.length}</span>
        </div>

        {products.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("managerProductsEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 grid gap-4 lg:grid-cols-2">
            {products.map((product) => {
              const isPending = pendingId === product.id;
              return (
                <article
                  key={product.id}
                  className="rounded-xl border border-border bg-bg p-4"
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
                      {product.status}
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
                          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm disabled:opacity-50"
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
                          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-danger hover:text-danger disabled:opacity-50"
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          {t("managerArchive")}
                        </button>
                      )}
                      {product.status === "active" && (
                        <Link
                          href={`/products/${product.slug}`}
                          className="haat-press inline-flex min-h-[40px] items-center rounded-md border border-border bg-surface px-3 text-xs font-medium text-primary hover:border-primary"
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

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Store className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("managerOrdersTitle")}
          </h2>
        </div>

        {orders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("managerOrdersEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                  <th className="py-2 pr-4 font-medium">{t("managerOrderNumber")}</th>
                  <th className="py-2 pr-4 font-medium">{t("managerOrderBuyer")}</th>
                  <th className="py-2 pr-4 font-medium">{t("managerOrderStatus")}</th>
                  <th className="py-2 pr-4 font-medium">{t("managerOrderTotal")}</th>
                  <th className="py-2 font-medium">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-border/60 last:border-b-0">
                    <td className="py-3 pr-4 font-mono text-xs font-medium text-ink">
                      {order.number}
                    </td>
                    <td className="py-3 pr-4 text-xs text-ink-muted">
                      {order.buyerLabel}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <span className="rounded-full border border-border bg-surface-warm px-2.5 py-0.5 font-medium text-ink">
                        {order.status}
                      </span>
                    </td>
                    <td className="tabular-price py-3 pr-4 text-xs font-semibold text-ink">
                      {formatPaisaToBdt(order.totalPaisa, locale)}
                    </td>
                    <td className="py-3 text-xs text-ink-muted">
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
