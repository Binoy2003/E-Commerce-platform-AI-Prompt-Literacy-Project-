"use client";

import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Coins,
  Layers,
  MapPin,
  Megaphone,
  Package,
  PackagePlus,
  Receipt,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  TrendingUp,
  Truck,
  Wallet,
  AlertCircle,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Link } from "@/i18n/routing";
import { PortalOptionsNav } from "@/components/panels/PortalOptionsNav";
import { formatPaisaToBdt } from "@/lib/format";
import {
  ComparisonBarChart,
  ConversionFunnelChart,
} from "@/components/charts/AdMetricsCharts";
import { BD_COURIERS, type BdCourier } from "@/lib/seller-order-schema";
import type {
  SellerDashboardData,
  SellerEarningsSummary,
  SellerInventoryDashboardData,
  SellerShipmentRow,
  StockMovementRow,
} from "@/modules/rbac/queries";

interface TempValues {
  onHand: number;
  threshold: number;
}

interface SellerAdSnapshot {
  campaignCount: number;
  impressions: number;
  clicks: number;
  conversions: number;
  spendPaisa: number;
}

const EMPTY_AD_SNAPSHOT: SellerAdSnapshot = {
  campaignCount: 0,
  impressions: 0,
  clicks: 0,
  conversions: 0,
  spendPaisa: 0,
};

function readNonNegative(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : 0;
}

function formatSnapshotCount(value: number, locale: "en" | "bn"): string {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US").format(
    Math.max(0, Math.round(value))
  );
}

interface SellerInventoryTableProps {
  locale: "en" | "bn";
  variants: Array<{
    variantId: string;
    productId: string;
    productSlug: string;
    productTitleEn: string;
    productTitleBn: string;
    variantLabelEn: string;
    variantLabelBn: string;
    sku: string;
    onHand: number;
    reserved: number;
    available: number;
    lowStockThreshold: number;
    isLowStock: boolean;
  }>;
  lowStockFilter: boolean;
  onUpdateInventory: (variantId: string, onHand: number, lowStockThreshold?: number) => Promise<boolean>;
}

