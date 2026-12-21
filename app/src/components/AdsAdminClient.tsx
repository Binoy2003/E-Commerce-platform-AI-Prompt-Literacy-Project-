"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  CircleDollarSign,
  Eye,
  Layers,
  LayoutDashboard,
  Loader2,
  Megaphone,
  MousePointerClick,
  Pause,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { PortalOptionsNav } from "@/components/panels/PortalOptionsNav";
import { formatPaisaToBdt } from "@/lib/format";
import {
  ComparisonBarChart,
  ConversionFunnelChart,
  PlacementDonutChart,
  TrendAreaChart,
  buildCampaignTrendSeries,
} from "@/components/charts/AdMetricsCharts";

const PLACEMENTS = [
  "home_hero",
  "shop_top",
  "search_sponsored",
  "pdp_related",
] as const;

type Placement = (typeof PLACEMENTS)[number];

const PLACEMENT_SET: ReadonlySet<string> = new Set(PLACEMENTS);

type CampaignStatus =
  | "draft"
  | "pending"
  | "active"
  | "paused"
  | "rejected"
  | "completed";

const STATUS_SET: ReadonlySet<string> = new Set<CampaignStatus>([
  "draft",
  "pending",
  "active",
  "paused",
  "rejected",
  "completed",
]);

type ModerationAction = "approve" | "reject" | "pause";

interface AdminAdCampaign {
  id: string;
  productId: string;
  sellerId: string;
  title: string;
  sellerName: string | null;
  placement: Placement;
  status: CampaignStatus;
  bidCpcPaisa: number;
  dailyBudgetPaisa: number;
  totalBudgetPaisa: number;
  spentPaisa: number;
  impressions: number;
  clicks: number;
  conversions: number;
  rejectionReason: string | null;
}

const PLACEMENT_LABELS: Record<"en" | "bn", Record<Placement, string>> = {
  en: {
    home_hero: "Homepage Hero",
    shop_top: "Shop Top",
    search_sponsored: "Search Sponsored",
    pdp_related: "PDP Related Rail",
  },
  bn: {
    home_hero: "হোমপেজ হিরো",
    shop_top: "শপ টপ",
    search_sponsored: "সার্চ স্পনসরড",
    pdp_related: "পিডিপি রিলেটেড রেইল",
  },
};

const STATUS_LABELS: Record<"en" | "bn", Record<CampaignStatus, string>> = {
  en: {
    draft: "Draft",
    pending: "Pending approval",
    active: "Active",
    paused: "Paused",
    rejected: "Rejected",
    completed: "Completed",
  },
  bn: {
    draft: "খসড়া",
    pending: "অনুমোদনের অপেক্ষায়",
    active: "সক্রিয়",
    paused: "স্থগিত",
    rejected: "প্রত্যাখ্যাত",
    completed: "সম্পন্ন",
  },
};

const STATUS_BADGE: Record<CampaignStatus, string> = {
  draft: "bg-surface-warm text-ink-muted border-border",
  pending: "bg-warning/10 text-warning border-warning/30",
  active: "bg-success/10 text-success border-success/30",
  paused: "bg-surface-warm text-ink-muted border-border",
  rejected: "bg-danger/10 text-danger border-danger/30",
  completed: "bg-marigold/10 text-ink border-marigold/30",
};

function isPlacement(value: unknown): value is Placement {
  return typeof value === "string" && PLACEMENT_SET.has(value);
}

function isCampaignStatus(value: unknown): value is CampaignStatus {
  return typeof value === "string" && STATUS_SET.has(value);
}

function asFiniteNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

function asOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function normalizeAdminCampaign(raw: unknown): AdminAdCampaign | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const title =
    asOptionalString(record.title) ?? asOptionalString(record.name);
  if (typeof record.id !== "string" || !title) {
    return null;
  }
  return {
    id: record.id,
    productId: asOptionalString(record.productId) ?? "",
    sellerId: asOptionalString(record.sellerId) ?? "",
    title,
    sellerName:
      asOptionalString(record.sellerName) ??
      asOptionalString(record.shopName),
    placement: isPlacement(record.placement)
      ? record.placement
      : "search_sponsored",
    status: isCampaignStatus(record.status) ? record.status : "pending",
    bidCpcPaisa: asFiniteNumber(record.bidCpcPaisa),
    dailyBudgetPaisa: asFiniteNumber(record.dailyBudgetPaisa),
    totalBudgetPaisa: asFiniteNumber(record.totalBudgetPaisa),
    spentPaisa: asFiniteNumber(record.spentPaisa ?? record.spendPaisa),
    impressions: asFiniteNumber(record.impressions),
    clicks: asFiniteNumber(record.clicks),
    conversions: asFiniteNumber(record.conversions),
    rejectionReason: asOptionalString(record.rejectionReason),
  };
}

