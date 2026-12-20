import { z } from "zod";
import { getDivisions, TOTAL_BD_DISTRICTS } from "./bd-geo";
import { DEMO_COUPONS } from "./coupon-schema";
import {
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  formatPaisaToBdt,
  toBengaliDigits,
} from "./format";
import {
  createSearchQueryMatcher,
  type SearchMatchItem,
  type SearchQueryMatcher,
} from "./search-normalize";

/**
 * Pure, deterministic, catalog-aware Concierge engine (no server-only imports).
 *
 * Matches real storefront products in English, Bangla and Banglish using the
 * shared search normalizer plus a strict integer-paisa budget filter. Never
 * stores or logs personal data; query text echoed into a reply is PII-scrubbed
 * and length-capped.
 */

export const conciergeRequestSchema = z
  .object({
    query: z.string().trim().min(1).max(400),
    locale: z.enum(["en", "bn"]).default("en"),
  })
  .strict();

export type ConciergeRequest = z.infer<typeof conciergeRequestSchema>;
export type ConciergeLocale = "en" | "bn";
export type ConciergeIntent =
  | "greeting"
  | "delivery"
  | "coupon"
  | "bargain"
  | "return_policy"
  | "product_search";
export type ConciergeSource = "catalog" | "knowledge";

export interface ConciergeCatalogItem {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  basePricePaisa: number;
  categorySlug: string;
  categoryNameEn: string;
  categoryNameBn: string;
  craftOriginEn: string;
  craftOriginBn: string;
  makerEn: string;
  heroUrl: string;
  /** Optional ranking hint when the caller has it; public search index omits it. */
  rating?: number;
  reviewCount?: number;
}

export interface ConciergeMatch {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  pricePaisa: number;
  sellerName: string;
  categorySlug: string;
  imageUrl: string;
}

export interface ConciergeReply {
  reply: string;
  intent: ConciergeIntent;
  source: ConciergeSource;
  matches: ConciergeMatch[];
}

export interface BuildConciergeReplyInput {
  query: string;
  locale: ConciergeLocale;
  catalog: readonly ConciergeCatalogItem[];
}

const BANGLA_DIGIT_RE = /[০-৯]/g;
const WORD_SPLIT_RE = /[^\p{L}\p{N}\p{M}]+/u;

// ---------------------------------------------------------------------------
// Budget parsing
// ---------------------------------------------------------------------------

const BUDGET_PATTERN_SOURCES: readonly string[] = [
  // Cue before the number: "under 2000", "below ৳3,500", "budget 1500", "বাজেট ১৫০০".
  String.raw`(?:under|below|less\s+than|within|budget(?:\s+of)?|max(?:imum)?|up\s*to|upto|around|approx(?:imately)?|বাজেট|সর্বোচ্চ|এর\s*মধ্যে|মধ্যে|নিচে|কম)\s*(?:[৳]|tk\.?|taka|টাকা(?:র)?)?\s*(\d+(?:\.\d+)?)(k)?`,
  // Currency before the number: "৳2,500", "tk 1500", "taka 3000".
  String.raw`(?:৳|tk\.?|taka|টাকা(?:র)?)\s*(\d+(?:\.\d+)?)(k)?`,
  // Number followed by currency or a Bangla cap phrase: "1500 taka", "২৫০০ টাকার নিচে".
  String.raw`(\d+(?:\.\d+)?)(k)?\s*(?:৳|tk\.?|taka|টাকা(?:র)?)`,
  // Bangla currency + cap phrase with the number last: "টাকার মধ্যে ২০০০".
  String.raw`(?:টাকার|taka|bdt)\s*(?:এর\s*)?(?:মধ্যে|নিচে)\s*(\d+(?:\.\d+)?)(k)?`,
  // Bare number followed by a cap phrase: "2500 নিচে", "2000 মধ্যে".
  String.raw`(\d+(?:\.\d+)?)(k)?\s*(?:টাকার\s*)?(?:নিচে|মধ্যে|কম)`,
];

function normalizeNumerals(input: string): string {
  const ascii = input
    .normalize("NFKC")
    .replace(BANGLA_DIGIT_RE, (digit) =>
      String(digit.charCodeAt(0) - 0x09e6)
    );
  // Remove South Asian / Western thousands commas: "1,25,000" -> "125000".
  return ascii.replace(/(\d),(?=\d)/g, "$1");
}