function SellerInventoryTable({ locale, variants, lowStockFilter, onUpdateInventory }: SellerInventoryTableProps) {
  const t = useTranslations("panels");
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  const [tempValues, setTempValues] = useState<Record<string, TempValues | undefined>>({});

  const filteredVariants = lowStockFilter
    ? variants.filter((v) => v.isLowStock)
    : variants;

  const handleEdit = (variantId: string) => {
    const v = variants.find((x) => x.variantId === variantId);
    if (v) {
      setEditing((prev) => ({ ...prev, [variantId]: true }));
      setTempValues((prev) => ({
        ...prev,
        [variantId]: { onHand: v.onHand, threshold: v.lowStockThreshold },
      }));
    }
  };

  const handleSave = async (variantId: string) => {
    const values = tempValues[variantId];
    if (!values) return;

    setLoading((prev) => ({ ...prev, [variantId]: true }));
    try {
      const ok = await onUpdateInventory(variantId, values.onHand, values.threshold);
      if (ok === true) {
        setEditing((prev) => ({ ...prev, [variantId]: false }));
      }
    } catch {
      // Error handling via toast or notification
    } finally {
      setLoading((prev) => ({ ...prev, [variantId]: false }));
    }
  };

  const handleCancel = (variantId: string) => {
    const v = variants.find((x) => x.variantId === variantId);
    if (v) {
      setTempValues((prev) => ({
        ...prev,
        [variantId]: { onHand: v.onHand, threshold: v.lowStockThreshold },
      }));
      setEditing((prev) => ({ ...prev, [variantId]: false }));
    }
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-border-strong bg-surface">
      <table className="min-w-full divide-y divide-border">
        <thead className="bg-surface-warm">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryProduct")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryVariant")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventorySku")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryOnHand")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryReserved")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryAvailable")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryThreshold")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryStatus")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryQuickEdit")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-surface">
          {filteredVariants.map((v) => {
            const isEditing = editing[v.variantId];
            const temp = tempValues[v.variantId];
            const statusClass = v.available === 0
              ? "bg-surface-warm text-ink-muted"
              : v.isLowStock
                ? "bg-warning/10 text-warning"
                : "bg-success/10 text-success";

            return (
              <tr key={v.variantId} className="hover:bg-surface-warm/50">
                <td className="px-4 py-3 text-sm font-medium text-ink">
                  {locale === "bn" ? v.productTitleBn : v.productTitleEn}
                </td>
                <td className="px-4 py-3 text-sm text-ink">
                  {locale === "bn" ? v.variantLabelBn : v.variantLabelEn}
                </td>
                <td className="px-4 py-3 text-sm font-mono text-ink-muted">
                  {v.sku}
                </td>
                <td className="px-4 py-3 text-sm">
                  {isEditing ? (
                    <input
                      type="number"
                      min={v.reserved}
                      value={temp?.onHand ?? v.onHand}
                      onChange={(e) =>
                        setTempValues((prev) => {
                          const current = prev?.[v.variantId];
                          return {
                            ...prev,
                            [v.variantId]: {
                              onHand: parseInt(e.target.value) || v.reserved,
                              threshold: current?.threshold ?? v.lowStockThreshold,
                            },
                          };
                        })
                      }
                      className="w-24 rounded-md border border-border bg-surface px-2 py-1 text-sm text-ink focus:border-primary focus:outline-none"
                      aria-label={t("inventoryOnHand")}
                    />
                  ) : (
                    <span className="tabular-nums">{v.onHand}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-sm tabular-nums text-ink-muted">
                  {v.reserved}
                </td>
                <td className="px-4 py-3 text-sm tabular-nums">
                  <span className={`font-semibold ${v.available === 0 ? "text-ink-muted" : "text-ink"}`}>
                    {v.available}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">
                  {isEditing ? (
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      value={temp?.threshold ?? v.lowStockThreshold}
                      onChange={(e) =>
                        setTempValues((prev) => {
                          const current = prev?.[v.variantId];
                          return {
                            ...prev,
                            [v.variantId]: {
                              onHand: current?.onHand ?? v.onHand,
                              threshold: Math.max(0, parseInt(e.target.value) || 0),
                            },
                          };
                        })
                      }
                      className="w-24 rounded-md border border-border bg-surface px-2 py-1 text-sm text-ink focus:border-primary focus:outline-none"
                      aria-label={t("inventoryThreshold")}
                    />
                  ) : (
                    <span className="tabular-nums">{v.lowStockThreshold}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-sm">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${statusClass}`} aria-live="polite">
                    {v.available === 0 ? (
                      <>
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        {t("inventoryOutOfStock")}
                      </>
                    ) : v.isLowStock ? (
                      <>
                        <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        {t("inventoryLowStock")}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {t("inventoryInStock")}
                      </>
                    )}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSave(v.variantId)}
                        disabled={loading[v.variantId]}
                        className="haat-press inline-flex min-h-[44px] items-center rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                        aria-label={`Save inventory for ${locale === "bn" ? v.productTitleBn + " " + v.variantLabelBn : v.productTitleEn + " " + v.variantLabelEn}`}
                      >
                        {loading[v.variantId] ? t("inventorySaving") : t("inventorySave")}
                      </button>
                      <button
                        onClick={() => handleCancel(v.variantId)}
                        className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-border bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-primary"
                        aria-label={t("inventoryCancel")}
                      >
                        {t("inventoryCancel")}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleEdit(v.variantId)}
                      className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-border bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-primary"
                      aria-label={t("inventoryEdit")}
                    >
                      {t("inventoryEdit")}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

interface StockMovementsTableProps {
  locale: "en" | "bn";
  movements: StockMovementRow[];
}

function StockMovementsTable({ locale, movements }: StockMovementsTableProps) {
  const t = useTranslations("panels");

  return (
    <div className="overflow-x-auto rounded-xl border border-border-strong bg-surface">
      <table className="min-w-full divide-y divide-border">
        <thead className="bg-surface-warm">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryMovementDate")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryVariant")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryMovementFrom")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryMovementTo")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryMovementDelta")}
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("inventoryMovementReason")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-surface">
          {movements.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-muted">
                {t("inventoryNoMovements")}
              </td>
            </tr>
          ) : (
            movements.map((m) => (
              <tr key={m.id} className="hover:bg-surface-warm/50">
                <td className="px-4 py-3 text-sm text-ink-muted">
                  {new Date(m.createdAt).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 text-sm font-mono text-ink-muted">
                  {m.variantId.slice(0, 8)}...
                </td>
                <td className="px-4 py-3 text-sm tabular-nums text-ink-muted">
                  {m.previousOnHand}
                </td>
                <td className="px-4 py-3 text-sm tabular-nums text-ink">
                  {m.newOnHand}
                </td>
                <td className="px-4 py-3 text-sm tabular-nums">
                  <span className={`inline-flex items-center gap-1 ${m.delta >= 0 ? "text-success" : "text-warning"}`}>
                    {m.delta >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {m.delta >= 0 ? "+" : ""}{m.delta}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-ink-muted">
                  {m.reason}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

interface ShipmentDraft {
  courier: BdCourier;
  trackingNumber: string;
}

const COURIER_LABEL_KEYS: Record<BdCourier, string> = {
  pathao: "sellerOrdersCourierPathao",
  steadfast: "sellerOrdersCourierSteadfast",
  redx: "sellerOrdersCourierRedx",
  sundarban: "sellerOrdersCourierSundarban",
  ecourier: "sellerOrdersCourierEcourier",
  haat_express: "sellerOrdersCourierHaatExpress",
};

function isBdCourier(value: string): value is BdCourier {
  return (BD_COURIERS as readonly string[]).includes(value);
}

function buildShipmentDraft(shipment: SellerShipmentRow): ShipmentDraft {
  const normalized = (shipment.courier ?? "").trim().toLowerCase();
  return {
    courier: isBdCourier(normalized) ? normalized : "pathao",
    trackingNumber: shipment.trackingNo ?? "",
  };
}

function sellerOrderStatusClass(status: string): string {
  if (status === "delivered") return "bg-success/10 text-success";
  if (status === "shipped") return "bg-primary/10 text-primary";
  if (status === "packed") return "bg-warning/10 text-warning";
  if (status === "cancelled") return "bg-danger/10 text-danger";
  return "bg-surface-warm text-ink-muted";
}

function SellerOrderQueue({
  locale,
  shipments: initialShipments,
}: {
  locale: "en" | "bn";
  shipments: SellerShipmentRow[];
}) {
  const t = useTranslations("panels");
  const router = useRouter();
  const [shipments, setShipments] = useState<SellerShipmentRow[]>(initialShipments);
  const [drafts, setDrafts] = useState<Record<string, ShipmentDraft>>(() =>
    Object.fromEntries(
      initialShipments.map((shipment) => [shipment.id, buildShipmentDraft(shipment)])
    )
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setShipments(initialShipments);
    setDrafts((prev) => {
      const next = { ...prev };
      for (const shipment of initialShipments) {
        if (!next[shipment.id]) {
          next[shipment.id] = buildShipmentDraft(shipment);
        }
      }
      return next;
    });
  }, [initialShipments]);

  const statusLabel = (status: string): string => {
    if (status === "pending") return t("sellerOrdersStatusPending");
    if (status === "packed") return t("sellerOrdersStatusPacked");
    if (status === "shipped") return t("sellerOrdersStatusShipped");
    if (status === "delivered") return t("sellerOrdersStatusDelivered");
    if (status === "cancelled") return t("sellerOrdersStatusCancelled");
    if (status === "processing") return t("sellerOrdersStatusProcessing");
    return status;
  };

  const draftFor = (shipment: SellerShipmentRow): ShipmentDraft =>
    drafts[shipment.id] ?? buildShipmentDraft(shipment);

  const advanceShipment = async (
    shipment: SellerShipmentRow,
    nextStatus: "packed" | "shipped" | "delivered" | "cancelled"
  ) => {
    if (busyId) return;
    const draft = draftFor(shipment);
    const tracking = draft.trackingNumber.trim();

    if (nextStatus === "shipped" && (!draft.courier || tracking.length < 3)) {
      setSuccessMessage(null);
      setErrorMessage(t("sellerOrdersMissingTracking"));
      return;
    }

    setBusyId(shipment.id);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/seller/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          shipmentId: shipment.id,
          status: nextStatus,
          courier: draft.courier,
          ...(tracking.length >= 3 ? { trackingNumber: tracking } : {}),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        title?: string;
        shipment?: {
          status?: string;
          courier?: string | null;
          trackingNo?: string | null;
        };
      };

      if (!res.ok || !data.shipment) {
        setErrorMessage(data.title ?? t("sellerOrdersError"));
        return;
      }

      const updatedStatus = data.shipment.status ?? nextStatus;
      const updatedCourier = data.shipment.courier ?? draft.courier;
      const updatedTrackingNo = data.shipment.trackingNo ?? shipment.trackingNo;

      setShipments((prev) =>
        prev.map((item) =>
          item.id === shipment.id
            ? {
                ...item,
                status: updatedStatus,
                courier: updatedCourier,
                trackingNo: updatedTrackingNo,
              }
            : item
        )
      );
      setDrafts((prev) => ({
        ...prev,
        [shipment.id]: {
          courier:
            updatedCourier && isBdCourier(updatedCourier.toLowerCase())
              ? (updatedCourier.toLowerCase() as BdCourier)
              : draft.courier,
          trackingNumber: updatedTrackingNo ?? draft.trackingNumber,
        },
      }));
      setSuccessMessage(t("sellerOrdersSaved"));
      router.refresh();
    } catch {
      setErrorMessage(t("sellerOrdersError"));
    } finally {
      setBusyId(null);
    }
  };

  const renderActions = (shipment: SellerShipmentRow) => {
    const disabled = busyId !== null;
    if (shipment.status === "pending") {
      return (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void advanceShipment(shipment, "packed")}
            disabled={disabled}
            className="haat-press inline-flex min-h-[44px] items-center rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
          >
            {busyId === shipment.id ? t("sellerOrdersUpdating") : t("sellerOrdersPack")}
          </button>
          <button
            type="button"
            onClick={() => void advanceShipment(shipment, "cancelled")}
            disabled={disabled}
            className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-danger/40 bg-danger/10 px-3 py-1 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-50"
          >
            {t("sellerOrdersCancel")}
          </button>
        </div>
      );
    }
    if (shipment.status === "packed") {
      return (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void advanceShipment(shipment, "shipped")}
            disabled={disabled}
            className="haat-press inline-flex min-h-[44px] items-center rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
          >
            {busyId === shipment.id ? t("sellerOrdersUpdating") : t("sellerOrdersShip")}
          </button>
          <button
            type="button"
            onClick={() => void advanceShipment(shipment, "cancelled")}
            disabled={disabled}
            className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-danger/40 bg-danger/10 px-3 py-1 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-50"
          >
            {t("sellerOrdersCancel")}
          </button>
        </div>
      );
    }
    if (shipment.status === "shipped") {
      return (
        <button
          type="button"
          onClick={() => void advanceShipment(shipment, "delivered")}
          disabled={disabled}
          className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-success/40 bg-success/10 px-3 py-1 text-xs font-medium text-success hover:bg-success/20 disabled:opacity-50"
        >
          {busyId === shipment.id
            ? t("sellerOrdersUpdating")
            : t("sellerOrdersMarkDelivered")}
        </button>
      );
    }
    return <span className="text-xs text-ink-muted">—</span>;
  };

  return (
    <div>
      {successMessage && (
        <div
          className="mb-4 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
          role="status"
          aria-live="polite"
        >
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div
          className="mb-4 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
          role="alert"
          aria-live="assertive"
        >
          {errorMessage}
        </div>
      )}

      {shipments.length === 0 ? (
        <div className="rounded-xl border border-border-strong bg-surface-warm/60 p-8 text-center">
          <p className="text-sm text-ink-muted">{t("sellerOrdersEmpty")}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-strong bg-surface">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-surface-warm">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerOrdersShipment")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerOrdersStatus")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerOrdersCourier")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerOrdersTracking")}
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerOrdersAction")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {shipments.map((shipment) => {
                const draft = draftFor(shipment);
                const terminal =
                  shipment.status === "delivered" || shipment.status === "cancelled";
                const rowBusy = busyId === shipment.id;
                return (
                  <tr key={shipment.id} className="hover:bg-surface-warm/50">
                    <td className="px-4 py-3 text-sm">
                      <span className="font-mono text-ink" title={shipment.orderId}>
                        {shipment.orderId.slice(0, 8)}
                      </span>
                      {shipment.eta && (
                        <span className="mt-1 block text-xs text-ink-muted">
                          {new Date(shipment.eta).toLocaleDateString(
                            locale === "bn" ? "bn-BD" : "en-US",
                            { year: "numeric", month: "short", day: "numeric" }
                          )}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${sellerOrderStatusClass(shipment.status)}`}
                      >
                        {statusLabel(shipment.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <select
                        value={draft.courier}
                        disabled={terminal || rowBusy}
                        onChange={(event) => {
                          const nextCourier = event.target.value;
                          if (!isBdCourier(nextCourier)) return;
                          setDrafts((prev) => ({
                            ...prev,
                            [shipment.id]: {
                              ...draftFor(shipment),
                              ...prev[shipment.id],
                              courier: nextCourier,
                            },
                          }));
                        }}
                        className="min-h-[44px] rounded-md border border-border bg-surface px-2 py-1 text-sm text-ink focus:border-primary focus:outline-none disabled:opacity-50"
                        aria-label={t("sellerOrdersCourier")}
                      >
                        {BD_COURIERS.map((courier) => (
                          <option key={courier} value={courier}>
                            {t(COURIER_LABEL_KEYS[courier])}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <input
                        type="text"
                        value={draft.trackingNumber}
                        disabled={terminal || rowBusy}
                        maxLength={64}
                        placeholder={t("sellerOrdersTrackingPlaceholder")}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDrafts((prev) => ({
                            ...prev,
                            [shipment.id]: {
                              ...draftFor(shipment),
                              ...prev[shipment.id],
                              trackingNumber: value,
                            },
                          }));
                        }}
                        className="min-h-[44px] w-44 rounded-md border border-border bg-surface px-2 py-1 text-sm text-ink focus:border-primary focus:outline-none disabled:opacity-50"
                        aria-label={t("sellerOrdersTracking")}
                      />
                    </td>
                    <td className="px-4 py-3 text-sm">{renderActions(shipment)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SellerPanel({
  locale,
  dashboardData,
  inventoryData,
  earningsData,
}: {
  locale: "en" | "bn";
  dashboardData: SellerDashboardData;
  inventoryData: SellerInventoryDashboardData;
  earningsData: SellerEarningsSummary;
}) {
  const t = useTranslations("panels");
  const router = useRouter();
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [recentMovements, setRecentMovements] = useState(inventoryData.recentMovements);
  const [adSnapshot, setAdSnapshot] = useState<SellerAdSnapshot>(EMPTY_AD_SNAPSHOT);

  // Sync variants and movements when props change
  useEffect(() => {
    setRecentMovements(inventoryData.recentMovements);
  }, [inventoryData.recentMovements]);

  useEffect(() => {
    let cancelled = false;

    async function loadAdSnapshot() {
      try {
        const res = await fetch("/api/ads/campaigns", {
          method: "GET",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data: unknown = await res.json().catch(() => null);
        const rawList =
          typeof data === "object" &&
          data !== null &&
          Array.isArray((data as { campaigns?: unknown }).campaigns)
            ? (data as { campaigns: unknown[] }).campaigns
            : [];

        let impressions = 0;
        let clicks = 0;
        let conversions = 0;
        let spendPaisa = 0;
        for (const raw of rawList) {
          if (typeof raw !== "object" || raw === null) continue;
          const record = raw as Record<string, unknown>;
          impressions += readNonNegative(record.impressions);
          clicks += readNonNegative(record.clicks);
          conversions += readNonNegative(record.conversions);
          spendPaisa += readNonNegative(
            record.spentPaisa ?? record.spendPaisa
          );
        }

        if (!cancelled) {
          setAdSnapshot({
            campaignCount: rawList.length,
            impressions,
            clicks,
            conversions,
            spendPaisa,
          });
        }
      } catch {
        // Keep the zero snapshot when the ad API is unavailable.
      }
    }

    void loadAdSnapshot();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateInventory = async (variantId: string, onHand: number, lowStockThreshold?: number): Promise<boolean> => {
    try {
      const res = await fetch("/api/seller/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ variantId, onHand, lowStockThreshold }),
      });

      if (!res.ok) {
        // Parse JSON error title
        let errorTitle: string;
        try {
          const errorData = await res.json();
          errorTitle = errorData.title || "Could not update inventory";
        } catch {
          errorTitle = "Could not update inventory";
        }

        setErrorBanner(errorTitle);
        setTimeout(() => setErrorBanner(null), 5000);
        return false; // Keep editing open, don't close it
      }

      const data = await res.json();
      // Note: variants are synced via useEffect when props change
      // Router refresh will trigger a re-fetch of inventoryData
      void data; // silence unused warning

      setUpdateMessage(t("inventorySaved"));
      setTimeout(() => setUpdateMessage(null), 3000);
      router.refresh();
      return true;
    } catch (err) {
      console.error("[SellerPanel] Update inventory error:", err);
      setErrorBanner(t("inventoryError"));
      setTimeout(() => setErrorBanner(null), 5000);
      return false;
    }
  };

  const lowStockCount = inventoryData.variants.filter(
    (variant) => variant.available > 0 && variant.isLowStock
  ).length;
  const outOfStockCount = inventoryData.variants.filter(
    (variant) => variant.available === 0
  ).length;
  const shipmentStatusCounts = {
    pending: dashboardData.shipments.filter((s) => s.status === "pending").length,
    packed: dashboardData.shipments.filter((s) => s.status === "packed").length,
    shipped: dashboardData.shipments.filter((s) => s.status === "shipped").length,
    delivered: dashboardData.shipments.filter((s) => s.status === "delivered").length,
    cancelled: dashboardData.shipments.filter((s) => s.status === "cancelled").length,
  };
  const pendingShipments =
    shipmentStatusCounts.pending + shipmentStatusCounts.packed;
  const fulfillableShipments = Math.max(
    0,
    dashboardData.shipments.length - shipmentStatusCounts.cancelled
  );
  const fulfillmentPct =
    fulfillableShipments > 0
      ? Math.round(
          (shipmentStatusCounts.delivered / fulfillableShipments) * 100
        )
      : 0;

  const sellerKpis = [
    {
      key: "low-stock",
      label: t("sellerKpiLowStock"),
      hint: t("sellerKpiLowStockHint"),
      value: lowStockCount,
      icon: AlertCircle,
      badgeClass: "border-warning/30 bg-warning/10 text-warning",
    },
    {
      key: "out-of-stock",
      label: t("sellerKpiOutOfStock"),
      hint: t("sellerKpiOutOfStockHint"),
      value: outOfStockCount,
      icon: Package,
      badgeClass: "border-danger/30 bg-danger/10 text-danger",
    },
    {
      key: "pending-shipments",
      label: t("sellerKpiPendingShipments"),
      hint: t("sellerKpiPendingShipmentsHint"),
      value: pendingShipments,
      icon: Truck,
      badgeClass: "border-primary/30 bg-primary/10 text-primary",
    },
    {
      key: "active-products",
      label: t("sellerKpiActiveProducts"),
      hint: t("sellerKpiActiveProductsHint"),
      value: dashboardData.activeCount,
      icon: Layers,
      badgeClass: "border-success/30 bg-success/10 text-success",
    },
  ];

  const sellerSnapshotFunnelSteps = [
    {
      key: "impressions",
      label: t("sellerAdSnapshotImpressions"),
      value: adSnapshot.impressions,
    },
    {
      key: "clicks",
      label: t("sellerAdSnapshotClicks"),
      value: adSnapshot.clicks,
    },
    {
      key: "conversions",
      label: t("sellerAdSnapshotConversions"),
      value: adSnapshot.conversions,
    },
  ];

  const sellerStorefrontSnapshotItems = [
    {
      label: t("sellerAdSnapshotActiveProducts"),
      values: [dashboardData.activeCount],
    },
    {
      label: t("sellerAdSnapshotTotalStock"),
      values: [dashboardData.totalStock],
    },
    {
      label: t("sellerAdSnapshotPendingShipments"),
      values: [pendingShipments],
    },
    {
      label: t("sellerAdSnapshotDeliveredShipments"),
      values: [shipmentStatusCounts.delivered],
    },
  ];

  const sellerShopHref = dashboardData.seller
    ? `/shop?maker=${dashboardData.seller.slug}`
    : "/shop";

  return (
    <main className="haat-stagger mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PortalOptionsNav role="seller" locale={locale} activeKey="overview" />
      <section className="haat-card-elevated rounded-2xl p-5 sm:p-6">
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

        <nav
          aria-label={t("sellerQuickActionsTitle")}
          className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Link
            href="/seller/products/new"
            className="haat-press inline-flex min-h-[44px] items-center justify-between gap-3 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-fg hover:bg-primary-hover"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <PackagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("sellerPrimaryAddProduct")}</span>
            </span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="/ads"
            className="haat-press inline-flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary hover:border-primary"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("sellerPrimaryRunAds")}</span>
            </span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
          <a
            href="#seller-orders"
            className="haat-press inline-flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-border-strong bg-surface px-4 py-3 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{t("sellerPrimaryOrdersQueue")}</span>
            </span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
          <Link
            href={sellerShopHref}
            className="haat-press inline-flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-border-strong bg-surface px-4 py-3 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Store className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{t("sellerPrimaryViewShop")}</span>
            </span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </nav>
      </section>

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-5 sm:p-6"
        aria-labelledby="seller-kpis-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="seller-kpis-title"
            className="font-display text-xl font-medium text-ink"
          >
            {t("sellerOverviewTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted">
            {t("sellerStatusSummaryTitle")}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sellerKpis.map((kpi) => {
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

        <div className="mt-4 rounded-xl border border-border-strong bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {t("sellerFulfillmentTitle")}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {t("sellerFulfillmentSubtitle")}
              </p>
            </div>
            <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-success">
              {fulfillmentPct}%
            </span>
          </div>
          <div
            className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-warm"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={fulfillmentPct}
            aria-label={t("sellerFulfillmentTitle")}
          >
            {fulfillmentPct > 0 && (
              <div
                className="haat-progress h-full rounded-full bg-success"
                style={{ width: `${fulfillmentPct}%` }}
              />
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span className="font-medium">
              {fulfillableShipments > 0
                ? t("sellerFulfillmentProgress", {
                    delivered: shipmentStatusCounts.delivered,
                    total: fulfillableShipments,
                  })
                : t("sellerFulfillmentEmpty")}
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
                {t("sellerOrdersStatusPending")} ({shipmentStatusCounts.pending})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                {t("sellerOrdersStatusPacked")} ({shipmentStatusCounts.packed})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                {t("sellerOrdersStatusShipped")} ({shipmentStatusCounts.shipped})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
                {t("sellerOrdersStatusDelivered")} ({shipmentStatusCounts.delivered})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
                {t("sellerOrdersStatusCancelled")} ({shipmentStatusCounts.cancelled})
              </span>
            </div>
          </div>
        </div>
      </section>

      <div id="shipments" className="scroll-mt-24" />
      <section id="seller-orders" className="mt-6 scroll-mt-24" aria-labelledby="seller-orders-title">
        <div className="haat-section-band rounded-2xl border border-border-strong p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2
                id="seller-orders-title"
                className="inline-flex items-center gap-2 font-display text-xl font-medium text-ink"
              >
                <Truck className="h-5 w-5 text-primary" aria-hidden="true" />
                {t("sellerOrdersTitle")}
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-ink-muted">
                {t("sellerOrdersSubtitle")}
              </p>
            </div>
            <span className="rounded-full border border-border bg-surface-warm px-2.5 py-1 text-[11px] text-ink-muted">
              {dashboardData.shipments.length}
            </span>
          </div>
          <div className="mt-4">
            <SellerOrderQueue
              locale={locale}
              shipments={dashboardData.shipments}
            />
          </div>
        </div>
      </section>


      {dashboardData.seller && (
        <section className="haat-section-band mt-6 rounded-2xl border border-border-strong p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-medium text-ink">
            {t("sellerCatalogTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {dashboardData.products.length}
          </span>
        </div>

        {dashboardData.products.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("sellerCatalogEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dashboardData.products.map((product) => (
              <article
                key={product.id}
                className="haat-card-elevated flex flex-col justify-between rounded-xl p-4"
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
                <div className="mt-4 border-t border-border pt-3 text-xs">
                  <div className="flex items-end justify-between gap-3">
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
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a
                      href={`/${locale}/ads?productId=${encodeURIComponent(product.id)}`}
                      className="haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg hover:bg-primary-hover"
                    >
                      <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("sellerPromoteProduct")}
                    </a>
                    {product.status === "active" && dashboardData.seller?.slug && (
                      <Link
                        href={`/shop?maker=${dashboardData.seller.slug}`}
                        className="haat-press inline-flex min-h-[44px] items-center rounded-md border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-primary"
                      >
                        {t("sellerViewShop")}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      )}

      {(dashboardData.seller || inventoryData.variants.length > 0) && (
        <section
          id="inventory"
          className="haat-section-band mt-6 scroll-mt-24 rounded-2xl border border-border-strong p-6"
        >
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-medium text-ink">
                {t("inventoryTitle")}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {t("inventorySubtitle")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={lowStockFilter}
                  onChange={(e) => setLowStockFilter(e.target.checked)}
                  className="h-4 w-4 rounded border-border bg-surface text-primary focus:ring-primary"
                />
                {t("inventoryLowStockAlert")}
              </label>
            </div>
          </div>

          {updateMessage && (
            <div className="mb-4 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
              {updateMessage}
            </div>
          )}
          {errorBanner && (
            <div
              className="mb-4 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
              role="alert"
              aria-live="assertive"
            >
              {errorBanner}
            </div>
          )}

          {inventoryData.variants.length === 0 ? (
            <div className="rounded-xl border border-border-strong bg-surface-warm/60 p-8 text-center">
              <p className="text-sm text-ink-muted">
                {t("vendorInventoryEmpty")}
              </p>
            </div>
          ) : (
            <>
              <SellerInventoryTable
                locale={locale}
                variants={inventoryData.variants}
                lowStockFilter={lowStockFilter}
                onUpdateInventory={handleUpdateInventory}
              />

              <div className="mt-8">
                <h3 className="font-display text-xl font-medium text-ink">
                  {t("inventoryStockMovements")}
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  {t("inventoryMovementSubtitle")}
                </p>
                <div className="mt-4">
                  <StockMovementsTable
                    locale={locale}
                    movements={recentMovements}
                  />
                </div>
              </div>
            </>
          )}
        </section>
      )}

      <section className="mt-6" aria-labelledby="seller-earnings-title">
        <div className="haat-card-elevated rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2
                id="seller-earnings-title"
                className="inline-flex items-center gap-2 font-display text-xl font-medium text-ink"
              >
                <Wallet className="h-5 w-5 text-primary" aria-hidden="true" />
                {t("sellerEarningsTitle")}
              </h2>
              <p className="mt-1 max-w-2xl text-xs text-ink-muted">
                {t("sellerEarningsSubtitle")}
              </p>
            </div>
            <span className="rounded-full border border-border bg-surface-warm px-2.5 py-1 text-[11px] text-ink-muted">
              {t("sellerEarningsFeeNote")}
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="rounded-xl border border-border-strong bg-bg p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerEarningsGross")}
                </p>
                <Banknote className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>
              <p className="tabular-price mt-2 text-lg font-semibold text-ink">
                {formatPaisaToBdt(earningsData.grossSalesPaisa, locale)}
              </p>
            </div>
            <div className="rounded-xl border border-border-strong bg-bg p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerEarningsDelivered")}
                </p>
                <Truck className="h-4 w-4 text-success" aria-hidden="true" />
              </div>
              <p className="tabular-price mt-2 text-lg font-semibold text-ink">
                {formatPaisaToBdt(earningsData.deliveredPaisa, locale)}
              </p>
            </div>
            <div className="rounded-xl border border-border-strong bg-bg p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerEarningsPendingCod")}
                </p>
                <Coins className="h-4 w-4 text-warning" aria-hidden="true" />
              </div>
              <p className="tabular-price mt-2 text-lg font-semibold text-ink">
                {formatPaisaToBdt(earningsData.pendingCodPaisa, locale)}
              </p>
            </div>
            <div className="rounded-xl border border-border-strong bg-bg p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerEarningsPlatformFee")}
                </p>
                <Receipt className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              </div>
              <p className="tabular-price mt-2 text-lg font-semibold text-ink">
                {formatPaisaToBdt(earningsData.platformFeePaisa, locale)}
              </p>
            </div>
            <div className="rounded-xl border border-success/30 bg-success/10 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerEarningsNet")}
                </p>
                <Wallet className="h-4 w-4 text-success" aria-hidden="true" />
              </div>
              <p className="tabular-price mt-2 text-lg font-semibold text-success">
                {formatPaisaToBdt(earningsData.netEarningsPaisa, locale)}
              </p>
            </div>
            <div className="rounded-xl border border-border-strong bg-bg p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {t("sellerEarningsShipments")}
                </p>
                <Package className="h-4 w-4 text-accent" aria-hidden="true" />
              </div>
              <p className="tabular-price mt-2 text-lg font-semibold text-ink">
                {earningsData.shipmentCount}
              </p>
            </div>
          </div>
        </div>
      </section>


      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-5 sm:p-6"
        aria-labelledby="seller-ad-snapshot-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              {t("sellerAdSnapshotEyebrow")}
            </p>
            <h2
              id="seller-ad-snapshot-title"
              className="mt-1.5 font-display text-xl font-medium text-ink"
            >
              {t("sellerAdSnapshotTitle")}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t("sellerAdSnapshotSubtitle")}
            </p>
          </div>
          <Link
            href="/ads"
            className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-fg hover:bg-primary-hover"
          >
            <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
            {t("sellerAdSnapshotOpenAnalytics")}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <article className="haat-card-elevated rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                {t("sellerAdSnapshotFunnelTitle")}
              </h3>
              <span className="rounded-full border border-border bg-surface-warm px-2.5 py-0.5 text-[11px] text-ink-muted">
                {t("sellerAdSnapshotFunnelSubtitle", {
                  count: adSnapshot.campaignCount,
                })}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              {t("sellerAdSnapshotSpendLabel")}:{" "}
              <span className="tabular-price font-medium text-ink">
                {formatPaisaToBdt(adSnapshot.spendPaisa, locale)}
              </span>
            </p>
            <ConversionFunnelChart
              className="mt-3"
              steps={sellerSnapshotFunnelSteps}
              locale={locale}
              compact
              formatValue={(value) => formatSnapshotCount(value, locale)}
              ariaLabel={t("sellerAdSnapshotFunnelAria")}
              emptyMessage={t("sellerAdSnapshotEmpty")}
            />
          </article>

          <article className="haat-card-elevated rounded-xl p-4">
            <h3 className="text-sm font-semibold text-ink">
              {t("sellerAdSnapshotStorefrontTitle")}
            </h3>
            <p className="mt-1 text-[11px] text-ink-muted">
              {t("sellerAdSnapshotStorefrontSubtitle")}
            </p>
            <ComparisonBarChart
              className="mt-3"
              items={sellerStorefrontSnapshotItems}
              series={[
                {
                  key: "count",
                  label: t("sellerAdSnapshotCountLabel"),
                  tone: "primary",
                },
              ]}
              locale={locale}
              orientation="horizontal"
              compact
              formatValue={(value) => formatSnapshotCount(value, locale)}
              ariaLabel={t("sellerAdSnapshotStorefrontAria")}
              emptyMessage={t("sellerAdSnapshotStorefrontEmpty")}
            />
          </article>
        </div>
      </section>


      {dashboardData.seller ? (
        <>
          <section className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="haat-card-elevated rounded-2xl p-6 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {t("sellerWorkshop")}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-medium text-ink">
                {locale === "bn" ? dashboardData.seller.nameBn : dashboardData.seller.name}
              </h2>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                {locale === "bn" ? dashboardData.seller.regionBn : dashboardData.seller.regionEn}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 font-medium text-success">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {dashboardData.seller.status}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-warm px-3 py-1 text-ink-muted">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {dashboardData.products.length} · {dashboardData.activeCount} {t("sellerStatusActive")}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-warm px-3 py-1 text-ink-muted">
                  {t("sellerStockLabel")}: {dashboardData.totalStock}
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href={`/shop?maker=${dashboardData.seller.slug}`}
                  className="haat-press inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-bg px-4 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("sellerViewShop")}
                </Link>
              </div>
            </div>

            <Link
              href="/seller/products/new"
              className="haat-card-elevated group flex flex-col justify-between rounded-2xl p-6 lg:col-span-5"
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
        </>
      ) : (
        <section className="haat-card-elevated mt-6 rounded-2xl p-6 sm:p-8">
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