function extractErrorTitle(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const record = data as { title?: unknown; detail?: unknown };
  if (typeof record.title === "string" && record.title.trim()) {
    return record.title;
  }
  if (typeof record.detail === "string" && record.detail.trim()) {
    return record.detail;
  }
  return null;
}

function formatCount(value: number, locale: "en" | "bn"): string {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US").format(
    Math.round(value)
  );
}

export function AdsAdminClient({ locale }: { locale: "en" | "bn" }) {
  const tx = (en: string, bn: string) => (locale === "bn" ? bn : en);

  const [campaigns, setCampaigns] = useState<AdminAdCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [trendMetric, setTrendMetric] = useState<"revenue" | "clicks">(
    "revenue"
  );

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/ads/campaigns", {
        method: "GET",
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthRequired(true);
        setCampaigns([]);
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        setCampaigns([]);
        return;
      }
      if (!res.ok) {
        if (res.status === 404 || res.status === 405) {
          setApiUnavailable(true);
        } else {
          setLoadError(
            locale === "bn"
              ? "মডারেশন সারসংক্ষেপ লোড করা যায়নি। পরে আবার চেষ্টা করুন।"
              : "Could not load the moderation summary right now. Please try again shortly."
          );
        }
        setCampaigns([]);
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      let rawList: unknown[] = [];
      if (typeof data === "object" && data !== null) {
        const record = data as { campaigns?: unknown; pending?: unknown };
        if (Array.isArray(record.campaigns)) {
          rawList = record.campaigns;
        } else if (Array.isArray(record.pending)) {
          rawList = record.pending;
        }
      }
      setCampaigns(
        rawList
          .map(normalizeAdminCampaign)
          .filter((campaign): campaign is AdminAdCampaign => campaign !== null)
      );
    } catch {
      setCampaigns([]);
      setLoadError(
        locale === "bn"
          ? "বিজ্ঞাপন মডারেশন সেবার সাথে সংযোগ করা যায়নি।"
          : "Could not reach the ad moderation service. Please try again shortly."
      );
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const pendingCampaigns = useMemo(
    () => campaigns.filter((campaign) => campaign.status === "pending"),
    [campaigns]
  );

  const kpis = useMemo(() => {
    const revenuePaisa = campaigns.reduce(
      (sum, campaign) => sum + campaign.spentPaisa,
      0
    );
    const activeCampaigns = campaigns.filter(
      (campaign) => campaign.status === "active"
    ).length;
    const impressions = campaigns.reduce(
      (sum, campaign) => sum + campaign.impressions,
      0
    );
    const clicks = campaigns.reduce(
      (sum, campaign) => sum + campaign.clicks,
      0
    );
    const conversions = campaigns.reduce(
      (sum, campaign) => sum + campaign.conversions,
      0
    );
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
    return {
      revenuePaisa,
      activeCampaigns,
      pendingCount: pendingCampaigns.length,
      impressions,
      clicks,
      conversions,
      ctr,
    };
  }, [campaigns, pendingCampaigns.length]);

  const placementBreakdown = useMemo(() => {
    return PLACEMENTS.map((placement) => {
      const rows = campaigns.filter(
        (campaign) => campaign.placement === placement
      );
      const spendPaisa = rows.reduce(
        (sum, campaign) => sum + campaign.spentPaisa,
        0
      );
      const impressions = rows.reduce(
        (sum, campaign) => sum + campaign.impressions,
        0
      );
      const clicks = rows.reduce((sum, campaign) => sum + campaign.clicks, 0);
      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
      const sharePct =
        kpis.revenuePaisa > 0 ? (spendPaisa / kpis.revenuePaisa) * 100 : 0;
      return {
        placement,
        campaignCount: rows.length,
        activeCount: rows.filter((campaign) => campaign.status === "active")
          .length,
        spentPaisa: spendPaisa,
        impressions,
        clicks,
        ctr,
        sharePct,
      };
    });
  }, [campaigns, kpis.revenuePaisa]);

  const trendSeries = useMemo(
    () => buildCampaignTrendSeries(campaigns, locale),
    [campaigns, locale]
  );

  const trendChartData = useMemo(
    () =>
      trendSeries.map((point) => ({
        label: point.label,
        value: trendMetric === "revenue" ? point.spendPaisa : point.clicks,
      })),
    [trendSeries, trendMetric]
  );

  const trendMetricLabel =
    trendMetric === "revenue"
      ? tx("Platform revenue", "প্ল্যাটফর্ম আয়")
      : tx("Ad clicks", "বিজ্ঞাপন ক্লিক");

  const trendValueFormatter = (value: number): string =>
    trendMetric === "revenue"
      ? formatPaisaToBdt(value, locale)
      : formatCount(value, locale);

  const placementRevenueSlices = useMemo(() => {
    const tones = ["primary", "accent", "success", "warning"] as const;
    return placementBreakdown.map((item, index) => ({
      key: item.placement,
      label: PLACEMENT_LABELS[locale][item.placement],
      value: item.spentPaisa,
      tone: tones[index] ?? "primary",
    }));
  }, [placementBreakdown, locale]);

  const statusBreakdownItems = useMemo(() => {
    const rows = [
      { status: "pending" as const, tone: "warning" as const },
      { status: "active" as const, tone: "success" as const },
      { status: "paused" as const, tone: "accent" as const },
      { status: "rejected" as const, tone: "danger" as const },
      { status: "completed" as const, tone: "primary" as const },
    ];
    return rows.map((row) => ({
      label: STATUS_LABELS[locale][row.status],
      tone: row.tone,
      values: [
        campaigns.filter((campaign) => campaign.status === row.status).length,
      ],
    }));
  }, [campaigns, locale]);

  const platformFunnelSteps = [
    {
      key: "impressions",
      label: tx("Impressions", "ইমপ্রেশন"),
      value: kpis.impressions,
    },
    {
      key: "clicks",
      label: tx("Clicks", "ক্লিক"),
      value: kpis.clicks,
    },
    {
      key: "conversions",
      label: tx("Conversions", "কনভার্সন"),
      value: kpis.conversions,
    },
  ];

  const kpiCards = [
    {
      label: tx("Platform Ad Revenue", "প্ল্যাটফর্ম বিজ্ঞাপন আয়"),
      value: formatPaisaToBdt(kpis.revenuePaisa, locale),
      icon: CircleDollarSign,
      hint: tx("Total billed CPC spend", "মোট বিলকৃত সিপিসি ব্যয়"),
    },
    {
      label: tx("Pending Approvals", "অনুমোদনের অপেক্ষায়"),
      value: formatCount(kpis.pendingCount, locale),
      icon: ShieldCheck,
      hint: tx("Moderation SLA ≤ 4h", "মডারেশন এসএলএ ≤ ৪ ঘণ্টা"),
    },
    {
      label: tx("Active Campaigns", "সক্রিয় ক্যাম্পেইন"),
      value: formatCount(kpis.activeCampaigns, locale),
      icon: Megaphone,
      hint: tx("Serving across placements", "প্লেসমেন্টজুড়ে চলমান"),
    },
    {
      label: tx("Ad Impressions", "বিজ্ঞাপন ইমপ্রেশন"),
      value: formatCount(kpis.impressions, locale),
      icon: Eye,
      hint: tx("Filled, non-duplicate", "পূর্ণ, ডুপ্লিকেটমুক্ত"),
    },
    {
      label: tx("Ad Clicks", "বিজ্ঞাপন ক্লিক"),
      value: formatCount(kpis.clicks, locale),
      icon: MousePointerClick,
      hint: tx("Valid billable clicks", "বৈধ বিলযোগ্য ক্লিক"),
    },
    {
      label: tx("Average CTR", "গড় সিটিআর"),
      value: `${kpis.ctr.toFixed(2)}%`,
      icon: TrendingUp,
      hint: tx("Clicks ÷ impressions", "ক্লিক ÷ ইমপ্রেশন"),
    },
  ];

  async function moderate(
    campaign: AdminAdCampaign,
    action: ModerationAction
  ) {
    if (actionId) return;
    setActionError(null);
    setSuccessMsg(null);

    let trimmedReason = "";
    if (action === "reject") {
      trimmedReason = rejectReason.trim();
      if (trimmedReason.length < 5) {
        setActionError(
          tx(
            "Please provide a rejection reason of at least 5 characters.",
            "কমপক্ষে ৫ অক্ষরের প্রত্যাখ্যানের কারণ লিখুন।"
          )
        );
        return;
      }
      if (trimmedReason.length > 300) {
        setActionError(
          tx(
            "Rejection reason must be 300 characters or fewer.",
            "প্রত্যাখ্যানের কারণ ৩০০ অক্ষরের বেশি হতে পারবে না।"
          )
        );
        return;
      }
    }

    setActionId(campaign.id);
    try {
      const body: {
        campaignId: string;
        action: ModerationAction;
        reason?: string;
      } = { campaignId: campaign.id, action };
      if (action === "reject") body.reason = trimmedReason;

      const res = await fetch("/api/ads/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data: unknown = await res.json().catch(() => null);

      if (res.status === 401) {
        setAuthRequired(true);
        setActionError(
          tx(
            "Your session expired. Sign in as a Manager or Super Admin to continue.",
            "আপনার সেশন শেষ হয়েছে। চালিয়ে যেতে ম্যানেজার বা সুপার অ্যাডমিন হিসেবে সাইন ইন করুন।"
          )
        );
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        setActionError(
          tx(
            "Only Managers and Super Admins can moderate ad campaigns.",
            "শুধু ম্যানেজার ও সুপার অ্যাডমিন বিজ্ঞাপন ক্যাম্পেইন মডারেট করতে পারেন।"
          )
        );
        return;
      }
      if (!res.ok) {
        if (res.status === 404 || res.status === 405) {
          setApiUnavailable(true);
        }
        setActionError(
          extractErrorTitle(data) ??
            tx(
              "Could not complete the moderation action. Please try again.",
              "মডারেশন অ্যাকশন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।"
            )
        );
        return;
      }

      const updatedRaw =
        typeof data === "object" && data !== null
          ? (data as { campaign?: unknown }).campaign
          : undefined;
      const updated = normalizeAdminCampaign(updatedRaw);
      const fallbackStatus: CampaignStatus =
        action === "approve"
          ? "active"
          : action === "reject"
            ? "rejected"
            : "paused";

      setCampaigns((prev) =>
        prev.map((row) =>
          row.id === campaign.id
            ? updated
              ? { ...row, ...updated }
              : {
                  ...row,
                  status: fallbackStatus,
                  rejectionReason:
                    action === "reject" ? trimmedReason : row.rejectionReason,
                }
            : row
        )
      );

      if (action === "reject") {
        setRejectingId(null);
        setRejectReason("");
        setSuccessMsg(
          tx("Campaign rejected with reason.", "কারণসহ ক্যাম্পেইন প্রত্যাখ্যান করা হয়েছে।")
        );
      } else if (action === "approve") {
        setRejectingId(null);
        setRejectReason("");
        setSuccessMsg(
          tx("Campaign approved and live.", "ক্যাম্পেইন অনুমোদিত ও লাইভ হয়েছে।")
        );
      } else {
        setRejectingId(null);
        setRejectReason("");
        setSuccessMsg(tx("Campaign paused.", "ক্যাম্পেইন স্থগিত করা হয়েছে।"));
      }
    } catch {
      setActionError(
        tx(
          "Network error during moderation. Please try again.",
          "মডারেশনকালে নেটওয়ার্ক ত্রুটি হয়েছে। আবার চেষ্টা করুন।"
        )
      );
    } finally {
      setActionId(null);
    }
  }

  return (
    <main className="haat-stagger mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PortalOptionsNav role="manager" locale={locale} activeKey="ad-approvals" />
      <section className="haat-card-elevated relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent via-marigold to-primary"
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {tx("Haat Ad Ops · Moderation & Revenue", "হাট অ্যাড অপস · মডারেশন ও আয়")}
            </p>
            <h1 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {tx("Ad Moderation & Revenue Dashboard", "বিজ্ঞাপন মডারেশন ও আয় ড্যাশবোর্ড")}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {tx(
                "Review the pending Sponsored Listings queue, approve or reject with a reason, pause live campaigns instantly, and monitor platform ad revenue by placement.",
                "অনুমোদনের অপেক্ষায় থাকা স্পনসরড লিস্টিং কিউ পর্যালোচনা করুন, কারণসহ অনুমোদন বা প্রত্যাখ্যান করুন, লাইভ ক্যাম্পেইন তাৎক্ষণিক স্থগিত করুন এবং প্লেসমেন্ট অনুযায়ী প্ল্যাটফর্মের বিজ্ঞাপন আয় দেখুন।"
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-surface-warm px-3 py-1 text-[11px] font-medium text-ink">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {tx("Manager / Super Admin", "ম্যানেজার / সুপার অ্যাডমিন")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted">
              <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              {tx("All decisions audit-logged", "সব সিদ্ধান্ত অডিট-লগড")}
            </span>
          </div>
        </div>
      </section>

      <nav
        aria-label={tx("Dashboard navigation", "ড্যাশবোর্ড নেভিগেশন")}
        className="haat-card-elevated mt-4 flex flex-wrap items-center gap-1 rounded-xl p-1.5"
      >
        <Link
          href="/admin"
          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
        >
          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
          {tx("Admin", "অ্যাডমিন")}
        </Link>
        <Link
          href="/manager"
          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          {tx("Manager", "ম্যানেজার")}
        </Link>
        <Link
          href="/ads"
          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
        >
          <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
          {tx("Run Ads", "বিজ্ঞাপন চালান")}
        </Link>
        <Link
          href="/ads/admin"
          aria-current="page"
          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-fg"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {tx("Ad Moderation", "বিজ্ঞাপন মডারেশন")}
        </Link>
      </nav>

      {authRequired && (
        <div
          role="status"
          className="haat-toast mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-ink"
        >
          <span className="inline-flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            {tx(
              "Sign in as a Manager or Super Admin to load the moderation queue.",
              "মডারেশন কিউ লোড করতে ম্যানেজার বা সুপার অ্যাডমিন হিসেবে সাইন ইন করুন।"
            )}
          </span>
          <Link
            href="/login/manager"
            className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg hover:bg-primary-hover"
          >
            {tx("Manager sign in", "ম্যানেজার সাইন ইন")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {forbidden && !authRequired && (
        <div
          role="alert"
          className="haat-toast mt-5 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {tx(
            "Your account does not have ad moderation permissions.",
            "আপনার অ্যাকাউন্টে বিজ্ঞাপন মডারেশনের অনুমতি নেই।"
          )}
        </div>
      )}

      {apiUnavailable && (
        <div
          role="status"
          className="haat-toast mt-5 flex items-start gap-2 rounded-xl border border-border bg-surface-warm/70 px-4 py-3 text-sm text-ink-muted"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          {tx(
            "The ads API is not connected in this environment yet. Moderation actions will report an error until /api/ads/* is deployed.",
            "এই পরিবেশে অ্যাডস এপিআই এখনো সংযুক্ত নয়। /api/ads/* চালু না হওয়া পর্যন্ত মডারেশন অ্যাকশনে ত্রুটি দেখাবে।"
          )}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="haat-toast mt-5 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {loadError}
        </div>
      )}
      {actionError && (
        <div
          role="alert"
          className="haat-toast mt-5 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {actionError}
        </div>
      )}
      {successMsg && (
        <p
          role="status"
          className="haat-toast mt-5 inline-flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 px-4 py-2.5 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {successMsg}
        </p>
      )}

      <section aria-label={tx("Platform ad revenue KPIs", "প্ল্যাটফর্ম বিজ্ঞাপন আয় কেপিআই")} className="mt-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.label} className="haat-card-elevated rounded-xl p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    {card.label}
                  </p>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-warm text-primary">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="tabular-price mt-2 font-display text-xl font-medium text-ink">
                  {card.value}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{card.hint}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="pending-queue-heading"
        className="haat-card-elevated mt-8 rounded-2xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="pending-queue-heading"
              className="font-display text-2xl font-medium text-ink"
            >
              {tx("Pending Approval Queue", "অনুমোদনের অপেক্ষায় কিউ")}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {tx(
                "Approve to activate, reject with a clear reason, or pause to hold the campaign. Sellers cannot self-approve.",
                "সক্রিয় করতে অনুমোদন দিন, স্পষ্ট কারণসহ প্রত্যাখ্যান করুন, অথবা ক্যাম্পেইন আটকে রাখতে স্থগিত করুন। বিক্রেতারা নিজেরা অনুমোদন করতে পারবেন না।"
              )}
            </p>
          </div>
          <span className="rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-xs font-semibold text-ink">
            {formatCount(pendingCampaigns.length, locale)}{" "}
            {tx("pending", "অপেক্ষমাণ")}
          </span>
        </div>

        {loading ? (
          <div
            role="status"
            className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-warm/50 px-4 py-10 text-sm text-ink-muted"
          >
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {tx("Loading moderation queue…", "মডারেশন কিউ লোড হচ্ছে…")}
          </div>
        ) : pendingCampaigns.length === 0 ? (
          <div className="mt-6 rounded-xl border border-border bg-surface-warm/50 p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-3 font-display text-lg font-medium text-ink">
              {tx("Queue is clear", "কিউ খালি")}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
              {tx(
                "No campaigns are waiting for moderation. New Sponsored Listings will appear here.",
                "মডারেশনের জন্য কোনো ক্যাম্পেইন অপেক্ষা করছে না। নতুন স্পনসরড লিস্টিং এখানে দেখা যাবে।"
              )}
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4">
            {pendingCampaigns.map((campaign) => {
              const isBusy = actionId === campaign.id;
              const isRejecting = rejectingId === campaign.id;
              return (
                <article
                  key={campaign.id}
                  className="rounded-xl border border-border bg-bg p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-medium text-ink">
                          {campaign.title}
                        </h3>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            STATUS_BADGE[campaign.status]
                          }`}
                        >
                          {STATUS_LABELS[locale][campaign.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        {campaign.sellerName ?? tx("Unassigned seller", "অনির্ধারিত বিক্রেতা")}
                        {" · "}
                        {PLACEMENT_LABELS[locale][campaign.placement]}
                      </p>
                    </div>
                    <div className="tabular-price grid shrink-0 grid-cols-2 gap-x-6 gap-y-1 text-right text-xs text-ink-muted sm:grid-cols-3">
                      <span>
                        <span className="block text-[10px] uppercase tracking-wider">
                          {tx("Max CPC", "সর্বোচ্চ সিপিসি")}
                        </span>
                        <span className="font-semibold text-ink">
                          {formatPaisaToBdt(campaign.bidCpcPaisa, locale)}
                        </span>
                      </span>
                      <span>
                        <span className="block text-[10px] uppercase tracking-wider">
                          {tx("Daily", "দৈনিক")}
                        </span>
                        <span className="font-semibold text-ink">
                          {formatPaisaToBdt(campaign.dailyBudgetPaisa, locale)}
                        </span>
                      </span>
                      <span>
                        <span className="block text-[10px] uppercase tracking-wider">
                          {tx("Total", "মোট")}
                        </span>
                        <span className="font-semibold text-ink">
                          {formatPaisaToBdt(campaign.totalBudgetPaisa, locale)}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <button
                      type="button"
                      disabled={Boolean(actionId)}
                      onClick={() => void moderate(campaign, "approve")}
                      className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                    >
                      {isBusy && !isRejecting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {tx("Approve", "অনুমোদন")}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(actionId)}
                      onClick={() => {
                        if (isRejecting) {
                          setRejectingId(null);
                          setRejectReason("");
                        } else {
                          setRejectingId(campaign.id);
                          setRejectReason("");
                        }
                        setActionError(null);
                      }}
                      className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-danger/40 bg-danger/10 px-3 text-xs font-semibold text-danger hover:bg-danger/15 disabled:opacity-50"
                    >
                      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                      {isRejecting ? tx("Cancel reject", "বাতিল") : tx("Reject", "প্রত্যাখ্যান")}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(actionId)}
                      onClick={() => void moderate(campaign, "pause")}
                      className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-primary hover:bg-surface-warm disabled:opacity-50"
                    >
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      {tx("Pause", "স্থগিত")}
                    </button>
                  </div>

                  {isRejecting && (
                    <div className="mt-4 rounded-lg border border-danger/30 bg-danger/5 p-3">
                      <label
                        htmlFor={`reject-reason-${campaign.id}`}
                        className="block text-xs font-semibold text-ink"
                      >
                        {tx("Rejection reason (shown to advertiser)", "প্রত্যাখ্যানের কারণ (বিজ্ঞাপনদাতাকে দেখানো হবে)")}
                      </label>
                      <textarea
                        id={`reject-reason-${campaign.id}`}
                        rows={2}
                        maxLength={300}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder={tx(
                          "e.g., Landing page out of stock or headline makes an unverified claim.",
                          "যেমন: ল্যান্ডিং পেজে স্টক নেই বা শিরোনামে অসত্য দাবি আছে।"
                        )}
                        className="haat-field mt-1.5 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60"
                      />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-ink-muted">
                          {rejectReason.trim().length}/300 ·{" "}
                          {tx("minimum 5 characters", "সর্বনিম্ন ৫ অক্ষর")}
                        </span>
                        <button
                          type="button"
                          disabled={Boolean(actionId)}
                          onClick={() => void moderate(campaign, "reject")}
                          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-danger px-3 text-xs font-semibold text-primary-fg hover:opacity-90 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {tx("Confirm rejection", "প্রত্যাখ্যান নিশ্চিত করুন")}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        aria-labelledby="all-campaigns-heading"
        className="haat-card-elevated mt-8 rounded-2xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="all-campaigns-heading"
              className="font-display text-xl font-medium text-ink"
            >
              {tx("All Campaigns", "সব ক্যাম্পেইন")}
            </h2>
            <p className="text-xs text-ink-muted">
              {tx(
                "Emergency pause any active campaign with one click.",
                "এক ক্লিকে যেকোনো সক্রিয় ক্যাম্পেইন জরুরি ভিত্তিতে স্থগিত করুন।"
              )}
            </p>
          </div>
          <span className="rounded-full border border-border bg-surface-warm px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {formatCount(campaigns.length, locale)}{" "}
            {tx(campaigns.length === 1 ? "campaign" : "campaigns", "ক্যাম্পেইন")}
          </span>
        </div>

        {campaigns.length === 0 && !loading ? (
          <p className="mt-5 rounded-xl border border-border bg-surface-warm/50 p-5 text-sm text-ink-muted">
            {tx(
              "No campaigns have been submitted yet.",
              "এখনো কোনো ক্যাম্পেইন জমা পড়েনি।"
            )}
          </p>
        ) : campaigns.length > 0 ? (
          <div className="mt-5 overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full divide-y divide-border text-left">
              <caption className="sr-only">
                {tx("All ad campaigns", "সব বিজ্ঞাপন ক্যাম্পেইন")}
              </caption>
              <thead className="bg-surface-warm">
                <tr>
                  {[
                    tx("Campaign", "ক্যাম্পেইন"),
                    tx("Seller", "বিক্রেতা"),
                    tx("Placement", "প্লেসমেন্ট"),
                    tx("Status", "অবস্থা"),
                    tx("Spend / Total", "ব্যয় / মোট"),
                    tx("Actions", "অ্যাকশন"),
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {campaigns.map((campaign) => {
                  const isBusy = actionId === campaign.id;
                  return (
                    <tr key={campaign.id} className="align-top">
                      <td className="px-3 py-3">
                        <p className="text-sm font-semibold text-ink">
                          {campaign.title}
                        </p>
                        {campaign.rejectionReason && (
                          <p className="mt-0.5 max-w-[240px] text-[11px] text-danger">
                            {tx("Reason:", "কারণ:")} {campaign.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs text-ink-muted">
                        {campaign.sellerName ?? "—"}
                      </td>
                      <td className="px-3 py-3 text-xs text-ink-muted">
                        {PLACEMENT_LABELS[locale][campaign.placement]}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex whitespace-nowrap items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            STATUS_BADGE[campaign.status]
                          }`}
                        >
                          {STATUS_LABELS[locale][campaign.status]}
                        </span>
                      </td>
                      <td className="tabular-price whitespace-nowrap px-3 py-3 text-xs text-ink-muted">
                        <span className="block font-medium text-ink">
                          {formatPaisaToBdt(campaign.spentPaisa, locale)}
                        </span>
                        {formatPaisaToBdt(campaign.totalBudgetPaisa, locale)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {campaign.status === "active" ? (
                          <button
                            type="button"
                            disabled={Boolean(actionId)}
                            onClick={() => void moderate(campaign, "pause")}
                            className="haat-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {tx("Pause", "স্থগিত")}
                          </button>
                        ) : (
                          <span className="text-[11px] text-ink-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section
        aria-labelledby="placement-breakdown-heading"
        className="mt-8"
      >
        <div className="haat-section-header">
          <h2
            id="placement-breakdown-heading"
            className="font-display text-2xl font-medium text-ink"
          >
            {tx("Placement Breakdown", "প্লেসমেন্ট ব্রেকডাউন")}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {tx(
              "Revenue share, delivery volume, and click quality for each Sponsored Listings surface.",
              "প্রতিটি স্পনসরড লিস্টিং সারফেসের আয়ের অংশ, ডেলিভারি ভলিউম ও ক্লিকের গুণমান।"
            )}
          </p>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {placementBreakdown.map((item) => (
            <article
              key={item.placement}
              className="haat-card-elevated rounded-xl p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-medium text-ink">
                  {PLACEMENT_LABELS[locale][item.placement]}
                </h3>
                <span className="rounded-full border border-border bg-surface-warm px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                  {item.placement}
                </span>
              </div>
              <p className="tabular-price mt-3 font-display text-2xl font-medium text-ink">
                {formatPaisaToBdt(item.spentPaisa, locale)}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                {formatCount(item.campaignCount, locale)}{" "}
                {tx("campaigns", "ক্যাম্পেইন")} ·{" "}
                {formatCount(item.activeCount, locale)} {tx("active", "সক্রিয়")}
              </p>
              <div
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-warm"
                role="progressbar"
                aria-label={tx("Revenue share", "আয়ের অংশ")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(item.sharePct)}
              >
                <div
                  className="haat-progress h-2 rounded-full bg-primary"
                  style={{ width: `${Math.min(100, Math.max(0, item.sharePct))}%` }}
                />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-ink-muted">
                    {tx("Impr.", "ইমপ্রে.")}
                  </dt>
                  <dd className="tabular-price mt-0.5 font-medium text-ink">
                    {formatCount(item.impressions, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-ink-muted">
                    {tx("Clicks", "ক্লিক")}
                  </dt>
                  <dd className="tabular-price mt-0.5 font-medium text-ink">
                    {formatCount(item.clicks, locale)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-ink-muted">
                    {tx("CTR", "সিটিআর")}
                  </dt>
                  <dd className="tabular-price mt-0.5 font-medium text-ink">
                    {item.ctr.toFixed(2)}%
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="platform-ad-analytics-heading"
        className="haat-section-band mt-8 rounded-2xl border border-border-strong p-5 sm:p-6"
      >
        <div className="haat-section-header">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            {tx(
              "Platform Ad Revenue & Moderation Analytics",
              "প্ল্যাটফর্ম বিজ্ঞাপন আয় ও মডারেশন অ্যানালিটিক্স"
            )}
          </p>
          <h2
            id="platform-ad-analytics-heading"
            className="mt-2 font-display text-2xl font-medium text-ink"
          >
            {tx(
              "Revenue, delivery, and moderation health",
              "আয়, ডেলিভারি ও মডারেশনের স্বাস্থ্য"
            )}
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-ink-muted">
            {tx(
              "Track platform revenue and click trends, placement revenue share, moderation status mix, and the end-to-end ad funnel.",
              "প্ল্যাটফর্ম আয় ও ক্লিকের ট্রেন্ড, প্লেসমেন্ট আয়ের অংশ, মডারেশন অবস্থার মিশ্রণ এবং সম্পূর্ণ বিজ্ঞাপন ফানেল দেখুন।"
            )}
          </p>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-12">
          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-medium text-ink">
                  {tx(
                    "Revenue & Clicks Trend",
                    "আয় ও ক্লিকের ট্রেন্ড"
                  )}
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {tx(
                    "Daily distribution derived from aggregate platform campaign metrics.",
                    "প্ল্যাটফর্মের সামগ্রিক ক্যাম্পেইন মেট্রিক থেকে নির্ণীত দৈনিক বণ্টন।"
                  )}
                </p>
              </div>
              <div
                role="group"
                aria-label={tx(
                  "Select trend metric",
                  "ট্রেন্ড মেট্রিক নির্বাচন করুন"
                )}
                className="inline-flex rounded-full border border-border bg-surface p-0.5"
              >
                {(
                  [
                    {
                      key: "revenue",
                      label: tx("Revenue", "আয়"),
                    },
                    {
                      key: "clicks",
                      label: tx("Clicks", "ক্লিক"),
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={trendMetric === option.key}
                    onClick={() => setTrendMetric(option.key)}
                    className={`haat-press rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      trendMetric === option.key
                        ? "bg-primary text-primary-fg"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <TrendAreaChart
              className="mt-4"
              data={trendChartData}
              metricLabel={trendMetricLabel}
              locale={locale}
              formatValue={trendValueFormatter}
              ariaLabel={tx(
                `7-day ${trendMetricLabel} trend`,
                `৭ দিনের ${trendMetricLabel} ট্রেন্ড`
              )}
              emptyMessage={tx(
                "No platform ad activity to chart yet.",
                "চার্ট করার মতো প্ল্যাটফর্ম বিজ্ঞাপন কার্যক্রম এখনো নেই।"
              )}
            />
          </article>

          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-5">
            <h3 className="font-display text-lg font-medium text-ink">
              {tx("Placement Revenue Share", "প্লেসমেন্ট আয়ের অংশ")}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {tx(
                "Platform revenue split across the four sponsored placements.",
                "চারটি স্পনসরড প্লেসমেন্টজুড়ে প্ল্যাটফর্ম আয়ের বণ্টন।"
              )}
            </p>
            <PlacementDonutChart
              className="mt-4"
              slices={placementRevenueSlices}
              locale={locale}
              formatValue={(value) => formatPaisaToBdt(value, locale)}
              centerCaption={tx("Platform revenue", "প্ল্যাটফর্ম আয়")}
              ariaLabel={tx(
                "Placement revenue share donut chart",
                "প্লেসমেন্ট আয়ের অংশ ডোনাট চার্ট"
              )}
              emptyMessage={tx(
                "No placement revenue yet.",
                "এখনো কোনো প্লেসমেন্ট আয় নেই।"
              )}
            />
          </article>

          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-5">
            <h3 className="font-display text-lg font-medium text-ink">
              {tx("Campaign Status Breakdown", "ক্যাম্পেইন অবস্থার বিভাজন")}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {tx(
                "Moderation and delivery state of all submitted campaigns.",
                "জমা দেওয়া সব ক্যাম্পেইনের মডারেশন ও ডেলিভারি অবস্থা।"
              )}
            </p>
            <ComparisonBarChart
              className="mt-4"
              items={statusBreakdownItems}
              series={[
                {
                  key: "campaigns",
                  label: tx("Campaigns", "ক্যাম্পেইন"),
                  tone: "primary",
                },
              ]}
              locale={locale}
              orientation="vertical"
              formatValue={(value) => formatCount(value, locale)}
              ariaLabel={tx(
                "Campaign status breakdown: pending, active, paused, rejected, completed",
                "ক্যাম্পেইন অবস্থার বিভাজন: অপেক্ষমাণ, সক্রিয়, স্থগিত, প্রত্যাখ্যাত, সম্পন্ন"
              )}
              emptyMessage={tx(
                "No campaigns submitted yet.",
                "এখনো কোনো ক্যাম্পেইন জমা পড়েনি।"
              )}
            />
          </article>

          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-7">
            <h3 className="font-display text-lg font-medium text-ink">
              {tx("Platform Ad Funnel", "প্ল্যাটফর্ম বিজ্ঞাপন ফানেল")}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {tx(
                "Impression-to-click-to-conversion health across all live campaigns.",
                "সব লাইভ ক্যাম্পেইনজুড়ে ইমপ্রেশন থেকে ক্লিক থেকে কনভার্সনের অবস্থা।"
              )}
            </p>
            <ConversionFunnelChart
              className="mt-4"
              steps={platformFunnelSteps}
              locale={locale}
              formatValue={(value) => formatCount(value, locale)}
              ariaLabel={tx(
                "Platform ad funnel: impressions, clicks, conversions",
                "প্ল্যাটফর্ম বিজ্ঞাপন ফানেল: ইমপ্রেশন, ক্লিক, কনভার্সন"
              )}
              emptyMessage={tx(
                "No platform funnel activity yet.",
                "এখনো কোনো প্ল্যাটফর্ম ফানেল কার্যক্রম নেই।"
              )}
            />
          </article>
        </div>
      </section>




    </main>
  );
}
