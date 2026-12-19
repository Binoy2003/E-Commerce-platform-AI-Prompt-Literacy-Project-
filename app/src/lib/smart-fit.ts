import { z } from "zod";

/**
 * South Asian Smart Fit & Size Predictor ("My Exact Fit", P4-11 / XF-21).
 *
 * Pure, deterministic TypeScript engine (< 1 ms, zero network / external API
 * calls) shared by the PDP widget, unit tests, and future API gateway routes.
 */

export const SMART_FIT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export type SmartFitSize = (typeof SMART_FIT_SIZES)[number];
export type SmartFitPreference = "slim" | "regular" | "relaxed";
export type SmartFitFabric =
  | "cotton"
  | "muslin"
  | "jamdani"
  | "silk"
  | "linen"
  | "jute";

export const smartFitInputSchema = z
  .object({
    heightCm: z.number().min(130).max(220),
    weightKg: z.number().min(30).max(160),
    chestCm: z.number().min(65).max(150).optional(),
    fitPreference: z.enum(["slim", "regular", "relaxed"]).default("regular"),
    fabric: z
      .enum(["cotton", "muslin", "jamdani", "silk", "linen", "jute"])
      .default("cotton"),
  })
  .strict();

export type SmartFitInput = z.input<typeof smartFitInputSchema>;
export type SmartFitParams = z.output<typeof smartFitInputSchema>;

export interface SmartFitResult {
  recommendedSize: SmartFitSize;
  alternateSize: SmartFitSize;
  /** Whole-number confidence percentage (60–98). */
  confidence: number;
  chestEstimateCm: number;
  shrinkTipEn: string;
  shrinkTipBn: string;
  reasonEn: string;
  reasonBn: string;
}

interface FabricTip {
  en: string;
  bn: string;
}

/**
 * Dhaka-summer fabric care & first-wash shrink tips. Values are intentionally
 * conservative home-laundry guidance for the fabrics carried on Haat.
 */
export const SMART_FIT_FABRIC_TIPS: Record<SmartFitFabric, FabricTip> = {
  cotton: {
    en: "Cotton can shrink 2–3% after the first wash in Dhaka's hot summer water. Wash cold, dry in shade, and size up if you are between sizes.",
    bn: "কটন প্রথম ধোয়ায় ঢাকার গরম পানিতে ২–৩% সংকুচিত হতে পারে। ঠান্ডা পানিতে ধুয়ে ছায়ায় শুকান; দুই সাইজের মাঝে থাকলে বড় সাইজ নিন।",
  },
  muslin: {
    en: "Muslin softens with every wash and shrinks about 1–2%. Hand-wash gently in cool water and line-dry in shade to keep the weave airy.",
    bn: "মসলিন প্রতিবার ধোয়ায় নরম হয় এবং প্রায় ১–২% সংকুচিত হয়। ঠান্ডা পানিতে হালকা হাতে ধুয়ে ছায়ায় শুকালে বুনন হালকা থাকে।",
  },
  jamdani: {
    en: "Jamdani is delicate: hand-wash cold or dry-clean only, expect 1–2% shrinkage on first wash, and never wring or tumble dry.",
    bn: "জামদানি অত্যন্ত কোমল: ঠান্ডা পানিতে হাতে ধুয়ে বা ড্রাই-ক্লিন করুন, প্রথম ধোয়ায় ১–২% সংকোচন হবে; কখনো নিংড়ে বা টাম্বল ড্রাই করবেন না।",
  },
  silk: {
    en: "Silk may shrink 2–4% and lose sheen with harsh detergent. Cold hand-wash with mild soap or dry-clean, and dry flat in shade.",
    bn: "সিল্ক কড়া ডিটারজেন্টে ২–৪% সংকুচিত হতে পারে ও উজ্জ্বলতা হারায়। মাইল্ড সাবান দিয়ে ঠান্ডা পানিতে হাতে ধুয়ে বা ড্রাই-ক্লিন করে ছায়ায় সমতলে শুকান।",
  },
  linen: {
    en: "Linen shrinks 3–5% on the first wash and creases easily in Dhaka humidity. Wash cold, stretch gently while damp, and consider sizing up.",
    bn: "লিনেন প্রথম ধোয়ায় ৩–৫% সংকুচিত হয় এবং ঢাকার আর্দ্রতায় সহজে কুঁচকে যায়। ঠান্ডা পানিতে ধুয়ে ভেজা অবস্থায় হালকা টান দিন; প্রয়োজনে বড় সাইজ নিন।",
  },
  jute: {
    en: "Jute shrinks 3–5% and stiffens when soaked. Spot-clean or dry-clean only, and avoid machine washing or long soaking.",
    bn: "পাট ভিজলে ৩–৫% সংকুচিত হয় ও শক্ত হয়ে যায়। শুধু দাগ পরিষ্কার বা ড্রাই-ক্লিন করুন; মেশিনে ধোয়া বা বেশি সময় ভেজানো এড়িয়ে চলুন।",
  },
};

interface SizeBand {
  size: SmartFitSize;
  min: number;
  /** Exclusive upper bound. */
  max: number;
  center: number;
  halfWidth: number;
}

/**
 * Chest-circumference bands in centimetres tuned for South Asian ready-made
 * sizes (XS ≈ 32–34 in through XXL ≈ 44+ in).
 */
