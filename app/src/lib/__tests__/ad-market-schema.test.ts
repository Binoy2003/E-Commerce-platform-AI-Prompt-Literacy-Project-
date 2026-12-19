import { describe, expect, it } from "vitest";
import {
  AD_CAMPAIGN_STATUSES,
  AD_PLACEMENTS,
  MAX_BID_CPC_PAISA,
  MAX_DAILY_BUDGET_PAISA,
  MAX_TOTAL_BUDGET_PAISA,
  computeAdMetrics,
  createAdCampaignSchema,
  isAllowedSellerCampaignStatusTransition,
  moderateAdCampaignSchema,
  updateAdCampaignStatusSchema,
} from "../ad-market-schema";

const PRODUCT_ID = "91111111-1111-4111-8111-111111111111";
const CAMPAIGN_ID = "a1111111-1111-4111-8111-111111111111";

const validCampaign = {
  productId: PRODUCT_ID,
  title: "Eid Jamdani Saree Feature",
  placement: "home_hero" as const,
  bidCpcPaisa: 500,
  dailyBudgetPaisa: 50_000,
  totalBudgetPaisa: 250_000,
};

describe("AD_PLACEMENTS", () => {
  it("exposes the four supported storefront placements", () => {
    expect(AD_PLACEMENTS).toEqual([
      "home_hero",
      "shop_top",
      "search_sponsored",
      "pdp_related",
    ]);
  });
});

describe("createAdCampaignSchema", () => {
  it("accepts a valid campaign payload and trims title", () => {
    const parsed = createAdCampaignSchema.safeParse({
      ...validCampaign,
      title: "  Eid Saree Feature  ",
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.title).toBe("Eid Saree Feature");
  });

  it("accepts optional ISO start/end times when end is after start", () => {
    const parsed = createAdCampaignSchema.safeParse({
      ...validCampaign,
      startsAt: "2026-12-01T00:00:00.000Z",
      endsAt: "2026-12-31T23:59:59.000Z",
    });
    expect(parsed.success).toBe(true);
  });

  it("enforces the minimum bid CPC of 100 paisa", () => {
    expect(
      createAdCampaignSchema.safeParse({ ...validCampaign, bidCpcPaisa: 99 }).success
    ).toBe(false);
    expect(
      createAdCampaignSchema.safeParse({ ...validCampaign, bidCpcPaisa: 100 }).success
    ).toBe(true);
  });

  it("enforces minimum daily budget and total >= daily budget", () => {
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        dailyBudgetPaisa: 9_999,
      }).success
    ).toBe(false);

    const tooSmallTotal = createAdCampaignSchema.safeParse({
      ...validCampaign,
      dailyBudgetPaisa: 50_000,
      totalBudgetPaisa: 49_999,
    });
    expect(tooSmallTotal.success).toBe(false);
    if (!tooSmallTotal.success) {
      expect(tooSmallTotal.error.flatten().fieldErrors.totalBudgetPaisa).toBeDefined();
    }

    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        dailyBudgetPaisa: 50_000,
        totalBudgetPaisa: 50_000,
      }).success
    ).toBe(true);
  });

  it("rejects non-integer paisa amounts", () => {
    expect(
      createAdCampaignSchema.safeParse({ ...validCampaign, bidCpcPaisa: 100.5 }).success
    ).toBe(false);
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        dailyBudgetPaisa: 50_000.5,
      }).success
    ).toBe(false);
  });

  it("caps bid CPC, daily budget, and total budget to safe Postgres INTEGER values", () => {
    expect(MAX_BID_CPC_PAISA).toBe(100_000_000);
    expect(MAX_DAILY_BUDGET_PAISA).toBe(50_000_000);
    expect(MAX_TOTAL_BUDGET_PAISA).toBe(50_000_000);

    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        bidCpcPaisa: MAX_BID_CPC_PAISA,
        dailyBudgetPaisa: 50_000,
        totalBudgetPaisa: 50_000,
      }).success
    ).toBe(true);
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        bidCpcPaisa: MAX_BID_CPC_PAISA + 1,
      }).success
    ).toBe(false);

    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        dailyBudgetPaisa: MAX_DAILY_BUDGET_PAISA,
        totalBudgetPaisa: MAX_TOTAL_BUDGET_PAISA,
      }).success
    ).toBe(true);
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        dailyBudgetPaisa: MAX_DAILY_BUDGET_PAISA + 1,
      }).success
    ).toBe(false);

    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        dailyBudgetPaisa: 50_000,
        totalBudgetPaisa: MAX_TOTAL_BUDGET_PAISA + 1,
      }).success
    ).toBe(false);
  });

  it("rejects unknown placements and malformed product ids", () => {
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        placement: "sidebar",
      }).success
    ).toBe(false);
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        productId: "not-a-uuid",
      }).success
    ).toBe(false);
  });

  it("rejects end time not after start time", () => {
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        startsAt: "2026-12-01T00:00:00.000Z",
        endsAt: "2026-12-01T00:00:00.000Z",
      }).success
    ).toBe(false);
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        startsAt: "2026-12-02T00:00:00.000Z",
        endsAt: "2026-12-01T00:00:00.000Z",
      }).success
    ).toBe(false);
  });

  it("is strict and rejects unknown keys or missing fields", () => {
    expect(
      createAdCampaignSchema.safeParse({
        ...validCampaign,
        extra: "nope",
      }).success
    ).toBe(false);
    expect(
      createAdCampaignSchema.safeParse({
        productId: PRODUCT_ID,
        title: "Missing fields",
      }).success
    ).toBe(false);
    expect(createAdCampaignSchema.safeParse(null).success).toBe(false);
  });
});

