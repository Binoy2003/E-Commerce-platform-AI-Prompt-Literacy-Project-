import { describe, expect, it } from "vitest";
import {
  DHAKA_ROOM_PRESETS,
  ROOM_PLACEMENT_MAX,
  ROOM_PLACEMENT_MIN,
  ROOM_SCALE_MAX,
  ROOM_SCALE_MIN,
  clampRoomPlacement,
} from "../dhaka-room-presets";

describe("DHAKA_ROOM_PRESETS", () => {
  it("exports three curated Dhaka interior presets", () => {
    expect(DHAKA_ROOM_PRESETS).toHaveLength(3);
    expect(DHAKA_ROOM_PRESETS.map((preset) => preset.id)).toEqual([
      "dhanmondi-sunlit",
      "banani-minimal",
      "gulshan-study",
    ]);
  });

  it("provides distinct EN/BN names, lighting moods and CSS token tones", () => {
    const seenNamesEn = new Set<string>();
    const seenNamesBn = new Set<string>();
    const seenWalls = new Set<string>();

    for (const preset of DHAKA_ROOM_PRESETS) {
      expect(preset.nameEn.length).toBeGreaterThan(5);
      expect(preset.nameBn.length).toBeGreaterThan(5);
      expect(preset.lightingMoodEn.length).toBeGreaterThan(10);
      expect(preset.lightingMoodBn.length).toBeGreaterThan(10);
      expect(preset.wallToken).toMatch(/^--[a-z0-9-]+$/);
      expect(preset.floorToken).toMatch(/^--[a-z0-9-]+$/);
      expect(preset.accentToken).toMatch(/^--[a-z0-9-]+$/);
      expect(preset.recommendedScale.min).toBeGreaterThanOrEqual(
        ROOM_SCALE_MIN
      );
      expect(preset.recommendedScale.max).toBeLessThanOrEqual(ROOM_SCALE_MAX);
      expect(preset.recommendedScale.min).toBeLessThanOrEqual(
        preset.recommendedScale.max
      );
      seenNamesEn.add(preset.nameEn);
      seenNamesBn.add(preset.nameBn);
      seenWalls.add(preset.wallToken);
    }

    expect(seenNamesEn.size).toBe(3);
    expect(seenNamesBn.size).toBe(3);
    expect(seenWalls.size).toBe(3);
  });
});

describe("clampRoomPlacement", () => {
  it("keeps in-range placements unchanged", () => {
    expect(clampRoomPlacement({ x: 0.25, y: 0.75, scale: 1.2 })).toEqual({
      x: 0.25,
      y: 0.75,
      scale: 1.2,
    });
    expect(
      clampRoomPlacement({
        x: ROOM_PLACEMENT_MIN,
        y: ROOM_PLACEMENT_MAX,
        scale: ROOM_SCALE_MIN,
      })
    ).toEqual({ x: 0, y: 1, scale: 0.4 });
    expect(clampRoomPlacement({ x: 0, y: 1, scale: ROOM_SCALE_MAX })).toEqual({
      x: 0,
      y: 1,
      scale: 2,
    });
  });

  it("clamps out-of-range coordinates and scale to their bounds", () => {
    expect(clampRoomPlacement({ x: -0.5, y: 2, scale: 9 })).toEqual({
      x: 0,
      y: 1,
      scale: 2,
    });
    expect(clampRoomPlacement({ x: 5, y: -3, scale: 0.1 })).toEqual({
      x: 1,
      y: 0,
      scale: 0.4,
    });
  });

  it("maps NaN inputs to safe defaults and clamps infinities", () => {
    const nanResult = clampRoomPlacement({
      x: Number.NaN,
      y: Number.NaN,
      scale: Number.NaN,
    });
    expect(nanResult).toEqual({ x: 0.5, y: 0.5, scale: 1 });

    const infResult = clampRoomPlacement({
      x: Number.POSITIVE_INFINITY,
      y: Number.NEGATIVE_INFINITY,
      scale: Number.POSITIVE_INFINITY,
    });
    expect(infResult).toEqual({ x: 1, y: 0, scale: 2 });
  });
});