const SIZE_BANDS: readonly SizeBand[] = [
  { size: "XS", min: 0, max: 86, center: 80, halfWidth: 6 },
  { size: "S", min: 86, max: 92, center: 89, halfWidth: 3 },
  { size: "M", min: 92, max: 98, center: 95, halfWidth: 3 },
  { size: "L", min: 98, max: 104, center: 101, halfWidth: 3 },
  { size: "XL", min: 104, max: 110, center: 107, halfWidth: 3 },
  { size: "XXL", min: 110, max: 1000, center: 115, halfWidth: 5 },
];

const FIT_OFFSET_CM: Record<SmartFitPreference, number> = {
  slim: -4,
  regular: 0,
  relaxed: 4,
};

const FIT_LABEL_EN: Record<SmartFitPreference, string> = {
  slim: "a slim fit",
  regular: "a regular fit",
  relaxed: "a relaxed fit",
};

const FIT_LABEL_BN: Record<SmartFitPreference, string> = {
  slim: "স্লিম ফিট",
  regular: "রেগুলার ফিট",
  relaxed: "রিল্যাক্সড ফিট",
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

function toBnDigits(value: number | string): string {
  return String(value).replace(/[0-9]/g, (digit) =>
    BN_DIGITS.charAt(Number(digit))
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Deterministic chest estimate from height + weight (cm), clamped to the
 * schema's 65–150 cm chest range so extreme body inputs stay sane.
 */
export function estimateSmartFitChestCm(
  heightCm: number,
  weightKg: number
): number {
  const estimate = heightCm * 0.52 + weightKg * 0.35 - 20;
  return clamp(Math.round(estimate), 65, 150);
}

function findSizeIndex(effectiveChestCm: number): number {
  for (let index = 0; index < SIZE_BANDS.length; index += 1) {
    if (effectiveChestCm < SIZE_BANDS[index]!.max) return index;
  }
  return SIZE_BANDS.length - 1;
}

function alternateIndexFor(
  index: number,
  effectiveChestCm: number
): number {
  if (index <= 0) return 1;
  if (index >= SIZE_BANDS.length - 1) return SIZE_BANDS.length - 2;
  const band = SIZE_BANDS[index]!;
  return effectiveChestCm >= band.center ? index + 1 : index - 1;
}

/**
 * Pure deterministic size prediction. Parses & validates its input through
 * `smartFitInputSchema`, performs only integer-safe arithmetic, and returns
 * the SAME result for the same inputs every time.
 */
export function predictSmartFit(input: SmartFitInput): SmartFitResult {
  const params = smartFitInputSchema.parse(input);
  const hasChestMeasurement = params.chestCm !== undefined;
  const chestEstimateCm = hasChestMeasurement
    ? params.chestCm!
    : estimateSmartFitChestCm(params.heightCm, params.weightKg);
  const effectiveChestCm =
    chestEstimateCm + FIT_OFFSET_CM[params.fitPreference];

  const sizeIndex = findSizeIndex(effectiveChestCm);
  const band = SIZE_BANDS[sizeIndex]!;
  const altIndex = alternateIndexFor(sizeIndex, effectiveChestCm);
  const alternateSize = SIZE_BANDS[altIndex]!.size;

  const distanceFromCenter = Math.min(
    1,
    Math.abs(effectiveChestCm - band.center) / band.halfWidth
  );
  const baseConfidence = hasChestMeasurement ? 90 : 80;
  const confidence = clamp(
    Math.round(baseConfidence + 8 * (1 - distanceFromCenter)),
    60,
    98
  );

  const tips = SMART_FIT_FABRIC_TIPS[params.fabric];
  const roundChest = Math.round(chestEstimateCm * 10) / 10;

  const reasonEn = hasChestMeasurement
    ? `Your chest measurement is ${roundChest} cm, and ${FIT_LABEL_EN[params.fitPreference]} points to size ${band.size}. Size ${alternateSize} is the closest alternative if you prefer a different drape.`
    : `Your estimated chest is ${roundChest} cm from ${params.heightCm} cm height and ${params.weightKg} kg weight, and ${FIT_LABEL_EN[params.fitPreference]} points to size ${band.size}. Size ${alternateSize} is the closest alternative if you prefer a different drape.`;

  const reasonBn = hasChestMeasurement
    ? `আপনার বুকের মাপ ${toBnDigits(roundChest)} সেমি, এবং ${FIT_LABEL_BN[params.fitPreference]} অনুযায়ী আপনার সাইজ ${band.size}। ভিন্ন ফিট পছন্দ হলে ${alternateSize} সাইজ দেখতে পারেন।`
    : `আপনার উচ্চতা ${toBnDigits(params.heightCm)} সেমি ও ওজন ${toBnDigits(params.weightKg)} কেজি অনুযায়ী আনুমানিক বুকের মাপ ${toBnDigits(roundChest)} সেমি, এবং ${FIT_LABEL_BN[params.fitPreference]} অনুযায়ী আপনার সাইজ ${band.size}। ভিন্ন ফিট পছন্দ হলে ${alternateSize} সাইজ দেখতে পারেন।`;

  return {
    recommendedSize: band.size,
    alternateSize,
    confidence,
    chestEstimateCm: roundChest,
    shrinkTipEn: tips.en,
    shrinkTipBn: tips.bn,
    reasonEn,
    reasonBn,
  };
}