describe("moderateAdCampaignSchema", () => {
  it.each(["approve", "pause", "resume"] as const)(
    "accepts %s without a reason",
    (action) => {
      expect(
        moderateAdCampaignSchema.safeParse({ campaignId: CAMPAIGN_ID, action }).success
      ).toBe(true);
    }
  );

  it("requires a reason when rejecting", () => {
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "reject",
      }).success
    ).toBe(false);
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "reject",
        reason: "   ",
      }).success
    ).toBe(false);
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "reject",
        reason: "Misleading claim in title",
      }).success
    ).toBe(true);
  });

  it("requires rejection reasons to be 5 to 300 characters", () => {
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "reject",
        reason: "abcd",
      }).success
    ).toBe(false);
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "reject",
        reason: "abcde",
      }).success
    ).toBe(true);
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "reject",
        reason: "x".repeat(300),
      }).success
    ).toBe(true);
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "reject",
        reason: "x".repeat(301),
      }).success
    ).toBe(false);
  });

  it("rejects unknown actions, bad ids, and extra fields", () => {
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "delete",
      }).success
    ).toBe(false);
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: "bad",
        action: "approve",
      }).success
    ).toBe(false);
    expect(
      moderateAdCampaignSchema.safeParse({
        campaignId: CAMPAIGN_ID,
        action: "approve",
        extra: true,
      }).success
    ).toBe(false);
  });
});

describe("updateAdCampaignStatusSchema", () => {
  it.each(["active", "paused"] as const)("accepts status %s", (status) => {
    const parsed = updateAdCampaignStatusSchema.safeParse({ status });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data).toEqual({ status });
  });

  it.each([
    "draft",
    "pending",
    "rejected",
    "completed",
    "ACTIVE",
    "",
  ])("rejects non-seller-controllable or malformed status %j", (status) => {
    expect(updateAdCampaignStatusSchema.safeParse({ status }).success).toBe(false);
  });

  it("requires status and rejects null, arrays, absent fields, and unknown keys", () => {
    expect(updateAdCampaignStatusSchema.safeParse({}).success).toBe(false);
    expect(updateAdCampaignStatusSchema.safeParse(null).success).toBe(false);
    expect(updateAdCampaignStatusSchema.safeParse([]).success).toBe(false);
    expect(
      updateAdCampaignStatusSchema.safeParse({ status: "paused", extra: true })
        .success
    ).toBe(false);
    expect(
      updateAdCampaignStatusSchema.safeParse({ status: "active", title: "Nope" })
        .success
    ).toBe(false);
  });
});

