"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  MapPin,
  PackageSearch,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { PortalOptionsNav } from "@/components/panels/PortalOptionsNav";
import { formatPaisaToBdt } from "@/lib/format";
import type {
  VendorInventoryRow,
  VendorStaffAssignment,
} from "@/modules/rbac/queries";

type StockFilter = "all" | "low" | "out";

function availableUnits(item: VendorInventoryRow): number {
  return Math.max(0, item.onHand - item.reserved);
}

function isLowStockItem(item: VendorInventoryRow): boolean {
  const available = availableUnits(item);
  return available > 0 && available <= item.lowStockThreshold;
}

function isOutOfStockItem(item: VendorInventoryRow): boolean {
  return availableUnits(item) <= 0;
}

export function VendorStaffPanel({
  locale,
  assignments,
  items: initialItems,
}: {
  locale: "en" | "bn";
  assignments: VendorStaffAssignment[];
  items: VendorInventoryRow[];
}) {
  const t = useTranslations("panels");
  const [items, setItems] = useState(initialItems);
  const [drafts, setDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialItems.map((item) => [item.variantId, String(item.onHand)]))
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  const activeAssignments = assignments.filter(
    (assignment) => assignment.status === "active"
  );

  const totalSkus = items.length;
  const lowStockCount = items.filter(isLowStockItem).length;
  const outOfStockCount = items.filter(isOutOfStockItem).length;
  const healthyCount = Math.max(0, totalSkus - lowStockCount - outOfStockCount);
  const reservedUnits = items.reduce((sum, item) => sum + item.reserved, 0);

  const pct = (count: number) =>
    totalSkus > 0 ? Math.round((count / totalSkus) * 100) : 0;

  const filteredItems = items.filter((item) => {
    if (stockFilter === "low") return isLowStockItem(item);
    if (stockFilter === "out") return isOutOfStockItem(item);
    return true;
  });

  const filterOptions: Array<{
    value: StockFilter;
    label: string;
    count: number;
  }> = [
    { value: "all", label: t("vendorFilterAll"), count: totalSkus },
    { value: "low", label: t("vendorFilterLowStock"), count: lowStockCount },
    { value: "out", label: t("vendorFilterOutOfStock"), count: outOfStockCount },
  ];

  const kpis = [
    {
      key: "total-sku",
      label: t("vendorKpiTotalSku"),
      hint: t("vendorKpiTotalSkuHint"),
      value: totalSkus,
      icon: Layers,
      tone: "text-primary",
      badgeClass: "border-primary/30 bg-primary/10 text-primary",
    },
    {
      key: "low-stock",
      label: t("vendorKpiLowStock"),
      hint: t("vendorKpiLowStockHint"),
      value: lowStockCount,
      icon: AlertCircle,
      tone: "text-warning",
      badgeClass: "border-warning/30 bg-warning/10 text-warning",
    },
    {
      key: "out-of-stock",
      label: t("vendorKpiOutOfStock"),
      hint: t("vendorKpiOutOfStockHint"),
      value: outOfStockCount,
      icon: PackageSearch,
      tone: "text-danger",
      badgeClass: "border-danger/30 bg-danger/10 text-danger",
    },
    {
      key: "reserved",
      label: t("vendorKpiReserved"),
      hint: t("vendorKpiReservedHint"),
      value: reservedUnits,
      icon: ShieldCheck,
      tone: "text-accent",
      badgeClass: "border-accent/30 bg-accent/10 text-accent",
    },
  ];

  async function handleSave(item: VendorInventoryRow) {
    if (savingId) return;
    const raw = drafts[item.variantId] ?? "";
    const onHand = Number(raw);
    if (!Number.isInteger(onHand) || onHand < 0 || onHand > 1_000_000) {
      setErrorMsg(t("vendorError"));
      return;
    }

    setSavingId(item.variantId);
    setSavedId(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/rbac/staff-stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: item.variantId, onHand }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        title?: string;
        inventory?: { variantId: string; onHand: number };
      };
      if (!res.ok) {
        if (res.status === 409 || res.status === 400) {
          setErrorMsg(data.title ?? `Cannot set stock below reserved amount. Reserved: ${item.reserved}`);
        } else {
          setErrorMsg(data.title ?? t("vendorError"));
        }
        return;
      }
      if (!data.inventory) {
        setErrorMsg(t("vendorError"));
        return;
      }
      const updatedOnHand = data.inventory.onHand;
      setItems((prev) =>
        prev.map((row) =>
          row.variantId === item.variantId
            ? { ...row, onHand: updatedOnHand }
            : row
        )
      );
      setSavedId(item.variantId);
    } catch {
      setErrorMsg(t("vendorError"));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="haat-stagger mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PortalOptionsNav role="vendor_staff" locale={locale} activeKey="assigned-stock" />
      <section className="haat-card-elevated rounded-2xl p-6 sm:p-8">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t("badge")}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          {t("vendorTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          {t("vendorSubtitle")}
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

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-5 sm:p-6"
        aria-labelledby="vendor-kpis-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="vendor-kpis-title"
            className="font-display text-xl font-medium text-ink"
          >
            {t("vendorHealthTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted">
            {activeAssignments.length} · {t("vendorAssignedTo")}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <article
                key={kpi.key}
                className="haat-card-elevated rounded-xl p-4"
              >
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
                    <Icon className={`h-4 w-4 ${kpi.tone}`} aria-hidden="true" />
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
        id="low-stock"
        className="haat-section-band mt-6 scroll-mt-24 rounded-2xl border border-border-strong p-6"
        aria-labelledby="vendor-inventory-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="vendor-inventory-title" className="font-display text-2xl font-medium text-ink">
            {t("vendorInventoryTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {items.length}
          </span>
        </div>

        <div
          role="group"
          aria-label={t("vendorFilterLabel")}
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          {filterOptions.map((option) => {
            const active = stockFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStockFilter(option.value)}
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

        {items.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-border-strong bg-surface p-8 text-center text-sm text-ink-muted">
            <PackageSearch className="mb-2 h-6 w-6 text-ink-muted" aria-hidden="true" />
            {t("vendorInventoryEmpty")}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-border-strong bg-surface p-8 text-center text-sm text-ink-muted">
            <PackageSearch className="mb-2 h-6 w-6 text-ink-muted" aria-hidden="true" />
            {t("vendorFilterEmpty")}
          </div>
        ) : (
          <div className="haat-stagger mt-5 space-y-3">
            {filteredItems.map((item) => {
              const available = availableUnits(item);
              const low = isLowStockItem(item);
              const out = isOutOfStockItem(item);
              const statusClass = out
                ? "border-ink-muted/40 bg-surface-warm text-ink-muted"
                : low
                  ? "border-warning/30 bg-warning/10 text-warning"
                  : "border-success/30 bg-success/10 text-success";

              return (
                <article
                  key={item.variantId}
                  className="haat-card-elevated flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11px] uppercase tracking-wider text-ink-muted">
                        {item.sellerName}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${statusClass}`}
                      >
                        {out ? (
                          <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        ) : low ? (
                          <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        {out
                          ? t("inventoryOutOfStock")
                          : low
                            ? t("inventoryLowStock")
                            : t("inventoryInStock")}
                      </span>
                    </div>
                    <h3 className="mt-0.5 font-display text-lg font-medium leading-snug text-ink">
                      {locale === "bn" ? item.productTitleBn : item.productTitleEn}
                    </h3>
                    <p className="mt-1 text-xs text-ink-muted">
                      {t("vendorVariant")}:{" "}
                      {locale === "bn" ? item.variantLabelBn : item.variantLabelEn} ·{" "}
                      <span className="font-mono">{item.sku}</span> ·{" "}
                      {formatPaisaToBdt(item.pricePaisa, locale)}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {t("inventoryOnHand")}:{" "}
                      <span className="font-semibold text-ink">{item.onHand}</span> ·{" "}
                      {t("inventoryReserved")}:{" "}
                      <span className="font-semibold text-accent">{item.reserved}</span> ·{" "}
                      {t("inventoryAvailable")}:{" "}
                      <span
                        className={`font-semibold ${available === 0 ? "text-danger" : "text-success"}`}
                      >
                        {available}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-end gap-2">
                    <div>
                      <label
                        htmlFor={`stock-${item.variantId}`}
                        className="block text-[11px] font-medium text-ink-muted"
                      >
                        {t("vendorOnHand")}
                      </label>
                      <input
                        id={`stock-${item.variantId}`}
                        type="number"
                        min={item.reserved}
                        step={1}
                        value={drafts[item.variantId] ?? String(item.onHand)}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [item.variantId]: e.target.value,
                          }))
                        }
                        className="haat-field mt-1 min-h-[44px] w-28 rounded-md border border-border-strong bg-surface px-3 text-sm text-ink"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingId === item.variantId}
                      onClick={() => void handleSave(item)}
                      className="haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                    >
                      {savedId === item.variantId ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden="true" />
                      )}
                      {savingId === item.variantId
                        ? t("vendorSaving")
                        : t("vendorSave")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-4 sm:p-5"
        aria-label={t("vendorHealthTitle")}
      >
        <div className="mt-4 rounded-xl border border-border-strong bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              {t("vendorHealthHealthy")} ({healthyCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
              {t("vendorFilterLowStock")} ({lowStockCount})
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
              {t("vendorFilterOutOfStock")} ({outOfStockCount})
            </span>
          </div>
          <div
            className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-warm"
            role="img"
            aria-label={t("vendorHealthTitle")}
          >
            {healthyCount > 0 && (
              <div
                className="haat-progress h-full bg-success"
                style={{ width: `${pct(healthyCount)}%` }}
              />
            )}
            {lowStockCount > 0 && (
              <div
                className="haat-progress h-full bg-warning"
                style={{ width: `${pct(lowStockCount)}%` }}
              />
            )}
            {outOfStockCount > 0 && (
              <div
                className="haat-progress h-full bg-danger"
                style={{ width: `${pct(outOfStockCount)}%` }}
              />
            )}
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2" aria-label={t("vendorAssignedTo")}>
        {activeAssignments.length === 0 ? (
          <div className="haat-card-elevated rounded-2xl p-6 text-sm text-ink-muted md:col-span-2">
            {t("vendorNoAssignment")}
          </div>
        ) : (
          activeAssignments.map((assignment) => (
            <div
              key={assignment.id}
              className="haat-card-elevated rounded-2xl p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {t("vendorAssignedTo")}
              </p>
              <h2 className="mt-1 font-display text-xl font-medium text-ink">
                {locale === "bn" ? assignment.sellerNameBn : assignment.sellerName}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 font-medium text-success">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("adminStaffStatusActive")}
                </span>
                {assignment.title && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface-warm px-3 py-1 text-ink-muted">
                    <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {assignment.title}
                  </span>
                )}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                {t("vendorScopeNote")}
              </p>
              <Link
                href="/shop"
                className="haat-press mt-4 inline-flex min-h-[44px] items-center rounded-md border border-border-strong bg-bg px-4 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm"
              >
                {t("backToShop")}
              </Link>
            </div>
          ))
        )}
      </section>

      {savedId && (
        <p
          role="status"
          className="haat-toast mt-5 inline-flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("vendorSaved")}
        </p>
      )}
    </main>
  );
}
