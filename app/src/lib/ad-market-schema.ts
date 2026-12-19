import { z } from "zod";

/**
 * Pure Ad Market validation schemas, placement manifest, and auction metric
 * helpers. Safe to import from both server route handlers and client
 * components (no Node-only, server-only, or database imports).
 */

export const AD_PLACEMENTS = [
  "home_hero",
  "shop_top",
  "search_sponsored",
  "pdp_related",
] as const;

export type AdPlacement = (typeof AD_PLACEMENTS)[number];

export const AD_CAMPAIGN_STATUSES = [
  "draft",
  "pending",
  "active",
  "paused",
  "rejected",
  "completed",
] as const;

export type AdCampaignStatus = (typeof AD_CAMPAIGN_STATUSES)[number];

export const AD_MODERATION_ACTIONS = [
  "approve",
  "reject",
  "pause",
  "resume",
] as const;

export type AdModerationAction = (typeof AD_MODERATION_ACTIONS)[number];

export const MAX_BID_CPC_PAISA = 100_000_000;
export const MAX_DAILY_BUDGET_PAISA = 50_000_000;
export const MAX_TOTAL_BUDGET_PAISA = 50_000_000;

const dateTimeStringSchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Must be a valid ISO date-time",
  });

export const createAdCampaignSchema = z
  .object({
    productId: z.string().uuid(),
    title: z.string().trim().min(2).max(120),
    placement: z.enum(AD_PLACEMENTS),
    bidCpcPaisa: z.number().int().min(100).max(MAX_BID_CPC_PAISA),
    dailyBudgetPaisa: z.number().int().min(10_000).max(MAX_DAILY_BUDGET_PAISA),
    totalBudgetPaisa: z.number().int().min(10_000).max(MAX_TOTAL_BUDGET_PAISA),
    startsAt: dateTimeStringSchema.optional(),
    endsAt: dateTimeStringSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.totalBudgetPaisa < data.dailyBudgetPaisa) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["totalBudgetPaisa"],
        message: "Total budget must be greater than or equal to daily budget",
      });
    }

    if (
      data.startsAt !== undefined &&
      data.endsAt !== undefined &&
      Date.parse(data.endsAt) <= Date.parse(data.startsAt)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endsAt"],
        message: "End time must be after start time",
      });
    }
  });

export type CreateAdCampaignInput = z.infer<typeof createAdCampaignSchema>;

export const moderateAdCampaignSchema = z
  .object({
    campaignId: z.string().uuid(),
    action: z.enum(AD_MODERATION_ACTIONS),
    reason: z.string().trim().min(5).max(300).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.action === "reject" && !data.reason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "A rejection reason is required",
      });
    }
  });

export type ModerateAdCampaignInput = z.infer<typeof moderateAdCampaignSchema>;

export const updateAdCampaignStatusSchema = z
  .object({
    status: z.enum(["active", "paused"]),
  })
  .strict();

export type UpdateAdCampaignStatusInput = z.infer<
  typeof updateAdCampaignStatusSchema
>;

/**
 * Sellers may only pause an active campaign or resume a paused campaign.
 * Approval, rejection, and completion remain moderation-only transitions.
 */
export function isAllowedSellerCampaignStatusTransition(
  from: AdCampaignStatus,
  to: AdCampaignStatus
): boolean {
  return (
    (from === "active" && to === "paused") ||
    (from === "paused" && to === "active")
  );
}

export interface AdMetricsInput {
  impressions: number;
  clicks: number;
  spentPaisa: number;
  conversions: number;
}

export interface AdMetrics {
  ctrPercent: number;
  cpcPaisa: number;
  roasEstimate: number;
}

function normalizeCount(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes derived campaign metrics with divide-by-zero safety.
 *
 * - ctrPercent = clicks / impressions * 100 (rounded to 2 decimals)
 * - cpcPaisa = spentPaisa / clicks (integer paisa)
 * - roasEstimate = paisa-normalized conversions-per-taka proxy
 *   ((conversions * 100) / spentPaisa), rounded to 2 decimals. Campaign
 *   counters do not track order revenue, so this is an estimate only.
 */
export function computeAdMetrics({
  impressions,
  clicks,
  spentPaisa,
  conversions,
}: AdMetricsInput): AdMetrics {
  const safeImpressions = normalizeCount(impressions);
  const safeClicks = normalizeCount(clicks);
  const safeSpent = Number.isFinite(spentPaisa) && spentPaisa > 0 ? spentPaisa : 0;
  const safeConversions = normalizeCount(conversions);

  const ctrPercent =
    safeImpressions > 0
      ? roundTwo((safeClicks / safeImpressions) * 100)
      : 0;

  const cpcPaisa =
    safeClicks > 0 ? Math.round(safeSpent / safeClicks) : 0;

  const roasEstimate =
    safeSpent > 0
      ? roundTwo((safeConversions * 100) / safeSpent)
      : 0;

  return { ctrPercent, cpcPaisa, roasEstimate };
}
