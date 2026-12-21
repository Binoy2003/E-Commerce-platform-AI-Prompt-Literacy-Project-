"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Coins,
  Eye,
  Loader2,
  Megaphone,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Rocket,
  ShieldCheck,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  Wallet,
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

interface AdCampaign {
  id: string;
  productId: string;
  title: string;
  placement: Placement;
  status: CampaignStatus;
  bidCpcPaisa: number;
  dailyBudgetPaisa: number;
  totalBudgetPaisa: number;
  spendPaisa: number;
  impressions: number;
  clicks: number;
  conversions: number;
  rejectionReason: string | null;
}

const PLACEMENT_LABELS: Record<"en" | "bn", Record<Placement, string>> = {
  en: {
    home_hero: "Homepage Hero Carousel",
    shop_top: "Shop Top Banner",
    search_sponsored: "Search Sponsored Slot",
    pdp_related: "Product Page Related Rail",
  },
  bn: {
    home_hero: "হোমপেজ হিরো ক্যারোসেল",
    shop_top: "শপ টপ ব্যানার",
    search_sponsored: "সার্চ স্পনসরড স্লট",
    pdp_related: "প্রোডাক্ট পেজ রিলেটেড রেইল",
  },
};

const STATUS_LABELS: Record<
  "en" | "bn",
  Record<CampaignStatus, string>
