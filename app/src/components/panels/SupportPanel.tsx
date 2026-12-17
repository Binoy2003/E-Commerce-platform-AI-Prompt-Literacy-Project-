"use client";

import { useTranslations } from "next-intl";
import {
  Inbox,
  Mail,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { formatPaisaToBdt } from "@/lib/format";
import type {
  OrderSummaryRow,
  SupportEmailRow,
} from "@/modules/rbac/queries";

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

  return (
    <main className="haat-stagger mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="haat-glass rounded-2xl border p-6 sm:p-8">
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

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Ticket className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("supportOrdersTitle")}
          </h2>
          <span className="text-xs text-ink-muted">{orders.length}</span>
        </div>

        {orders.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("supportOrdersEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                  <th className="py-2 pr-4 font-medium">{t("supportOrderNumber")}</th>
                  <th className="py-2 pr-4 font-medium">{t("supportOrderBuyer")}</th>
                  <th className="py-2 pr-4 font-medium">{t("supportOrderStatus")}</th>
                  <th className="py-2 pr-4 font-medium">{t("supportOrderTotal")}</th>
                  <th className="py-2 font-medium">{t("supportOrderDate")}</th>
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

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Inbox className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("supportInboxTitle")}
          </h2>
          <span className="text-xs text-ink-muted">{emails.length}</span>
        </div>

        {emails.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("supportInboxEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 grid gap-3">
            {emails.map((email) => (
              <article
                key={email.id}
                className="rounded-xl border border-border bg-bg p-4"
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
