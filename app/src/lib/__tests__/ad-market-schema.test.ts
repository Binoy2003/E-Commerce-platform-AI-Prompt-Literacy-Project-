import { describe, expect, it } from "vitest";
import {
  AD_PLACEMENTS,
  computeAdMetrics,
  createAdCampaignSchema,
  moderateAdCampaignSchema,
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
