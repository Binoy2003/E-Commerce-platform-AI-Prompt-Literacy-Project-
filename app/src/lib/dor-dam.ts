import { z } from "zod";

/**
 * AI Dor-Dam (Bangladeshi Haat Bargain Negotiator) — deterministic, pure,
 * floor-clamped 3-round negotiation engine (P4-08 / XF-18 / RT-22).
 *
 * Security invariant: `minNegotiablePricePaisa` is server-only and is NEVER
 * returned in any result field or interpolated into any buyer-facing message.
 * Every counter-offer and accepted price is clamped at or above the effective
 * floor, which itself is clamped to `[100, basePricePaisa]`.
 */

export const bargainRequestSchema = z
  .object({
    productId: z.string().uuid(),
    offerPaisa: z.number().int().min(100).max(500_000_000),
    round: z.number().int().min(1).max(3).default(1),
    locale: z.enum(["en", "bn"]).default("en"),
  })
  .strict();

export type BargainRequest = z.input<typeof bargainRequestSchema>;
export type BargainLocale = "en" | "bn";
export type BargainStatus = "accepted" | "counter" | "declined";

export interface DorDamOfferInput {
  basePricePaisa: number;
  minNegotiablePricePaisa: number | null;
  offerPaisa: number;
  round?: number;
  locale?: BargainLocale;
}

export interface DorDamResult {
  status: BargainStatus;
  counterOfferPaisa: number | null;
  discountPaisa: number;
  message: string;
  finalRound: boolean;
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

function toBnDigits(value: string): string {
  return value.replace(/[0-9]/g, (digit) => BN_DIGITS.charAt(Number(digit)));
}

/** Integer-paisa formatter (no locale-dependent ICU output, fully deterministic). */
function formatTaka(paisa: number, locale: BargainLocale): string {
  const whole = Math.floor(paisa / 100);
  const remainder = paisa % 100;
  const numeric = remainder === 0 ? String(whole) : `${whole}.${String(remainder).padStart(2, "0")}`;
  return locale === "bn" ? `৳${toBnDigits(numeric)}` : `৳${numeric}`;
}

function acceptedMessage(
  pricePaisa: number,
  locale: BargainLocale,
  wasAtBase: boolean
): string {
  const price = formatTaka(pricePaisa, locale);
  if (locale === "bn") {
    return wasAtBase
      ? `আহা, দাম একদম ঠিক আছে! ${price}-এ আপনার জন্য পণ্যটি রেখে দিলাম। ধন্যবাদ, ভাই!`
      : `রাজি! ${price}-এ আপনার জন্য পণ্যটি রেখে দিলাম—হাটের মতো সৎ দামেই হলো। ধন্যবাদ!`;
  }
  return wasAtBase
    ? `Done deal! The price is fair at ${price}, so it's yours. Thank you, friend!`
    : `Deal! I can let it go for ${price}—a fair Haat price for a fair buyer. Thank you!`;
}

function counterMessage(
  counterPaisa: number,
  round: number,
  locale: BargainLocale
): string {
  const price = formatTaka(counterPaisa, locale);
  if (locale === "bn") {
    return round === 1
      ? `আরেকটু দাম বাড়ান, ভাই—${price}-এ নিলে মিষ্টি দামে পেয়ে যাবেন। চলুন, রাজি হয়ে যাই!`
      : `শেষ চেষ্টা—${price}-এ নিলেই আমি রাজি। এর নিচে আমাদের হাতের কাজের সম্মান থাকে না, ভাই।`;
  }
  return round === 1
    ? `A little higher, friend—${price} and we shake hands on a sweet Haat deal.`
    : `Let's meet closer to ${price}; below that doesn't do justice to the artisan's work, friend.`;
}

function declinedMessage(round: number, locale: BargainLocale): string {
  if (locale === "bn") {
    return round >= 3
      ? `একদম কম দাম, ভাই! এই দামে হাতের কাজের সম্মান থাকে না। একটু বেশি দাম দিন, তাহলেই কথা হবে।`
      : `আরেকটু কম দাম বললেন, ভাই! একটু বেশি দিয়ে দেখুন—হাটে সবকিছুরই একটা ন্যায্য দাম আছে।`;
  }
  return round >= 3
    ? `That's too low for this handmade piece, friend—it wouldn't honor the artisan's work. Please offer a fairer price and we can talk.`
    : `That's a bit low for this piece, friend! Offer a little more—every handmade treasure has a fair Haat price.`;
}

/**
 * Pure deterministic 3-round Bangladeshi Haat bargaining engine.
 */
export function evaluateDorDamOffer(input: DorDamOfferInput): DorDamResult {
  const basePaisa = Math.max(
    100,
    Math.floor(Number.isFinite(input.basePricePaisa) ? input.basePricePaisa : 100)
  );
  const rawMinimum = input.minNegotiablePricePaisa;
  const minimumPaisa =
    typeof rawMinimum === "number" && Number.isFinite(rawMinimum)
      ? Math.floor(rawMinimum)
      : basePaisa;
  // Effective server floor: never below 100 paisa and never above the base price.
  const floorPaisa = Math.max(100, Math.min(basePaisa, minimumPaisa));

  const offerPaisa = Math.max(
    0,
    Math.floor(Number.isFinite(input.offerPaisa) ? input.offerPaisa : 0)
  );
  const rawRound = input.round ?? 1;
  const round = Number.isFinite(rawRound)
    ? Math.min(3, Math.max(1, Math.trunc(rawRound)))
    : 1;
  const locale: BargainLocale = input.locale === "bn" ? "bn" : "en";

  // Offer at or above the asking price: accept at base (never overcharge).
  if (offerPaisa >= basePaisa) {
    const acceptedPrice = Math.max(floorPaisa, basePaisa);
    return {
      status: "accepted",
      counterOfferPaisa: null,
      discountPaisa: Math.max(0, basePaisa - acceptedPrice),
      message: acceptedMessage(acceptedPrice, locale, true),
      finalRound: true,
    };
  }

  // Offer at or above the server floor: it is negotiable.
  if (offerPaisa >= floorPaisa) {
    const withinFivePercentOfBase = offerPaisa * 100 >= basePaisa * 95;

    if (round >= 3 || withinFivePercentOfBase) {
      const acceptedPrice = Math.max(floorPaisa, Math.min(basePaisa, offerPaisa));
      return {
        status: "accepted",
        counterOfferPaisa: null,
        discountPaisa: Math.max(0, basePaisa - acceptedPrice),
        message: acceptedMessage(acceptedPrice, locale, false),
        finalRound: true,
      };
    }

    // Gentle counter strictly between the buyer's offer and the asking price.
    const ratio = round === 1 ? 0.6 : 0.45;
    const suggested = offerPaisa + Math.round((basePaisa - offerPaisa) * ratio);
    const counterOfferPaisa = Math.min(
      basePaisa,
      Math.max(floorPaisa, offerPaisa + 1, suggested)
    );
    return {
      status: "counter",
      counterOfferPaisa,
      discountPaisa: Math.max(0, basePaisa - counterOfferPaisa),
      message: counterMessage(counterOfferPaisa, round, locale),
      finalRound: false,
    };
  }

  // Offer below the hidden floor: polite refusal, never revealing the floor.
  return {
    status: "declined",
    counterOfferPaisa: null,
    discountPaisa: 0,
    message: declinedMessage(round, locale),
    finalRound: round >= 3,
  };
}