function budgetRegex(source: string, flags: string): RegExp {
  return new RegExp(source, `${flags}u`);
}

function stripBudgetPhrases(raw: string): string {
  let text = normalizeNumerals(raw).toLowerCase();
  for (const source of BUDGET_PATTERN_SOURCES) {
    text = text.replace(budgetRegex(source, "gi"), " ");
  }
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Extracts the maximum budget in integer paisa from English or Bangla text.
 * Returns null when the query carries no explicit budget cue/currency.
 */
export function extractBudgetMaxPaisa(query: string): number | null {
  const text = normalizeNumerals(query).toLowerCase();
  if (!text.trim()) return null;

  for (const source of BUDGET_PATTERN_SOURCES) {
    const match = budgetRegex(source, "i").exec(text);
    if (!match) continue;
    const rawNumber = match[1];
    if (!rawNumber) continue;
    const numeric = Number(rawNumber);
    if (!Number.isFinite(numeric) || numeric <= 0) continue;
    const suffix = (match[2] ?? "").toLowerCase();
    const taka = suffix === "k" ? numeric * 1000 : numeric;
    const paisa = Math.round(taka * 100);
    if (
      Number.isFinite(paisa) &&
      Number.isSafeInteger(paisa) &&
      paisa > 0 &&
      paisa <= 500_000_000
    ) {
      return paisa;
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Intent detection
// ---------------------------------------------------------------------------

const GREETING_RE =
  /(?:\b(?:hi|hello|hey|salam|salaam|assalamu?\s+alaikum|assalam|walaikum|namaskar|nomoskar|good\s+(?:morning|afternoon|evening)|how\s+are\s+you|kemon\s+acho|kem\s+acho)\b|আসসালামু|আলাইকুম|সালাম|হ্যালো|নমস্কার|কেমন\s+আছেন|শুভ\s+(?:সকাল|সন্ধ্যা|রাত))/iu;
const GREETING_WORD_RE =
  /\b(?:hi|hello|hey|salam|salaam|assalamu|alaikum|assalam|walaikum|namaskar|nomoskar|good|morning|afternoon|evening|how|are|you|there|kemon|acho|kem)\b|আসসালামু|আলাইকুম|সালাম|হ্যালো|নমস্কার|কেমন|আছেন|শুভ|সকাল|সন্ধ্যা|রাত/giu;

const RETURN_POLICY_RE =
  /(?:\b(?:return|refund|exchange|rma)\b(?!\s+(?:gift|present)\b)|ফেরত|রিটার্ন|বদল|ফিরিয়ে)/iu;
const BARGAIN_RE =
  /(?:\b(?:bargain(?:ing)?|negotiat\w*|dor[\s-]?dam|dordam|dam\s+kom|kom\s+kore|discount\s+kore|best\s+price|cheaper)\b|দরদাম|দাম\s*কম|কম\s*দাম|দাম\s*কমে|কমে\s*যাবে|রাজি\s*হবেন)/iu;
const COUPON_RE =
  /(?:\b(?:coupon|promo(?:\s+code)?|voucher|discount(?:\s+code)?|offer\s+code|eid15|boishakh10)\b|কুপন|ছাড়|ডিসকাউন্ট|অফার\s*কোড)/iu;
const DELIVERY_RE =
  /(?:\b(?:delivery|deliver\w*|shipping|ship\w*|courier|koto\s+din|kotodin|kobe\s+pouchabe|pouchabe|deliver\s+charge)\b|ডেলিভারি|পৌঁছাতে|পৌঁছাবে|কত\s*দিন|কবে\s*পাব|শিপিং|কুরিয়ার|ফ্রি\s*ডেলিভারি)/iu;

function isPureGreeting(raw: string): boolean {
  if (!GREETING_RE.test(raw)) return false;
  const remainder = raw
    .replace(GREETING_WORD_RE, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return remainder.length === 0;
}

export function detectIntent(query: string): ConciergeIntent {
  const raw = query.trim();
  if (!raw) return "product_search";

  if (RETURN_POLICY_RE.test(raw)) return "return_policy";
  if (BARGAIN_RE.test(raw)) return "bargain";
  if (COUPON_RE.test(raw)) return "coupon";
  if (DELIVERY_RE.test(raw)) return "delivery";
  if (isPureGreeting(raw)) return "greeting";
  return "product_search";
}

// ---------------------------------------------------------------------------
// Catalog matching helpers
// ---------------------------------------------------------------------------

const FILLER_TOKENS: ReadonlySet<string> = new Set([
  "please",
  "pls",
  "plz",
  "need",
  "needs",
  "want",
  "wants",
  "looking",
  "look",
  "show",
  "find",
  "search",
  "me",
  "my",
  "i",
  "we",
  "some",
  "something",
  "any",
  "anything",
  "recommend",
  "suggest",
  "buy",
  "get",
  "give",
  "have",
  "has",
  "can",
  "could",
  "would",
  "you",
  "your",
  "for",
  "with",
  "and",
  "or",
  "the",
  "a",
  "an",
  "in",
  "on",
  "at",
  "to",
  "by",
  "from",
  "of",
  "is",
  "are",
  "do",
  "does",
  "there",
  "under",
  "below",
  "less",
  "than",
  "budget",
  "within",
  "max",
  "maximum",
  "around",
  "upto",
  "up",
  "taka",
  "tk",
  "bdt",
  "টাকা",
  "টাকার",
  "মধ্যে",
  "নিচে",
  "জন্য",
  "একটা",
  "একটি",
  "দাও",
  "চাই",
  "চেয়ে",
  "কম",
  "আমি",
  "কিনতে",
  "দেখান",
  "খুঁজছি",
  "ভালো",
  "ভাল",
  "সবচেয়ে",
  "দাম",
  "কত",
  "কি",
  "কী",
  "এবং",
  "ও",
  "এর",
  "এই",
  "সেই",
  "একটু",
  "কিছু",
  "কোনো",
  "করুন",
  "দিন",
  "পণ্য",
  "জিনিস",
]);

/**
 * Color/material synonyms outside search-normalize's craft alias table.
 * Each token is scored against its alternatives so "blue saree" reaches
 * indigo-dyed sarees and "লাল" reaches red/crimson products.
 */
const QUERY_TOKEN_ALIASES: Readonly<Record<string, readonly string[]>> = {
  blue: ["indigo", "nil", "neel", "নীল"],
  নীল: ["indigo", "blue", "nil", "neel"],
  red: ["crimson", "লাল"],
  লাল: ["red", "crimson"],
  white: ["ivory", "kora", "সাদা"],
  সাদা: ["white", "ivory", "kora"],
  green: ["emerald", "সবুজ"],
  সবুজ: ["green", "emerald"],
  black: ["jet", "কালো"],
  কালো: ["black", "jet"],
  gold: ["brass", "marigold", "সোনালি"],
  golden: ["gold", "brass", "marigold"],
  sonali: ["gold", "brass", "marigold"],
  সোনালি: ["gold", "brass", "marigold"],
  yellow: ["halud", "holud", "হলুদ"],
  হলুদ: ["yellow", "halud", "holud"],
  pink: ["rose"],
  brown: ["tan"],
};

interface QueryConcept {
  token: string;
  matchers: readonly SearchQueryMatcher[];
}

interface ScoredItem {
  item: ConciergeCatalogItem;
  index: number;
  score: number;
  fullScore: number;
  matchedConcepts: number;
  coverage: number;
}

function extractQueryTokens(raw: string): string[] {
  const tokens = raw
    .normalize("NFKC")
    .toLowerCase()
    .split(WORD_SPLIT_RE)
    .map((token) => token.replace(/['’`]/g, ""))
    .filter((token) => token.length > 0);

  const result: string[] = [];
  const seen = new Set<string>();
  for (const token of tokens) {
    if (FILLER_TOKENS.has(token)) continue;
    if (/^\d+$/.test(token)) continue;
    if (token.length === 1 && /[a-z0-9]/.test(token)) continue;
    if (seen.has(token)) continue;
    seen.add(token);
    result.push(token);
    if (result.length >= 8) break;
  }
  return result;
}

function buildConcept(token: string): QueryConcept {
  const aliases = QUERY_TOKEN_ALIASES[token] ?? [];
  const variants = [token, ...aliases];
  const matchers: SearchQueryMatcher[] = [];
  const seenNormalized = new Set<string>();

  for (const variant of variants) {
    const matcher = createSearchQueryMatcher(variant);
    const key = matcher.normalized || variant;
    if (seenNormalized.has(key)) continue;
    seenNormalized.add(key);
    matchers.push(matcher);
  }

  return { token, matchers };
}

function toSearchMatchItem(item: ConciergeCatalogItem): SearchMatchItem {
  return {
    titleEn: item.titleEn,
    titleBn: item.titleBn,
    categoryNameEn: item.categoryNameEn,
    categoryNameBn: item.categoryNameBn,
    // Maker names are searched through the district/provenance field because
    // the shared SearchMatchItem projection has no dedicated maker field.
    district: `${item.craftOriginEn} ${item.craftOriginBn} ${item.makerEn}`,
    slug: item.slug,
  };
}

function toConciergeMatch(item: ConciergeCatalogItem): ConciergeMatch {
  return {
    id: item.id,
    slug: item.slug,
    titleEn: item.titleEn,
    titleBn: item.titleBn,
    pricePaisa: item.basePricePaisa,
    sellerName: item.makerEn,
    categorySlug: item.categorySlug,
    imageUrl: item.heroUrl,
  };
}

function compareScored(a: ScoredItem, b: ScoredItem): number {
  if (b.coverage !== a.coverage) return b.coverage - a.coverage;
  if (b.fullScore !== a.fullScore) return b.fullScore - a.fullScore;
  if (b.score !== a.score) return b.score - a.score;
  const aRating = a.item.rating ?? -1;
  const bRating = b.item.rating ?? -1;
  if (bRating !== aRating) return bRating - aRating;
  const aReviews = a.item.reviewCount ?? 0;
  const bReviews = b.item.reviewCount ?? 0;
  if (bReviews !== aReviews) return bReviews - aReviews;
  if (a.item.basePricePaisa !== b.item.basePricePaisa) {
    return a.item.basePricePaisa - b.item.basePricePaisa;
  }
  return a.index - b.index;
}

function topRatedPicks(
  catalog: readonly ConciergeCatalogItem[]
): ConciergeCatalogItem[] {
  return catalog
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aRating = a.item.rating ?? -1;
      const bRating = b.item.rating ?? -1;
      if (bRating !== aRating) return bRating - aRating;
      const aReviews = a.item.reviewCount ?? 0;
      const bReviews = b.item.reviewCount ?? 0;
      if (bReviews !== aReviews) return bReviews - aReviews;
      return a.index - b.index;
    })
    .map((entry) => entry.item);
}

// ---------------------------------------------------------------------------
// Localization & reply formatting helpers
// ---------------------------------------------------------------------------

function localizeDigits(value: string | number, locale: ConciergeLocale): string {
  const text = String(value);
  return locale === "bn" ? toBengaliDigits(text) : text;
}

function formatPrice(paisa: number, locale: ConciergeLocale): string {
  return formatPaisaToBdt(paisa, locale);
}

function productTitle(item: ConciergeCatalogItem, locale: ConciergeLocale): string {
  if (locale === "bn") return item.titleBn.trim() || item.titleEn;
  return item.titleEn;
}

function formatPick(item: ConciergeCatalogItem, locale: ConciergeLocale): string {
  return `"${productTitle(item, locale)}" (${formatPrice(item.basePricePaisa, locale)}, ${item.makerEn})`;
}

function formatPickList(items: readonly ConciergeCatalogItem[], locale: ConciergeLocale): string {
  return items.map((item) => formatPick(item, locale)).join("; ");
}

function sanitizeEchoTerms(raw: string): string {
  const scrubbed = raw
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[redacted]")
    .replace(/(?:\+?88)?01[3-9]\d{8}/g, "[redacted]")
    .replace(/\s+/g, " ")
    .trim();
  if (!scrubbed) return "your query";
  return scrubbed.length > 80 ? `${scrubbed.slice(0, 77)}...` : scrubbed;
}

interface DistrictMatch {
  nameEn: string;
  nameBn: string;
}

function detectDistrict(query: string): DistrictMatch | null {
  const lower = query.normalize("NFKC").toLowerCase();
  let best: { district: DistrictMatch; index: number } | null = null;

  for (const division of getDivisions()) {
    for (const district of division.districts) {
      const en = district.name_en.toLowerCase();
      const bn = district.name_bn;
      const enIndex = lower.lastIndexOf(en);
      const bnIndex = lower.lastIndexOf(bn);
      const index = Math.max(enIndex, bnIndex);
      if (index < 0) continue;
      if (!best || index >= best.index) {
        best = {
          district: { nameEn: district.name_en, nameBn: district.name_bn },
          index,
        };
      }
    }
  }

  return best?.district ?? null;
}

function buildGreetingReply(
  locale: ConciergeLocale,
  catalog: readonly ConciergeCatalogItem[]
): ConciergeReply {
  const productCount = catalog.length;
  const categoryCount = new Set(catalog.map((item) => item.categorySlug)).size;
  const districtCount = TOTAL_BD_DISTRICTS;
  const reply =
    locale === "bn"
      ? `আসসালামু আলাইকুম! আমি হাট স্টোর কনসিয়ার্জ — আমাদের লাইভ ক্যাটালগের ${localizeDigits(productCount, "bn")}টি পণ্য ও ${localizeDigits(categoryCount, "bn")}টি ক্যাটাগরি থেকে English, বাংলা বা Banglish-এ খুঁজে দিতে পারি। বাজেট, রঙ, কারুশিল্প, ${localizeDigits(districtCount, "bn")} জেলায় ডেলিভারি, কুপন কোড বা দরদাম নিয়ে জিজ্ঞেস করুন।`
      : `Assalamu Alaikum! I'm your Haat Store Concierge — I can search ${productCount} live products across ${categoryCount} categories in English, বাংলা, or Banglish. Ask me about a budget, color, craft, delivery to any of Bangladesh's ${districtCount} districts, coupon codes, or Dor-Dam bargaining.`;

  return {
    reply,
    intent: "greeting",
    source: productCount > 0 ? "catalog" : "knowledge",
    matches: [],
  };
}

function buildDeliveryReply(query: string, locale: ConciergeLocale): ConciergeReply {
  const dhakaFee = formatPrice(7_000, locale);
  const nationwideFee = formatPrice(13_000, locale);
  const freeThreshold = formatPrice(BD_FREE_SHIPPING_THRESHOLD_PAISA, locale);
  const district = detectDistrict(query);
  const districtCount = localizeDigits(TOTAL_BD_DISTRICTS, locale);

  let reply: string;
  if (locale === "bn") {
    if (district && district.nameEn.toLowerCase() !== "dhaka") {
      reply = `${district.nameBn}-এ ডেলিভারি: সারাদেশে কুরিয়ারে ৩-৫ কর্মদিবস, চার্জ ${nationwideFee}। একই সেলারের ${freeThreshold}-এর বেশি অর্ডারে ডেলিভারি ফ্রি, আর সিওডিতে দরজায় ওপেন-বক্স যাচাই করা যায়।`;
    } else {
      reply = `ঢাকার ভেতরে: ১-২ কর্মদিবস, চার্জ ${dhakaFee}। সারাদেশে ${districtCount} জেলায়: ৩-৫ কর্মদিবস, চার্জ ${nationwideFee}। একই সেলারের ${freeThreshold}-এর বেশি অর্ডারে ডেলিভারি ফ্রি, আর সিওডিতে ওপেন-বক্স যাচাই করা যায়।`;
    }
  } else if (district && district.nameEn.toLowerCase() !== "dhaka") {
    reply = `Delivery to ${district.nameEn}: nationwide courier takes 3-5 working days at ${nationwideFee}. Orders over ${freeThreshold} from a single seller ship free, and COD includes an open-box inspection at your door.`;
  } else if (district) {
    reply = `Inside Dhaka: 1-2 working days at ${dhakaFee}. Elsewhere across all ${districtCount} districts: 3-5 working days at ${nationwideFee}. Orders over ${freeThreshold} per seller ship free, and COD includes an open-box inspection.`;
  } else {
    reply = `Inside Dhaka: 1-2 working days at ${dhakaFee}. Nationwide across ${districtCount} districts: 3-5 working days at ${nationwideFee}. Orders over ${freeThreshold} per seller ship free, and COD includes an open-box inspection at your door.`;
  }

  return { reply, intent: "delivery", source: "knowledge", matches: [] };
}

function buildCouponReply(locale: ConciergeLocale): ConciergeReply {
  const details = DEMO_COUPONS.map((coupon) =>
    locale === "bn"
      ? `${coupon.code} — ${coupon.descriptionBn}`
      : `${coupon.code} — ${coupon.descriptionEn}`
  ).join(" · ");

  const reply =
    locale === "bn"
      ? `সক্রিয় কুপন কোডগুলো: ${details}। ব্যাগ বা চেকআউটে কোডটি লিখুন — ছাড় অর্ডারের উপ-মোটের ওপর প্রযোজ্য।`
      : `Active coupon codes: ${details}. Enter a code in your bag or at checkout — the discount applies to the order subtotal.`;

  return { reply, intent: "coupon", source: "knowledge", matches: [] };
}

function buildBargainReply(locale: ConciergeLocale): ConciergeReply {
  const reply =
    locale === "bn"
      ? `যেকোনো পণ্যের পাতায় "দরদাম করুন · AI Dor-Dam" বাটনে চাপ দিন — দরদাম মোডাল খুলবে, সেখানে আপনার দাম বলুন। ফিরতি দামের পরও আপনার স্পষ্ট অনুমতি ছাড়া দাম বদলাবে না বা ব্যাগে কিছু যোগ হবে না।`
      : `Every product page has a "Dor-Dam · Bargain" button that opens the AI Dor-Dam modal — make an offer there and you'll get up to three fair counter-offers before deciding. I never change a price or add anything to your bag without your approval.`;

  return { reply, intent: "bargain", source: "knowledge", matches: [] };
}

function buildReturnPolicyReply(locale: ConciergeLocale): ConciergeReply {
  const reply =
    locale === "bn"
      ? `হাটে ৭ দিনের সহজ রিটার্ন ও এক্সচেঞ্জ সুবিধা আছে, সাথে সিওডিতে ওপেন-বক্স যাচাই। পণ্য ভাঙা বা ভুল এলে অর্ডার/সাপোর্ট পাতায় ছবিসহ ৪৮ ঘণ্টার মধ্যে জানান — যাচাইকৃত কারিগর বদল বা রিফান্ডের ব্যবস্থা করবেন। অব্যবহৃত পণ্য আসল প্যাকেজিংয়ে ৭ দিনের মধ্যে ফেরত দেওয়া যায়।`
      : `Haat offers a 7-Day Easy Return & Exchange guarantee with open-box COD inspection. If a piece arrives damaged or incorrect, share photos from your order/support page within 48 hours and the verified maker will arrange an exchange or refund. Unused items in original packaging can be returned within 7 days from your order page.`;

  return { reply, intent: "return_policy", source: "knowledge", matches: [] };
}

function refinementHint(locale: ConciergeLocale): string {
  return locale === "bn"
    ? "আরও নির্দিষ্ট করতে বাজেট, জেলা বা ক্যাটাগরি বলুন।"
    : "Tell me a budget, delivery district, or category to refine the picks.";
}

function budgetSuffix(budgetPaisa: number | null, locale: ConciergeLocale): string {
  if (budgetPaisa === null) return "";
  const amount = formatPrice(budgetPaisa, locale);
  return locale === "bn" ? ` ${amount}-এর মধ্যে` : ` under ${amount}`;
}

function buildProductSearchReply(input: {
  query: string;
  locale: ConciergeLocale;
  catalog: readonly ConciergeCatalogItem[];
  budgetPaisa: number | null;
}): ConciergeReply {
  const { query, locale, catalog, budgetPaisa } = input;
  const echo = sanitizeEchoTerms(query);
  const budget = budgetSuffix(budgetPaisa, locale);

  if (catalog.length === 0) {
    const reply =
      locale === "bn"
        ? `এই মুহূর্তে লাইভ ক্যাটালগে কোনো পণ্য নেই, তাই "${echo}" মেলানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন বা শপ পৃষ্ঠা ব্রাউজ করুন।`
        : `The live catalog is empty right now, so I couldn't match "${echo}". Please try again in a moment or browse the shop page.`;
    return { reply, intent: "product_search", source: "catalog", matches: [] };
  }

  const stripped = stripBudgetPhrases(query);
  const tokens = extractQueryTokens(stripped);
  const concepts = tokens.map(buildConcept);
  const fullMatcher = createSearchQueryMatcher(stripped);

  // Budget-only queries (e.g. "under 2000") surface affordable picks directly.
  if (concepts.length === 0) {
    if (budgetPaisa !== null) {
      const affordable = catalog.filter(
        (item) => item.basePricePaisa <= budgetPaisa
      );
      if (affordable.length > 0) {
        const picks = topRatedPicks(affordable).slice(0, 3);
        const reply =
          locale === "bn"
            ? `${formatPrice(budgetPaisa, "bn")}-এর মধ্যে আমাদের বাছাই: ${formatPickList(picks, "bn")}। ${refinementHint("bn")}`
            : `Top catalog picks for a budget up to ${formatPrice(budgetPaisa, "en")}: ${formatPickList(picks, "en")}. ${refinementHint("en")}`;
        return {
          reply,
          intent: "product_search",
          source: "catalog",
          matches: picks.map(toConciergeMatch),
        };
      }

      const cheapest = [...catalog].sort(
        (a, b) => a.basePricePaisa - b.basePricePaisa
      )[0];
      const reply =
        cheapest && locale === "bn"
          ? `দুঃখিত, ${formatPrice(budgetPaisa, "bn")}-এর মধ্যে কোনো পণ্য পাইনি। আমাদের সবচেয়ে সাশ্রয়ী পণ্য "${productTitle(cheapest, "bn")}" — ${formatPrice(cheapest.basePricePaisa, "bn")}। ${refinementHint("bn")}`
          : cheapest
            ? `I couldn't find anything under ${formatPrice(budgetPaisa, "en")}. Our most affordable item is "${productTitle(cheapest, "en")}" at ${formatPrice(cheapest.basePricePaisa, "en")}. ${refinementHint("en")}`
            : `I couldn't find anything under ${formatPrice(budgetPaisa, "en")}. ${refinementHint("en")}`;
      return { reply, intent: "product_search", source: "catalog", matches: [] };
    }

    const picks = topRatedPicks(catalog).slice(0, 3);
    const reply =
      locale === "bn"
        ? `"${echo}" এর জন্য নির্দিষ্ট কোনো কীওয়ার্ড পাইনি, তাই আমাদের বাছাইয়ের পণ্যগুলো দেখুন: ${formatPickList(picks, "bn")}। ${refinementHint("bn")}`
        : `I couldn't find an exact catalog match for "${echo}". Our top picks right now are: ${formatPickList(picks, "en")}. ${refinementHint("en")}`;
    return {
      reply,
      intent: "product_search",
      source: "catalog",
      matches: picks.map(toConciergeMatch),
    };
  }

  const scored: ScoredItem[] = [];
  catalog.forEach((item, index) => {
    const searchItem = toSearchMatchItem(item);
    const fullScore = fullMatcher(searchItem);
    let score = 0;
    let matchedConcepts = 0;

    for (const concept of concepts) {
      let bestForConcept = 0;
      for (const matcher of concept.matchers) {
        const value = matcher(searchItem);
        if (value > bestForConcept) bestForConcept = value;
      }
      if (bestForConcept > 0) {
        matchedConcepts++;
        score += bestForConcept;
      }
    }

    if (matchedConcepts > 0) {
      scored.push({
        item,
        index,
        score,
        fullScore,
        matchedConcepts,
        coverage: matchedConcepts / concepts.length,
      });
    }
  });

  scored.sort(compareScored);

  const withinBudget =
    budgetPaisa === null
      ? scored
      : scored.filter((entry) => entry.item.basePricePaisa <= budgetPaisa);

  if (scored.length === 0) {
    // No token matched any catalog item: acknowledge the query honestly and
    // offer real top-rated/featured picks plus refinement prompts.
    const affordable =
      budgetPaisa === null
        ? catalog
        : catalog.filter((item) => item.basePricePaisa <= budgetPaisa);

    if (affordable.length === 0 && budgetPaisa !== null) {
      const cheapest = [...catalog].sort(
        (a, b) => a.basePricePaisa - b.basePricePaisa
      )[0];
      const reply =
        locale === "bn"
          ? `"${echo}" এর জন্য ${formatPrice(budgetPaisa, "bn")}-এর মধ্যে কোনো পণ্য পাইনি। আমাদের সবচেয়ে সাশ্রয়ী পণ্য "${cheapest ? productTitle(cheapest, "bn") : ""}" — ${cheapest ? formatPrice(cheapest.basePricePaisa, "bn") : ""}। ${refinementHint("bn")}`
          : `I couldn't find a catalog match for "${echo}" under ${formatPrice(budgetPaisa, "en")}. Our most affordable item is "${cheapest ? productTitle(cheapest, "en") : ""}" at ${cheapest ? formatPrice(cheapest.basePricePaisa, "en") : ""}. ${refinementHint("en")}`;
      return { reply, intent: "product_search", source: "catalog", matches: [] };
    }

    const picks = topRatedPicks(affordable.length > 0 ? affordable : catalog).slice(0, 3);
    const reply =
      locale === "bn"
        ? `"${echo}"${budget} এর সাথে মিলছে এমন কোনো পণ্য পাইনি। সবচেয়ে কাছাকাছি বা আমাদের বাছাই: ${formatPickList(picks, "bn")}। ${refinementHint("bn")}`
        : `I couldn't find an exact match for "${echo}"${budget}. Closest picks from the catalog: ${formatPickList(picks, "en")}. ${refinementHint("en")}`;
    return {
      reply,
      intent: "product_search",
      source: "catalog",
      matches: picks.map(toConciergeMatch),
    };
  }

  if (withinBudget.length === 0 && budgetPaisa !== null) {
    const cheapest = [...scored].sort(
      (a, b) => a.item.basePricePaisa - b.item.basePricePaisa
    )[0];
    const closest = cheapest?.item;
    const reply =
      locale === "bn"
        ? `"${echo}" এর জন্য ${formatPrice(budgetPaisa, "bn")}-এর মধ্যে কিছু পাইনি। সবচেয়ে কাছাকাছি মিল "${closest ? productTitle(closest, "bn") : ""}" — ${closest ? formatPrice(closest.basePricePaisa, "bn") : ""}। ${refinementHint("bn")}`
        : `I couldn't find a match for "${echo}" under ${formatPrice(budgetPaisa, "en")}. The closest match is "${closest ? productTitle(closest, "en") : ""}" at ${closest ? formatPrice(closest.basePricePaisa, "en") : ""}. ${refinementHint("en")}`;
    return { reply, intent: "product_search", source: "catalog", matches: [] };
  }

  const picks = withinBudget.slice(0, 3).map((entry) => entry.item);
  const totalMatches = withinBudget.length;
  const best = withinBudget[0];
  const allTermsMatched = best ? best.matchedConcepts === concepts.length : false;
  const pickList = formatPickList(picks, locale);

  let reply: string;
  if (locale === "bn") {
    reply = allTermsMatched
      ? `"${echo}"${budget} এর জন্য ${localizeDigits(totalMatches, "bn")}টি পণ্য পেয়েছি: ${pickList}।`
      : `"${echo}"${budget} এর সব শব্দ হুবহু মেলাতে পারিনি, তবে সবচেয়ে কাছাকাছি পণ্যগুলো: ${pickList}। ${refinementHint("bn")}`;
  } else {
    reply = allTermsMatched
      ? `I found ${totalMatches} ${totalMatches === 1 ? "match" : "matches"} for "${echo}"${budget}: ${pickList}.`
      : `I couldn't match every word of "${echo}"${budget}, but the closest catalog matches are: ${pickList}. ${refinementHint("en")}`;
  }

  return {
    reply,
    intent: "product_search",
    source: "catalog",
    matches: picks.map(toConciergeMatch),
  };
}

export function buildConciergeReply(
  input: BuildConciergeReplyInput
): ConciergeReply {
  const query = input.query.trim().slice(0, 400);
  const locale = input.locale;
  const catalog = input.catalog;
  const intent = detectIntent(query);

  switch (intent) {
    case "greeting":
      return buildGreetingReply(locale, catalog);
    case "delivery":
      return buildDeliveryReply(query, locale);
    case "coupon":
      return buildCouponReply(locale);
    case "bargain":
      return buildBargainReply(locale);
    case "return_policy":
      return buildReturnPolicyReply(locale);
    case "product_search":
    default: {
      const budgetPaisa = extractBudgetMaxPaisa(query);
      return buildProductSearchReply({
        query,
        locale,
        catalog,
        budgetPaisa,
      });
    }
  }
}