describe("isAllowedSellerCampaignStatusTransition", () => {
  it("allows only active -> paused and paused -> active", () => {
    expect(isAllowedSellerCampaignStatusTransition("active", "paused")).toBe(true);
    expect(isAllowedSellerCampaignStatusTransition("paused", "active")).toBe(true);
  });

  it.each([
    ["active", "active"],
    ["paused", "paused"],
    ["active", "pending"],
    ["active", "rejected"],
    ["active", "completed"],
    ["paused", "pending"],
    ["paused", "rejected"],
    ["paused", "completed"],
    ["pending", "active"],
    ["pending", "paused"],
    ["draft", "active"],
    ["draft", "paused"],
    ["rejected", "active"],
    ["rejected", "paused"],
    ["completed", "active"],
    ["completed", "paused"],
  ] as const)("rejects %s -> %s", (from, to) => {
    expect(isAllowedSellerCampaignStatusTransition(from, to)).toBe(false);
  });

  it("never allows self-transitions for any campaign status", () => {
    for (const status of AD_CAMPAIGN_STATUSES) {
      expect(isAllowedSellerCampaignStatusTransition(status, status)).toBe(false);
    }
  });

  it("allows exactly two pairs out of the full status matrix", () => {
    const allowed: string[] = [];
    for (const from of AD_CAMPAIGN_STATUSES) {
      for (const to of AD_CAMPAIGN_STATUSES) {
        if (isAllowedSellerCampaignStatusTransition(from, to)) {
          allowed.push(`${from}->${to}`);
        }
      }
    }
    expect(allowed).toEqual(["active->paused", "paused->active"]);
  });
});

describe("computeAdMetrics", () => {
  it("computes CTR, CPC, and ROAS estimate for healthy campaign data", () => {
    expect(
      computeAdMetrics({
        impressions: 1_000,
        clicks: 50,
        spentPaisa: 5_000,
        conversions: 5,
      })
    ).toEqual({
      ctrPercent: 5,
      cpcPaisa: 100,
      roasEstimate: 0.1,
    });
  });

  it("rounds CTR and ROAS to two decimals and CPC to integer paisa", () => {
    expect(
      computeAdMetrics({
        impressions: 3,
        clicks: 1,
        spentPaisa: 101,
        conversions: 1,
      })
    ).toEqual({
      ctrPercent: 33.33,
      cpcPaisa: 101,
      roasEstimate: 0.99,
    });
  });

  it("returns zeros on zero denominators and invalid inputs", () => {
    expect(
      computeAdMetrics({
        impressions: 0,
        clicks: 0,
        spentPaisa: 0,
        conversions: 0,
      })
    ).toEqual({ ctrPercent: 0, cpcPaisa: 0, roasEstimate: 0 });

    expect(
      computeAdMetrics({
        impressions: -100,
        clicks: Number.NaN,
        spentPaisa: Number.POSITIVE_INFINITY,
        conversions: -3,
      })
    ).toEqual({ ctrPercent: 0, cpcPaisa: 0, roasEstimate: 0 });
  });

  it("handles impressions with zero clicks without dividing by zero", () => {
    expect(
      computeAdMetrics({
        impressions: 500,
        clicks: 0,
        spentPaisa: 1_000,
        conversions: 0,
      })
    ).toEqual({ ctrPercent: 0, cpcPaisa: 0, roasEstimate: 0 });
  });
});
