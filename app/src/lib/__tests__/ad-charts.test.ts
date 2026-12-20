import { describe, expect, it } from "vitest";
import {
  buildCampaignTrendSeries,
  type AdTrendCampaignInput,
  type CampaignTrendPoint,
} from "../ad-charts";

const REFERENCE_DATE = new Date("2026-12-19T12:00:00.000Z");

function sumPoints(
  points: readonly CampaignTrendPoint[],
  key: "impressions" | "clicks" | "conversions" | "spendPaisa"
): number {
  return points.reduce((sum, point) => sum + point[key], 0);
}

describe("buildCampaignTrendSeries", () => {
  it("returns seven zero-valued points for an empty campaigns array", () => {
    const points = buildCampaignTrendSeries([], "en", REFERENCE_DATE);

    expect(points).toHaveLength(7);
    expect(points.map((point) => point.date)).toEqual([
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
    ]);
    for (const point of points) {
      expect(point.impressions).toBe(0);
      expect(point.clicks).toBe(0);
      expect(point.conversions).toBe(0);
      expect(point.spendPaisa).toBe(0);
      expect(point.label.length).toBeGreaterThan(0);
    }
  });

  it("conserves exact non-zero aggregate totals with non-negative integer points", () => {
    const campaigns: AdTrendCampaignInput[] = [
      {
        impressions: 12_347,
        clicks: 891,
        conversions: 57,
        spendPaisa: 234_500,
      },
      {
        impressions: 4_321,
        clicks: 210,
        conversions: 13,
        spendPaisa: 65_500,
      },
    ];

    const points = buildCampaignTrendSeries(
      campaigns,
      "en",
      REFERENCE_DATE
    );

    expect(points).toHaveLength(7);
    expect(sumPoints(points, "impressions")).toBe(16_668);
    expect(sumPoints(points, "clicks")).toBe(1_101);
    expect(sumPoints(points, "conversions")).toBe(70);
    expect(sumPoints(points, "spendPaisa")).toBe(300_000);

    for (const point of points) {
      for (const key of [
        "impressions",
        "clicks",
        "conversions",
        "spendPaisa",
      ] as const) {
        expect(Number.isInteger(point[key])).toBe(true);
        expect(point[key]).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("produces monotonic cumulative sums and non-decreasing totals when campaigns are added", () => {
    const baseline: AdTrendCampaignInput = {
      impressions: 5_000,
      clicks: 250,
      conversions: 20,
      spentPaisa: 100_000,
    };
    const extra: AdTrendCampaignInput = {
      impressions: 1_000,
      clicks: 50,
      conversions: 5,
      spendPaisa: 25_000,
    };

    const one = buildCampaignTrendSeries([baseline], "en", REFERENCE_DATE);
    const two = buildCampaignTrendSeries(
      [baseline, extra],
      "en",
      REFERENCE_DATE
    );

    for (const key of [
      "impressions",
      "clicks",
      "conversions",
      "spendPaisa",
    ] as const) {
      let running = 0;
      for (const point of one) {
        const next = running + point[key];
        expect(next).toBeGreaterThanOrEqual(running);
        running = next;
      }
      expect(sumPoints(two, key)).toBeGreaterThanOrEqual(
        sumPoints(one, key)
      );
    }
  });

  it("is deterministic for the same inputs and reference date", () => {
    const campaigns: AdTrendCampaignInput[] = [
      { impressions: 999, clicks: 45, conversions: 4, spendPaisa: 19_999 },
    ];

    expect(
      buildCampaignTrendSeries(campaigns, "en", REFERENCE_DATE)
    ).toEqual(buildCampaignTrendSeries(campaigns, "en", REFERENCE_DATE));
  });

  it("accepts the spendPaisa alias used by some dashboard clients", () => {
    const points = buildCampaignTrendSeries(
      [{ spendPaisa: 70_000, conversions: 7 }],
      "bn",
      REFERENCE_DATE
    );

    expect(sumPoints(points, "spendPaisa")).toBe(70_000);
    expect(sumPoints(points, "conversions")).toBe(7);
  });
});
