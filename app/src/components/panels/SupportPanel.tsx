"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Inbox,
  Mail,
  ShieldCheck,
  Sparkles,
  Ticket,
  Truck,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { PortalOptionsNav } from "@/components/panels/PortalOptionsNav";
import { formatPaisaToBdt } from "@/lib/format";
import type {
  OrderSummaryRow,
  SupportEmailRow,
} from "@/modules/rbac/queries";

type SupportFilter = "all" | "cod" | "transit" | "delivered" | "cancelled";

function matchesSupportFilter(order: OrderSummaryRow, filter: SupportFilter): boolean {
  if (filter === "all") return true;
  if (filter === "cod") return order.status === "cod_confirmed";
  if (filter === "transit") return order.status === "shipped";
  if (filter === "delivered") return order.status === "delivered";
  return order.status === "cancelled";
}

function supportOrderStatusClass(status: string): string {
  if (status === "delivered") return "border-success/30 bg-success/10 text-success";
  if (status === "shipped" || status === "processing") {
    return "border-primary/30 bg-primary/10 text-primary";
  }
  if (status === "cancelled" || status === "refunded") {
    return "border-danger/30 bg-danger/10 text-danger";
  }
  if (status === "cod_confirmed" || status === "pending_payment" || status === "paid") {
    return "border-warning/30 bg-warning/10 text-warning";
  }
  return "border-border-strong bg-surface-warm text-ink-muted";
}

