/**
 * "See It in Your Dhaka Room" 2D visualizer presets & placement helpers
 * (P4-10 / XF-20). Pure data + math so the modal, tests and any future
 * server-side harmony check share one canonical contract.
 */

export interface DhakaRoomPreset {
  id: "dhanmondi-sunlit" | "banani-minimal" | "gulshan-study";
  nameEn: string;
  nameBn: string;
  lightingMoodEn: string;
  lightingMoodBn: string;
  /** CSS custom-property name (token only, no raw colors) for the wall tone. */
  wallToken: string;
  /** CSS custom-property name for the floor/rug tone. */
  floorToken: string;
  /** CSS custom-property name for the accent light source. */
  accentToken: string;
  /** Recommended product preview scale range. */
  recommendedScale: { min: number; max: number };
}

export const ROOM_PLACEMENT_MIN = 0;
export const ROOM_PLACEMENT_MAX = 1;
export const ROOM_SCALE_MIN = 0.4;
export const ROOM_SCALE_MAX = 2.0;

export const DEFAULT_ROOM_PLACEMENT = {
  x: 0.5,
  y: 0.55,
  scale: 1,
} as const;

export interface RoomPlacement {
  x: number;
  y: number;
  scale: number;
}

export const DHAKA_ROOM_PRESETS: readonly DhakaRoomPreset[] = [
  {
    id: "dhanmondi-sunlit",
    nameEn: "Dhanmondi sunlit living room",
    nameBn: "ধানমন্ডির রোদেলা বসার ঘর",
    lightingMoodEn: "Warm afternoon sun through south-facing windows",
    lightingMoodBn: "দক্ষিণমুখী জানালায় বিকেলের নরম রোদ",
    wallToken: "--surface-warm",
    floorToken: "--border",
    accentToken: "--marigold",
    recommendedScale: { min: 0.8, max: 1.4 },
  },
  {
    id: "banani-minimal",
    nameEn: "Banani minimalist corner",
    nameBn: "বনানীর মিনিমাল কোণ",
    lightingMoodEn: "Soft diffused north daylight, clean gallery walls",
    lightingMoodBn: "উত্তরের কোমল আলো, পরিচ্ছন্ন গ্যালারি দেয়াল",
    wallToken: "--bg",
    floorToken: "--surface-warm",
    accentToken: "--primary",
    recommendedScale: { min: 0.6, max: 1.2 },
  },
  {
    id: "gulshan-study",
    nameEn: "Gulshan warm study",
    nameBn: "গুলশানের উষ্ণ স্টাডি",
    lightingMoodEn: "Golden evening lamp glow and deep wood tones",
    lightingMoodBn: "সন্ধ্যার সোনালি বাতির আলো ও গাঢ় কাঠের আবহ",
    wallToken: "--border",
    floorToken: "--surface-warm",
    accentToken: "--accent",
    recommendedScale: { min: 0.5, max: 1.0 },
  },
] as const;

function clampValue(value: number, min: number, max: number, fallback: number) {
  if (Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/**
 * Clamp a normalized room placement so x/y stay within [0, 1] and scale stays
 * within [0.4, 2.0]. Non-finite input is mapped to a safe default.
 */
export function clampRoomPlacement(input: RoomPlacement): RoomPlacement {
  return {
    x: clampValue(input.x, ROOM_PLACEMENT_MIN, ROOM_PLACEMENT_MAX, 0.5),
    y: clampValue(input.y, ROOM_PLACEMENT_MIN, ROOM_PLACEMENT_MAX, 0.5),
    scale: clampValue(input.scale, ROOM_SCALE_MIN, ROOM_SCALE_MAX, 1),
  };
}