> = {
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

function normalizeCampaign(raw: unknown): AdCampaign | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const title =
    typeof record.title === "string" && record.title.trim()
      ? record.title
      : typeof record.name === "string"
        ? record.name
        : null;
  if (typeof record.id !== "string" || !title) {
    return null;
  }
  return {
    id: record.id,
    productId:
      typeof record.productId === "string" ? record.productId : "",
    title,
    placement: isPlacement(record.placement)
      ? record.placement
      : "search_sponsored",
    status: isCampaignStatus(record.status) ? record.status : "pending",
    bidCpcPaisa: asFiniteNumber(record.bidCpcPaisa),
    dailyBudgetPaisa: asFiniteNumber(record.dailyBudgetPaisa),
    totalBudgetPaisa: asFiniteNumber(record.totalBudgetPaisa),
    spendPaisa: asFiniteNumber(record.spentPaisa ?? record.spendPaisa),
    impressions: asFiniteNumber(record.impressions),
    clicks: asFiniteNumber(record.clicks),
    conversions: asFiniteNumber(record.conversions),
    rejectionReason:
      typeof record.rejectionReason === "string" && record.rejectionReason
        ? record.rejectionReason
        : null,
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

export interface AdSelectableProduct {
  id: string;
  titleEn: string;
  titleBn: string;
  slug: string;
  pricePaisa: number;
}

interface AdsManagerClientProps {
  locale: "en" | "bn";
  products?: AdSelectableProduct[];
  initialProductId?: string;
  userRole?: string;
}

export function AdsManagerClient({
  locale,
  products = [],
  initialProductId,
  userRole,
}: AdsManagerClientProps) {
  const tx = (en: string, bn: string) => (locale === "bn" ? bn : en);
  const canModerateAds = userRole === "manager" || userRole === "admin";

  const [campaigns, setCampaigns] = useState<AdCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [trendMetric, setTrendMetric] = useState<
    "impressions" | "clicks" | "spend"
  >("impressions");

  const [productId, setProductId] = useState(initialProductId ?? "");
  const launchSectionRef = useRef<HTMLElement | null>(null);
  const launchFormRef = useRef<HTMLFormElement | null>(null);
  const [title, setTitle] = useState("");
  const [placement, setPlacement] = useState<Placement>("search_sponsored");
  const [bidCpc, setBidCpc] = useState("8");
  const [dailyBudget, setDailyBudget] = useState("500");
  const [totalBudget, setTotalBudget] = useState("3000");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadCampaigns = useCallback(async () => {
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
      if (!res.ok) {
        if (res.status === 404 || res.status === 405) {
          setApiUnavailable(true);
        } else {
          setLoadError(
            locale === "bn"
              ? "ক্যাম্পেইন লোড করা যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।"
              : "Could not load campaigns right now. Please try again shortly."
          );
        }
        setCampaigns([]);
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      const rawList =
        typeof data === "object" &&
        data !== null &&
        Array.isArray((data as { campaigns?: unknown }).campaigns)
          ? ((data as { campaigns: unknown[] }).campaigns)
          : [];
      setCampaigns(
        rawList
          .map(normalizeCampaign)
          .filter((campaign): campaign is AdCampaign => campaign !== null)
      );
    } catch {
      setCampaigns([]);
      setLoadError(
        locale === "bn"
          ? "বিজ্ঞাপন সেবার সাথে সংযোগ করা যায়নি। পরে আবার চেষ্টা করুন।"
          : "Could not reach the ad service. Please try again shortly."
      );
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const kpis = useMemo(() => {
    const activeCampaigns = campaigns.filter(
      (campaign) => campaign.status === "active"
    ).length;
    const totalBudgetPaisa = campaigns.reduce(
      (sum, campaign) => sum + campaign.totalBudgetPaisa,
      0
    );
    const spendPaisa = campaigns.reduce(
      (sum, campaign) => sum + campaign.spendPaisa,
      0
    );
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
      activeCampaigns,
      totalBudgetPaisa,
      spendPaisa,
      impressions,
      clicks,
      conversions,
      ctr,
    };
  }, [campaigns]);

  const trendSeries = useMemo(
    () => buildCampaignTrendSeries(campaigns, locale),
    [campaigns, locale]
  );

  const trendChartData = useMemo(
    () =>
      trendSeries.map((point) => ({
        label: point.label,
        value:
          trendMetric === "impressions"
            ? point.impressions
            : trendMetric === "clicks"
              ? point.clicks
              : point.spendPaisa,
      })),
    [trendSeries, trendMetric]
  );

  const trendMetricLabel =
    trendMetric === "impressions"
      ? tx("Impressions", "ইমপ্রেশন")
      : trendMetric === "clicks"
        ? tx("Clicks", "ক্লিক")
        : tx("Spend", "ব্যয়");

  const trendValueFormatter = (value: number): string =>
    trendMetric === "spend"
      ? formatPaisaToBdt(value, locale)
      : formatCount(value, locale);

  const campaignBudgetComparison = useMemo(
    () =>
      campaigns.map((campaign) => ({
        label: campaign.title,
        values: [campaign.totalBudgetPaisa, campaign.spendPaisa],
      })),
    [campaigns]
  );

  const placementSpendSlices = useMemo(() => {
    const tones = ["primary", "accent", "success", "warning"] as const;
    const totals = new Map<Placement, number>();
    for (const campaign of campaigns) {
      totals.set(
        campaign.placement,
        (totals.get(campaign.placement) ?? 0) + campaign.spendPaisa
      );
    }
    return PLACEMENTS.map((placement, index) => ({
      key: placement,
      label: PLACEMENT_LABELS[locale][placement],
      value: totals.get(placement) ?? 0,
      tone: tones[index] ?? "primary",
    }));
  }, [campaigns, locale]);

  const funnelSteps = [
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
      label: tx("Active Campaigns", "সক্রিয় ক্যাম্পেইন"),
      value: formatCount(kpis.activeCampaigns, locale),
      icon: Megaphone,
    },
    {
      label: tx("Total Budget", "মোট বাজেট"),
      value: formatPaisaToBdt(kpis.totalBudgetPaisa, locale),
      icon: Wallet,
    },
    {
      label: tx("Spend", "ব্যয়"),
      value: formatPaisaToBdt(kpis.spendPaisa, locale),
      icon: Coins,
    },
    {
      label: tx("Impressions", "ইমপ্রেশন"),
      value: formatCount(kpis.impressions, locale),
      icon: Eye,
    },
    {
      label: tx("Clicks", "ক্লিক"),
      value: formatCount(kpis.clicks, locale),
      icon: MousePointerClick,
    },
    {
      label: tx("CTR", "সিটিআর"),
      value: `${kpis.ctr.toFixed(2)}%`,
      icon: TrendingUp,
    },
  ];

  function handleLaunchNewAd() {
    launchSectionRef.current?.scrollIntoView?.({
      behavior: "smooth",
      block: "start",
    });
    const firstField = launchFormRef.current?.querySelector<HTMLElement>(
      "select, input, textarea"
    );
    firstField?.focus({ preventScroll: true });
  }

  async function handleLaunch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setSuccessMsg(null);
    setActionError(null);

    const trimmedProductId = productId.trim();
    const trimmedTitle = title.trim();
    const bidPaisa = Math.round(Number(bidCpc) * 100);
    const dailyPaisa = Math.round(Number(dailyBudget) * 100);
    const totalPaisa = Math.round(Number(totalBudget) * 100);

    if (
      !/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
        trimmedProductId
      )
    ) {
      setFormError(
        products.length > 0
          ? tx(
              "Select a product to promote.",
              "বিজ্ঞাপন দেওয়ার জন্য একটি প্রোডাক্ট নির্বাচন করুন।"
            )
          : tx(
              "Enter a valid product UUID to promote.",
              "বিজ্ঞাপন দেওয়ার জন্য একটি বৈধ প্রোডাক্ট UUID লিখুন।"
            )
      );
      return;
    }
    if (trimmedTitle.length < 2 || trimmedTitle.length > 120) {
      setFormError(
        tx(
          "Campaign title must be between 2 and 120 characters.",
          "ক্যাম্পেইনের শিরোনাম ২ থেকে ১২০ অক্ষরের মধ্যে হতে হবে।"
        )
      );
      return;
    }
    if (!Number.isFinite(bidPaisa) || bidPaisa < 100) {
      setFormError(
        tx("Minimum CPC bid is ৳1.", "সর্বনিম্ন সিপিসি বিড ৳১।")
      );
      return;
    }
    if (bidPaisa > 100_000_000) {
      setFormError(
        tx("Maximum CPC bid is ৳1,000,000.", "সর্বোচ্চ সিপিসি বিড ৳১০,০০,০০০।")
      );
      return;
    }
    if (!Number.isFinite(dailyPaisa) || dailyPaisa < 10_000) {
      setFormError(
        tx("Minimum daily budget is ৳100.", "সর্বনিম্ন দৈনিক বাজেট ৳১০০।")
      );
      return;
    }
    if (dailyPaisa > 50_000_000) {
      setFormError(
        tx(
          "Maximum daily budget is ৳500,000.",
          "সর্বোচ্চ দৈনিক বাজেট ৳৫,০০,০০০।"
        )
      );
      return;
    }
    if (!Number.isFinite(totalPaisa) || totalPaisa < dailyPaisa) {
      setFormError(
        tx(
          "Total budget must be at least the daily budget.",
          "মোট বাজেট অবশ্যই দৈনিক বাজেটের সমান বা বেশি হতে হবে।"
        )
      );
      return;
    }
    if (totalPaisa > 50_000_000) {
      setFormError(
        tx(
          "Maximum total budget is ৳500,000.",
          "সর্বোচ্চ মোট বাজেট ৳৫,০০,০০০।"
        )
      );
      return;
    }

    const payload = {
      productId: trimmedProductId,
      title: trimmedTitle,
      placement,
      bidCpcPaisa: bidPaisa,
      dailyBudgetPaisa: dailyPaisa,
      totalBudgetPaisa: totalPaisa,
    };

    setSubmitting(true);
    try {
      const res = await fetch("/api/ads/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data: unknown = await res.json().catch(() => null);

      if (res.status === 401) {
        setAuthRequired(true);
        setFormError(
          tx(
            "Please sign in as an advertiser before launching a campaign.",
            "ক্যাম্পেইন চালু করার আগে বিজ্ঞাপনদাতা হিসেবে সাইন ইন করুন।"
          )
        );
        return;
      }
      if (!res.ok) {
        if (res.status === 404 || res.status === 405) {
          setApiUnavailable(true);
        }
        setFormError(
          extractErrorTitle(data) ??
            tx(
              "Could not launch the campaign. Please try again.",
              "ক্যাম্পেইন চালু করা যায়নি। আবার চেষ্টা করুন।"
            )
        );
        return;
      }

      const createdRaw =
        typeof data === "object" && data !== null
          ? (data as { campaign?: unknown }).campaign
          : undefined;
      const created = normalizeCampaign(createdRaw);
      if (created) {
        setCampaigns((prev) => [created, ...prev]);
      } else {
        await loadCampaigns();
      }
      setSuccessMsg(
        tx(
          "Campaign submitted for moderation. It will go live once approved.",
          "ক্যাম্পেইন মডারেশনে জমা হয়েছে। অনুমোদনের পর লাইভ হবে।"
        )
      );
      setProductId("");
      setTitle("");
    } catch {
      setFormError(
        tx(
          "Network error while launching the campaign. Please try again.",
          "ক্যাম্পেইন চালু করতে নেটওয়ার্ক ত্রুটি হয়েছে। আবার চেষ্টা করুন।"
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleCampaignStatus(campaign: AdCampaign) {
    if (actionId) return;
    const nextStatus: "active" | "paused" =
      campaign.status === "active" ? "paused" : "active";
    setActionId(campaign.id);
    setActionError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(
        `/api/ads/campaigns/${encodeURIComponent(campaign.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const data: unknown = await res.json().catch(() => null);
      if (res.status === 401) {
        setAuthRequired(true);
        setActionError(
          tx(
            "Your session expired. Sign in again to manage campaigns.",
            "আপনার সেশন শেষ হয়েছে। ক্যাম্পেইন পরিচালনা করতে আবার সাইন ইন করুন।"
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
              "Could not update the campaign status.",
              "ক্যাম্পেইনের অবস্থা পরিবর্তন করা যায়নি।"
            )
        );
        return;
      }
      const updatedRaw =
        typeof data === "object" && data !== null
          ? (data as { campaign?: unknown }).campaign
          : undefined;
      const updated = normalizeCampaign(updatedRaw);
      setCampaigns((prev) =>
        prev.map((row) =>
          row.id === campaign.id
            ? updated
              ? { ...row, ...updated }
              : { ...row, status: nextStatus }
            : row
        )
      );
      setSuccessMsg(
        nextStatus === "paused"
          ? tx("Campaign paused.", "ক্যাম্পেইন স্থগিত করা হয়েছে।")
          : tx("Campaign resumed.", "ক্যাম্পেইন আবার চালু হয়েছে।")
      );
    } catch {
      setActionError(
        tx(
          "Network error while updating the campaign.",
          "ক্যাম্পেইন আপডেট করতে নেটওয়ার্ক ত্রুটি হয়েছে।"
        )
      );
    } finally {
      setActionId(null);
    }
  }

  return (
    <main className="haat-stagger mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PortalOptionsNav role="advertiser" locale={locale} activeKey="campaigns" />
      <section className="haat-card-elevated relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent via-marigold to-primary"
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {tx("Haat Ad Market · Sponsored Listings", "হাট অ্যাড মার্কেট · স্পনসরড লিস্টিং")}
            </p>
            <h1 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {tx("Advertiser & Seller Ad Dashboard", "বিজ্ঞাপনদাতা ও বিক্রেতা বিজ্ঞাপন ড্যাশবোর্ড")}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {tx(
                "Launch CPC Sponsored Listings across Homepage Hero, Shop Top, Search Sponsored, and Product Page placements. Every campaign is quality-ranked and manually moderated before going live.",
                "হোমপেজ হিরো, শপ টপ, সার্চ স্পনসরড ও প্রোডাক্ট পেজ প্লেসমেন্টে সিপিসি স্পনসরড লিস্টিং চালু করুন। প্রতিটি ক্যাম্পেইন কোয়ালিটি-র‍্যাঙ্কড এবং লাইভ হওয়ার আগে মডারেশন করা হয়।"
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-surface-warm px-3 py-1 text-[11px] font-medium text-ink">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {tx("GSP auction · quality score", "জিএসপি নিলাম · কোয়ালিটি স্কোর")}
            </span>
            <button
              type="button"
              onClick={handleLaunchNewAd}
              className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-fg hover:bg-primary-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {tx("Launch New Ad", "নতুন বিজ্ঞাপন চালু করুন")}
            </button>
          </div>
        </div>
      </section>

      <nav
        aria-label={tx("Dashboard navigation", "ড্যাশবোর্ড নেভিগেশন")}
        className="haat-card-elevated mt-4 flex flex-wrap items-center gap-1 rounded-xl p-1.5"
      >
        <Link
          href="/seller"
          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
        >
          <Store className="h-3.5 w-3.5" aria-hidden="true" />
          {tx("Seller Panel", "বিক্রেতা প্যানেল")}
        </Link>
        <Link
          href="/ads"
          aria-current="page"
          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-fg"
        >
          <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
          {tx("Run & Manage Ads", "বিজ্ঞাপন চালান ও পরিচালনা")}
        </Link>
        {canModerateAds && (
          <Link
            href="/ads/admin"
            className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {tx("Ad Moderation", "বিজ্ঞাপন মডারেশন")}
          </Link>
        )}
      </nav>

      {authRequired && (
        <div
          role="status"
          className="haat-toast mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-ink"
        >
          <span className="inline-flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            {tx(
              "Sign in with an approved seller or advertiser account to load and launch campaigns.",
              "ক্যাম্পেইন লোড ও চালু করতে অনুমোদিত বিক্রেতা বা বিজ্ঞাপনদাতা অ্যাকাউন্টে সাইন ইন করুন।"
            )}
          </span>
          <Link
            href="/login/advertiser"
            className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-fg hover:bg-primary-hover"
          >
            {tx("Sign in as advertiser", "বিজ্ঞাপনদাতা হিসেবে সাইন ইন")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {apiUnavailable && (
        <div
          role="status"
          className="haat-toast mt-5 flex items-start gap-2 rounded-xl border border-border bg-surface-warm/70 px-4 py-3 text-sm text-ink-muted"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          {tx(
            "The ads API is not connected in this environment yet. The dashboard is showing a safe empty state until /api/ads/* is deployed.",
            "এই পরিবেশে অ্যাডস এপিআই এখনো সংযুক্ত নয়। /api/ads/* চালু না হওয়া পর্যন্ত ড্যাশবোর্ড নিরাপদ খালি অবস্থা দেখাচ্ছে।"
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

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section
          id="new-campaign"
          ref={launchSectionRef}
          aria-labelledby="launch-campaign-heading"
          className="haat-card-elevated scroll-mt-24 rounded-2xl p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Rocket className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="launch-campaign-heading"
                className="font-display text-xl font-medium text-ink"
              >
                {tx("Launch Campaign", "ক্যাম্পেইন চালু করুন")}
              </h2>
              <p className="text-xs text-ink-muted">
                {tx(
                  "CPC bids are billed in BDT (৳). New campaigns start pending approval.",
                  "সিপিসি বিড বাংলাদেশি টাকায় (৳) বিল হয়। নতুন ক্যাম্পেইন অনুমোদনের অপেক্ষায় থাকে।"
                )}
              </p>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="haat-toast mt-4 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {formError}
            </div>
          )}

          <form
            ref={launchFormRef}
            onSubmit={handleLaunch}
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="ad-product-id"
                className="block text-xs font-semibold text-ink"
              >
                {products.length > 0
                  ? tx("Select product", "প্রোডাক্ট নির্বাচন করুন")
                  : tx("Product ID (UUID)", "প্রোডাক্ট আইডি (UUID)")}
              </label>
              {products.length > 0 ? (
                <select
                  id="ad-product-id"
                  required
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="haat-field mt-1.5 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink"
                >
                  <option value="">
                    {tx("Choose a product…", "একটি প্রোডাক্ট বেছে নিন…")}
                  </option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {`${locale === "bn" ? product.titleBn : product.titleEn} — ${formatPaisaToBdt(product.pricePaisa, locale)}`}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="ad-product-id"
                  type="text"
                  required
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  placeholder="91111111-1111-4111-8111-111111111111"
                  className="haat-field mt-1.5 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink placeholder:text-ink-muted/60"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="ad-campaign-title"
                className="block text-xs font-semibold text-ink"
              >
                {tx("Campaign title", "ক্যাম্পেইনের শিরোনাম")}
              </label>
              <input
                id="ad-campaign-title"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tx(
                  "Eid Jamdani Collection",
                  "ঈদ জামদানি কালেকশন"
                )}
                className="haat-field mt-1.5 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink placeholder:text-ink-muted/60"
              />
            </div>

            <div>
              <label
                htmlFor="ad-placement"
                className="block text-xs font-semibold text-ink"
              >
                {tx("Placement", "প্লেসমেন্ট")}
              </label>
              <select
                id="ad-placement"
                value={placement}
                onChange={(e) => {
                  if (isPlacement(e.target.value)) setPlacement(e.target.value);
                }}
                className="haat-field mt-1.5 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink"
              >
                {PLACEMENTS.map((option) => (
                  <option key={option} value={option}>
                    {PLACEMENT_LABELS[locale][option]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="ad-bid-cpc"
                  className="block text-xs font-semibold text-ink"
                >
                  {tx("Max CPC (৳)", "সর্বোচ্চ সিপিসি (৳)")}
                </label>
                <input
                  id="ad-bid-cpc"
                  type="number"
                  min={1}
                  step={0.5}
                  required
                  value={bidCpc}
                  onChange={(e) => setBidCpc(e.target.value)}
                  className="haat-field tabular-price mt-1.5 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="ad-daily-budget"
                  className="block text-xs font-semibold text-ink"
                >
                  {tx("Daily budget (৳)", "দৈনিক বাজেট (৳)")}
                </label>
                <input
                  id="ad-daily-budget"
                  type="number"
                  min={100}
                  step={50}
                  required
                  value={dailyBudget}
                  onChange={(e) => setDailyBudget(e.target.value)}
                  className="haat-field tabular-price mt-1.5 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="ad-total-budget"
                  className="block text-xs font-semibold text-ink"
                >
                  {tx("Total budget (৳)", "মোট বাজেট (৳)")}
                </label>
                <input
                  id="ad-total-budget"
                  type="number"
                  min={100}
                  step={100}
                  required
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(e.target.value)}
                  className="haat-field tabular-price mt-1.5 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="haat-press inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {tx("Submitting…", "জমা হচ্ছে…")}
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {tx("Launch Campaign", "ক্যাম্পেইন চালু করুন")}
                </>
              )}
            </button>
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-muted">
              <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              {tx(
                "Clearing CPC is set by the next-best ad rank, never above your max bid. Daily budgets reset at midnight Asia/Dhaka.",
                "ক্লিয়ারিং সিপিসি পরবর্তী সেরা অ্যাড র‍্যাঙ্ক দ্বারা নির্ধারিত হয়, আপনার সর্বোচ্চ বিডের বেশি নয়। দৈনিক বাজেট এশিয়া/ঢাকা মধ্যরাতে রিসেট হয়।"
              )}
            </p>
          </form>
        </section>

        <section
          aria-labelledby="campaign-table-heading"
          className="haat-card-elevated rounded-2xl p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="campaign-table-heading"
                className="font-display text-xl font-medium text-ink"
              >
                {tx("Your Campaigns", "আপনার ক্যাম্পেইন")}
              </h2>
              <p className="text-xs text-ink-muted">
                {tx(
                  "Pause or resume live campaigns at any time. Rejected campaigns show the moderator's reason.",
                  "লাইভ ক্যাম্পেইন যেকোনো সময় স্থগিত বা পুনরায় চালু করুন। প্রত্যাখ্যাত ক্যাম্পেইনে মডারেটরের কারণ দেখা যায়।"
                )}
              </p>
            </div>
            <span className="rounded-full border border-border bg-surface-warm px-2.5 py-1 text-[11px] font-medium text-ink-muted">
              {formatCount(campaigns.length, locale)}{" "}
              {tx(campaigns.length === 1 ? "campaign" : "campaigns", "ক্যাম্পেইন")}
            </span>
          </div>

          {loading ? (
            <div
              role="status"
              className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-border bg-surface-warm/50 px-4 py-10 text-sm text-ink-muted"
            >
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {tx("Loading campaigns…", "ক্যাম্পেইন লোড হচ্ছে…")}
            </div>
          ) : campaigns.length === 0 ? (
            <div className="mt-6 rounded-xl border border-border bg-surface-warm/50 p-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface text-accent">
                <Megaphone className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3 font-display text-lg font-medium text-ink">
                {tx("No campaigns yet", "এখনো কোনো ক্যাম্পেইন নেই")}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">
                {tx(
                  "Use the Launch Campaign form to submit your first Sponsored Listing for moderation.",
                  "আপনার প্রথম স্পনসরড লিস্টিং মডারেশনে জমা দিতে ক্যাম্পেইন চালু করার ফর্মটি ব্যবহার করুন।"
                )}
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-xl border border-border">
              <table className="min-w-full divide-y divide-border text-left">
                <caption className="sr-only">
                  {tx("Ad campaigns and performance", "বিজ্ঞাপন ক্যাম্পেইন ও পারফরম্যান্স")}
                </caption>
                <thead className="bg-surface-warm">
                  <tr>
                    {[
                      tx("Campaign", "ক্যাম্পেইন"),
                      tx("Status", "অবস্থা"),
                      tx("Max CPC", "সর্বোচ্চ সিপিসি"),
                      tx("Budget (daily / total)", "বাজেট (দৈনিক / মোট)"),
                      tx("Spend", "ব্যয়"),
                      tx("Impr.", "ইমপ্রে."),
                      tx("Clicks", "ক্লিক"),
                      tx("CTR", "সিটিআর"),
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
                    const ctr =
                      campaign.impressions > 0
                        ? (campaign.clicks / campaign.impressions) * 100
                        : 0;
                    const isBusy = actionId === campaign.id;
                    const canToggle =
                      campaign.status === "active" ||
                      campaign.status === "paused";
                    return (
                      <tr key={campaign.id} className="align-top">
                        <td className="px-3 py-3">
                          <p className="text-sm font-semibold text-ink">
                            {campaign.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {PLACEMENT_LABELS[locale][campaign.placement]}
                          </p>
                          {campaign.status === "rejected" &&
                            campaign.rejectionReason && (
                              <p className="mt-1 max-w-[220px] text-[11px] text-danger">
                                {tx("Reason:", "কারণ:")} {campaign.rejectionReason}
                              </p>
                            )}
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
                        <td className="tabular-price whitespace-nowrap px-3 py-3 text-sm text-ink">
                          {formatPaisaToBdt(campaign.bidCpcPaisa, locale)}
                        </td>
                        <td className="tabular-price whitespace-nowrap px-3 py-3 text-xs text-ink-muted">
                          <span className="block text-ink">
                            {formatPaisaToBdt(campaign.dailyBudgetPaisa, locale)}
                          </span>
                          {formatPaisaToBdt(campaign.totalBudgetPaisa, locale)}
                        </td>
                        <td className="tabular-price whitespace-nowrap px-3 py-3 text-sm font-medium text-ink">
                          {formatPaisaToBdt(campaign.spendPaisa, locale)}
                        </td>
                        <td className="tabular-price whitespace-nowrap px-3 py-3 text-sm text-ink-muted">
                          {formatCount(campaign.impressions, locale)}
                        </td>
                        <td className="tabular-price whitespace-nowrap px-3 py-3 text-sm text-ink-muted">
                          {formatCount(campaign.clicks, locale)}
                        </td>
                        <td className="tabular-price whitespace-nowrap px-3 py-3 text-sm text-ink-muted">
                          {ctr.toFixed(2)}%
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          {canToggle ? (
                            <button
                              type="button"
                              disabled={Boolean(actionId)}
                              onClick={() => void toggleCampaignStatus(campaign)}
                              className="haat-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : campaign.status === "active" ? (
                                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {campaign.status === "active"
                                ? tx("Pause", "স্থগিত")
                                : tx("Resume", "চালু")}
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
          )}
        </section>
      </div>

      <section aria-label={tx("Campaign KPIs", "ক্যাম্পেইন কেপিআই")} className="mt-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.label}
                className="haat-card-elevated rounded-xl p-3"
              >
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
              </article>
            );
          })}
        </div>
      </section>

      <section
        id="analytics"
        aria-labelledby="ad-performance-analytics-heading"
        className="haat-section-band mt-8 rounded-2xl border border-border-strong p-5 sm:p-6"
      >
        <div className="haat-section-header">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            {tx("Ad Performance Analytics", "বিজ্ঞাপন পারফরম্যান্স অ্যানালিটিক্স")}
          </p>
          <h2
            id="ad-performance-analytics-heading"
            className="mt-2 font-display text-2xl font-medium text-ink"
          >
            {tx("Analyze your campaigns at a glance", "এক নজরে ক্যাম্পেইন বিশ্লেষণ করুন")}
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-ink-muted">
            {tx(
              "Trend, budget pacing, placement share, and conversion funnel derived from your live campaign totals.",
              "আপনার লাইভ ক্যাম্পেইনের সামগ্রিক তথ্য থেকে ট্রেন্ড, বাজেট গতি, প্লেসমেন্ট শেয়ার ও কনভার্সন ফানেল দেখুন।"
            )}
          </p>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-12">
          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-medium text-ink">
                  {tx("7-Day Performance Trend", "৭ দিনের পারফরম্যান্স ট্রেন্ড")}
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {tx(
                    "Daily distribution derived from your aggregate campaign metrics.",
                    "আপনার সামগ্রিক ক্যাম্পেইন মেট্রিক থেকে নির্ণীত দৈনিক বণ্টন।"
                  )}
                </p>
              </div>
              <div
                role="group"
                aria-label={tx("Select trend metric", "ট্রেন্ড মেট্রিক নির্বাচন করুন")}
                className="inline-flex rounded-full border border-border bg-surface p-0.5"
              >
                {(
                  [
                    { key: "impressions", label: tx("Impressions", "ইমপ্রেশন") },
                    { key: "clicks", label: tx("Clicks", "ক্লিক") },
                    { key: "spend", label: tx("Spend", "ব্যয়") },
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
              data={trendChartData}
              metricLabel={trendMetricLabel}
              locale={locale}
              formatValue={trendValueFormatter}
              emptyMessage={tx(
                "No campaign activity to chart yet. Launch a campaign to see your 7-day trend.",
                "চার্ট করার মতো ক্যাম্পেইন কার্যক্রম এখনো নেই। ৭ দিনের ট্রেন্ড দেখতে একটি ক্যাম্পেইন চালু করুন।"
              )}
              ariaLabel={tx(
                `7-day ${trendMetricLabel} trend`,
                `৭ দিনের ${trendMetricLabel} ট্রেন্ড`
              )}
              className="mt-4"
            />
          </article>

          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-5">
            <h3 className="font-display text-lg font-medium text-ink">
              {tx("Budget vs Spend by Campaign", "ক্যাম্পেইন অনুযায়ী বাজেট বনাম ব্যয়")}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {tx(
                "Compare total budget against billed CPC spend for each campaign.",
                "প্রতিটি ক্যাম্পেইনের মোট বাজেটের সাথে বিলকৃত সিপিসি ব্যয় তুলনা করুন।"
              )}
            </p>
            <ComparisonBarChart
              className="mt-4"
              items={campaignBudgetComparison}
              series={[
                {
                  key: "budget",
                  label: tx("Total budget", "মোট বাজেট"),
                  tone: "accent",
                },
                { key: "spend", label: tx("Spend", "ব্যয়"), tone: "primary" },
              ]}
              locale={locale}
              orientation="horizontal"
              formatValue={(value) => formatPaisaToBdt(value, locale)}
              ariaLabel={tx(
                "Budget versus spend by campaign",
                "ক্যাম্পেইন অনুযায়ী বাজেট বনাম ব্যয়"
              )}
              emptyMessage={tx(
                "No campaigns yet. Launch a campaign to compare budget and spend.",
                "এখনো কোনো ক্যাম্পেইন নেই। বাজেট ও ব্যয় তুলনা করতে একটি ক্যাম্পেইন চালু করুন।"
              )}
            />
          </article>

          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-5">
            <h3 className="font-display text-lg font-medium text-ink">
              {tx("Placement Spend Share", "প্লেসমেন্ট ব্যয়ের অংশ")}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {tx(
                "Where your ad budget is being spent across the four sponsored surfaces.",
                "চারটি স্পনসরড সারফেসে আপনার বিজ্ঞাপন বাজেট কোথায় ব্যয় হচ্ছে।"
              )}
            </p>
            <PlacementDonutChart
              className="mt-4"
              slices={placementSpendSlices}
              locale={locale}
              formatValue={(value) => formatPaisaToBdt(value, locale)}
              centerCaption={tx("Total spend", "মোট ব্যয়")}
              ariaLabel={tx(
                "Placement spend share donut chart",
                "প্লেসমেন্ট ব্যয়ের অংশ ডোনাট চার্ট"
              )}
              emptyMessage={tx(
                "No placement spend yet. Spend will appear once campaigns start serving.",
                "এখনো কোনো প্লেসমেন্ট ব্যয় নেই। ক্যাম্পেইন চালু হলে ব্যয় দেখা যাবে।"
              )}
            />
          </article>

          <article className="haat-card-elevated rounded-xl p-5 lg:col-span-7">
            <h3 className="font-display text-lg font-medium text-ink">
              {tx("Conversion Funnel", "কনভার্সন ফানেল")}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {tx(
                "Impressions to clicks to conversions with step drop-off, CTR, and CVR.",
                "ইমপ্রেশন থেকে ক্লিক থেকে কনভার্সন — ধাপভিত্তিক ড্রপ-অফ, সিটিআর ও সিভিআরসহ।"
              )}
            </p>
            <ConversionFunnelChart
              className="mt-4"
              steps={funnelSteps}
              locale={locale}
              formatValue={(value) => formatCount(value, locale)}
              ariaLabel={tx(
                "Ad conversion funnel: impressions, clicks, conversions",
                "বিজ্ঞাপন কনভার্সন ফানেল: ইমপ্রেশন, ক্লিক, কনভার্সন"
              )}
              emptyMessage={tx(
                "No funnel activity yet. Impressions and clicks will populate this funnel automatically.",
                "এখনো কোনো ফানেল কার্যক্রম নেই। ইমপ্রেশন ও ক্লিক স্বয়ংক্রিয়ভাবে এই ফানেলে যুক্ত হবে।"
              )}
            />
          </article>
        </div>
      </section>

    </main>
  );
}