export function SupportPanel({
  locale,
  orders,
  emails,
}: {
  locale: "en" | "bn";
  orders: OrderSummaryRow[];
  emails: SupportEmailRow[];
}) {
  const t = useTranslations("panels");
  const [statusFilter, setStatusFilter] = useState<SupportFilter>("all");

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

  const totalOrders = orders.length;
  const codPendingCount = orders.filter((order) =>
    matchesSupportFilter(order, "cod")
  ).length;
  const inTransitCount = orders.filter((order) =>
    matchesSupportFilter(order, "transit")
  ).length;
  const deliveredCount = orders.filter((order) =>
    matchesSupportFilter(order, "delivered")
  ).length;
  const cancelledCount = orders.filter((order) =>
    matchesSupportFilter(order, "cancelled")
  ).length;
  const otherCount = Math.max(
    0,
    totalOrders -
      codPendingCount -
      inTransitCount -
      deliveredCount -
      cancelledCount
  );

  const pct = (count: number) =>
    totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0;

  const filteredOrders = orders.filter((order) =>
    matchesSupportFilter(order, statusFilter)
  );

  const filterOptions: Array<{
    value: SupportFilter;
    label: string;
    count: number;
  }> = [
    { value: "all", label: t("supportFilterAll"), count: totalOrders },
    { value: "cod", label: t("supportFilterCodPending"), count: codPendingCount },
    { value: "transit", label: t("supportFilterInTransit"), count: inTransitCount },
    { value: "delivered", label: t("supportFilterDelivered"), count: deliveredCount },
    { value: "cancelled", label: t("supportFilterCancelled"), count: cancelledCount },
  ];

  const kpis = [
    {
      key: "total-orders",
      label: t("supportKpiTotalOrders"),
      hint: t("supportKpiTotalOrdersHint"),
      value: totalOrders,
      icon: Ticket,
      badgeClass: "border-primary/30 bg-primary/10 text-primary",
    },
    {
      key: "cod-pending",
      label: t("supportKpiCodPending"),
      hint: t("supportKpiCodPendingHint"),
      value: codPendingCount,
      icon: Coins,
      badgeClass: "border-warning/30 bg-warning/10 text-warning",
    },
    {
      key: "in-transit",
      label: t("supportKpiInTransit"),
      hint: t("supportKpiInTransitHint"),
      value: inTransitCount,
      icon: Truck,
      badgeClass: "border-accent/30 bg-accent/10 text-accent",
    },
    {
      key: "delivered",
      label: t("supportKpiDelivered"),
      hint: t("supportKpiDeliveredHint"),
      value: deliveredCount,
      icon: CheckCircle2,
      badgeClass: "border-success/30 bg-success/10 text-success",
    },
    {
      key: "dev-inbox",
      label: t("supportKpiDevInbox"),
      hint: t("supportKpiDevInboxHint"),
      value: emails.length,
      icon: Inbox,
      badgeClass: "border-primary/30 bg-primary/10 text-primary",
    },
  ];

  return (
    <main className="haat-stagger mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PortalOptionsNav role="support" locale={locale} activeKey="orders" />
      <section className="haat-card-elevated rounded-2xl p-6 sm:p-8">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t("badge")} · {t("supportTitle")}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          {t("supportTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          {t("supportSubtitle")}
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-surface px-3 py-1 text-xs text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          {locale === "bn"
            ? "অর্ডার ও ডেভ মেইলবক্স শুধু পড়ার অনুমতি — RLS দ্বারা সুরক্ষিত"
            : "Read-only order & mailbox access — enforced by PostgreSQL RLS"}
        </p>
      </section>

      <section className="mt-6" aria-labelledby="support-quick-links-title">
        <h2
          id="support-quick-links-title"
          className="font-display text-xl font-medium text-ink"
        >
          {t("supportQuickActionsTitle")}
        </h2>
        <Link
          href="/track"
          className="haat-card-elevated group mt-3 flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"
        >
          <span className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-lg font-medium text-ink">
                {t("supportQuickTrack")}
              </span>
              <span className="mt-1 block text-sm text-ink-muted">
                {t("supportQuickTrackBody")}
              </span>
            </span>
          </span>
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      </section>

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-5 sm:p-6"
        aria-labelledby="support-kpis-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="support-kpis-title"
            className="font-display text-xl font-medium text-ink"
          >
            {t("supportSlaTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted">
            {totalOrders} · {t("supportOrdersTitle")}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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

      <section className="haat-card-elevated mt-6 rounded-2xl p-6" aria-labelledby="support-orders-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="support-orders-title" className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Ticket className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("supportOrdersTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {filteredOrders.length} / {totalOrders}
          </span>
        </div>

        <div
          role="group"
          aria-label={t("supportFilterLabel")}
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          {filterOptions.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(option.value)}
                className={`haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium ${
                  active
                    ? "border-primary bg-primary text-primary-fg"
                    : "border-border-strong bg-surface text-ink hover:border-primary hover:bg-surface-warm"
                }`}
              >
                {option.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active
                      ? "bg-primary-fg/15 text-primary-fg"
                      : "bg-surface-warm text-ink-muted"
                  }`}
                >
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>

        {orders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("supportOrdersEmpty")}
          </p>
        ) : filteredOrders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("supportNoFilterMatches")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 overflow-x-auto rounded-xl border border-border-strong bg-bg">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 font-medium">{t("supportOrderNumber")}</th>
                  <th className="px-4 py-3 font-medium">{t("supportOrderBuyer")}</th>
                  <th className="px-4 py-3 font-medium">{t("supportOrderStatus")}</th>
                  <th className="px-4 py-3 font-medium">{t("supportOrderTotal")}</th>
                  <th className="px-4 py-3 font-medium">{t("supportOrderDate")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b border-border/60 last:border-b-0">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-ink">
                      {order.number}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      {order.buyerLabel}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-medium ${supportOrderStatusClass(order.status)}`}
                      >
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

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-4 sm:p-5"
        aria-label={t("supportSlaTitle")}
      >
        <div className="mt-4 rounded-xl border border-border-strong bg-surface p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
              {t("supportFilterCodPending")} ({codPendingCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              {t("supportFilterInTransit")} ({inTransitCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              {t("supportFilterDelivered")} ({deliveredCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
              {t("supportFilterCancelled")} ({cancelledCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-ink-muted" aria-hidden="true" />
              {t("supportSlaOther")} ({otherCount})
            </span>
          </div>
          <div
            className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-warm"
            role="img"
            aria-label={t("supportSlaTitle")}
          >
            {codPendingCount > 0 && (
              <div
                className="haat-progress h-full bg-warning"
                style={{ width: `${pct(codPendingCount)}%` }}
              />
            )}
            {inTransitCount > 0 && (
              <div
                className="haat-progress h-full bg-primary"
                style={{ width: `${pct(inTransitCount)}%` }}
              />
            )}
            {deliveredCount > 0 && (
              <div
                className="haat-progress h-full bg-success"
                style={{ width: `${pct(deliveredCount)}%` }}
              />
            )}
            {cancelledCount > 0 && (
              <div
                className="haat-progress h-full bg-danger"
                style={{ width: `${pct(cancelledCount)}%` }}
              />
            )}
            {otherCount > 0 && (
              <div
                className="haat-progress h-full bg-ink-muted"
                style={{ width: `${pct(otherCount)}%` }}
              />
            )}
          </div>
        </div>
      </section>

      <section
        id="inbox"
        className="haat-section-band mt-8 scroll-mt-24 rounded-2xl border border-border-strong p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Inbox className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("supportInboxTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {emails.length}
          </span>
        </div>

        {emails.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface p-5 text-sm text-ink-muted">
            {t("supportInboxEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 grid gap-3">
            {emails.map((email) => (
              <article
                key={email.id}
                className="haat-card-elevated rounded-xl p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Mail className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      {email.subject}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {t("supportEmailTo")}: {email.toEmail}
                    </p>
                  </div>
                  <span className="text-[11px] text-ink-muted">
                    {t("supportEmailWhen")}:{" "}
                    {new Date(email.createdAt).toLocaleString(
                      locale === "bn" ? "bn-BD" : "en-BD",
                      { timeZone: "Asia/Dhaka" }
                    )}
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                  {email.preview}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
