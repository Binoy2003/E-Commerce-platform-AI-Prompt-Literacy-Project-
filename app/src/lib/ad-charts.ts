/**
 * Pure, deterministic ad analytics helpers shared by dashboard chart
 * components and unit tests. No React or DOM dependencies.
 */

export type AdChartLocale = "en" | "bn";

export interface AdTrendCampaignInput {
  impressions?: number;
  clicks?: number;
  conversions?: number;
  spentPaisa?: number;
  spendPaisa?: number;
}

export interface CampaignTrendPoint {
  /** ISO date (YYYY-MM-DD) for the day. */
  date: string;
  /** Localized short weekday label (e.g. Sat / শনি). */
  label: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spendPaisa: number;
}

const TREND_DAY_BASIS_POINTS = [8, 11, 13, 15, 17, 18, 18] as const;
const TREND_DAY_COUNT = TREND_DAY_BASIS_POINTS.length;

function safeNonNegative(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : 0;
}

function roundTotal(value: number): number {
  return Math.max(0, Math.round(value));
}

/**
 * Distributes an integer total across the 7-day weight pattern with exact
 * integer conservation (largest-remainder method). Deterministic and
 * non-negative for every output point.
 */
function distributeAcrossDays(total: number): number[] {
  if (total <= 0) {
    return TREND_DAY_BASIS_POINTS.map(() => 0);
  }

  const rawShares = TREND_DAY_BASIS_POINTS.map((basisPoints) => {
    const raw = (total * basisPoints) / 100;
    return {
      floor: Math.floor(raw),
      fraction: raw - Math.floor(raw),
    };
  });

  const floors = rawShares.map((share) => share.floor);
  const allocated = floors.reduce((sum, value) => sum + value, 0);
  let remainder = total - allocated;

  // Give remaining units to the largest fractional parts. Tie-break with the
  // later day so the result is stable and deterministic.
  const order = rawShares
    .map((share, index) => ({ index, fraction: share.fraction }))
    .sort((a, b) =>
      b.fraction === a.fraction ? b.index - a.index : b.fraction - a.fraction
    );

  for (const entry of order) {
    if (remainder <= 0) break;
    floors[entry.index] = (floors[entry.index] ?? 0) + 1;
    remainder -= 1;
  }

  return floors;
}

function buildLastSevenDayLabels(
  locale: AdChartLocale,
  referenceDate: Date
): Array<{ date: string; label: string }> {
  const safeReference = Number.isNaN(referenceDate.getTime())
    ? new Date()
    : referenceDate;
  const baseUtc = Date.UTC(
    safeReference.getUTCFullYear(),
    safeReference.getUTCMonth(),
    safeReference.getUTCDate()
  );
  const formatter = new Intl.DateTimeFormat(
    locale === "bn" ? "bn-BD" : "en-US",
    { weekday: "short", timeZone: "UTC" }
  );

  return Array.from({ length: TREND_DAY_COUNT }, (_, index) => {
    const dayOffset = index - (TREND_DAY_COUNT - 1);
    const day = new Date(baseUtc + dayOffset * 86_400_000);
    return {
      date: day.toISOString().slice(0, 10),
      label: formatter.format(day),
    };
  });
}

/**
 * Builds a clean 7-day trend series from real aggregate campaign metrics.
 * The aggregate totals are distributed deterministically across the last 7
 * days with increasing weight toward recent days, conserving exact totals.
 * Empty campaigns produce seven zero-valued points so callers can render a
 * clear empty state.
 */
export function buildCampaignTrendSeries(
  campaigns: readonly AdTrendCampaignInput[],
  locale: AdChartLocale,
  referenceDate: Date = new Date()
): CampaignTrendPoint[] {
  let impressions = 0;
  let clicks = 0;
  let conversions = 0;
  let spendPaisa = 0;

  for (const campaign of campaigns) {
    impressions += safeNonNegative(campaign.impressions);
    clicks += safeNonNegative(campaign.clicks);
    conversions += safeNonNegative(campaign.conversions);
    spendPaisa += safeNonNegative(
      campaign.spentPaisa ?? campaign.spendPaisa
    );
  }

  const impressionSeries = distributeAcrossDays(roundTotal(impressions));
  const clickSeries = distributeAcrossDays(roundTotal(clicks));
  const conversionSeries = distributeAcrossDays(roundTotal(conversions));
  const spendSeries = distributeAcrossDays(roundTotal(spendPaisa));
  const labels = buildLastSevenDayLabels(locale, referenceDate);

  return labels.map((day, index) => ({
    date: day.date,
    label: day.label,
    impressions: impressionSeries[index] ?? 0,
    clicks: clickSeries[index] ?? 0,
    conversions: conversionSeries[index] ?? 0,
    spendPaisa: spendSeries[index] ?? 0,
  }));
}
