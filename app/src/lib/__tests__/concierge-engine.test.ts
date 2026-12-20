import { describe, expect, it } from "vitest";
import {
  ALL_DEMO_PRODUCTS,
  DEMO_CATEGORIES,
} from "@/modules/catalog/demo-catalog";
import {
  buildConciergeReply,
  conciergeRequestSchema,
  detectIntent,
  extractBudgetMaxPaisa,
  type ConciergeCatalogItem,
} from "../concierge-engine";

const categoryBySlug = new Map(DEMO_CATEGORIES.map((cat) => [cat.slug, cat]));

const catalog: ConciergeCatalogItem[] = ALL_DEMO_PRODUCTS.map((product) => {
  const category = categoryBySlug.get(product.categorySlug);
  return {
    id: product.id,
    slug: product.slug,
    titleEn: product.titleEn,
    titleBn: product.titleBn,
    basePricePaisa: product.pricePaisa,
    categorySlug: product.categorySlug,
    categoryNameEn: category?.nameEn ?? product.categorySlug,
    categoryNameBn: category?.nameBn ?? "",
    craftOriginEn: product.craftOriginEn,
    craftOriginBn: product.craftOriginBn,
    makerEn: product.makerEn,
    heroUrl: product.heroImage,
    rating: product.rating,
    reviewCount: product.reviewCount,
  };
});

describe("conciergeRequestSchema", () => {
  it("trims query, defaults locale to en and enforces bounds", () => {
    expect(conciergeRequestSchema.parse({ query: "  saree  " })).toEqual({
      query: "saree",
      locale: "en",
    });
    expect(
      conciergeRequestSchema.parse({ query: "শাড়ি", locale: "bn" })
    ).toEqual({ query: "শাড়ি", locale: "bn" });

    expect(conciergeRequestSchema.safeParse({ query: "   " }).success).toBe(false);
    expect(conciergeRequestSchema.safeParse({ query: "x".repeat(401) }).success).toBe(false);
    expect(
      conciergeRequestSchema.safeParse({ query: "saree", locale: "fr" }).success
    ).toBe(false);
  });

  it("rejects unknown keys", () => {
    expect(
      conciergeRequestSchema.safeParse({ query: "saree", extra: true }).success
    ).toBe(false);
  });
});

describe("extractBudgetMaxPaisa", () => {
  it("parses English budget phrasing", () => {
    expect(extractBudgetMaxPaisa("under 2000")).toBe(200_000);
    expect(extractBudgetMaxPaisa("below ৳3,500")).toBe(350_000);
    expect(extractBudgetMaxPaisa("budget 1500")).toBe(150_000);
    expect(extractBudgetMaxPaisa("saree within tk 4,200")).toBe(420_000);
    expect(extractBudgetMaxPaisa("gift under 2.5k")).toBe(250_000);
  });

  it("parses Bangla digits and taka phrasing", () => {
    expect(extractBudgetMaxPaisa("২৫০০ টাকার নিচে")).toBe(250_000);
    expect(extractBudgetMaxPaisa("৳৪,৫০০ টাকার মধ্যে শাড়ি")).toBe(450_000);
    expect(extractBudgetMaxPaisa("বাজেট ১৫০০")).toBe(150_000);
    expect(extractBudgetMaxPaisa("টাকার মধ্যে ২০০০")).toBe(200_000);
  });

  it("returns null when no explicit budget cue exists", () => {
    expect(extractBudgetMaxPaisa("Dhaka summer panjabi")).toBeNull();
    expect(extractBudgetMaxPaisa("EID15 coupon")).toBeNull();
    expect(extractBudgetMaxPaisa("delivery koto din Sylhet")).toBeNull();
    expect(extractBudgetMaxPaisa("")).toBeNull();
  });
});

describe("detectIntent", () => {
  it("detects each supported intent", () => {
    expect(detectIntent("Assalamu Alaikum")).toBe("greeting");
    expect(detectIntent("হ্যালো")).toBe("greeting");
    expect(detectIntent("Tangail saree Sylhet e delivery koto din?")).toBe("delivery");
    expect(detectIntent("ডেলিভারি কত দিন লাগে?")).toBe("delivery");
    expect(detectIntent("any coupon code?")).toBe("coupon");
    expect(detectIntent("EID15 আছে কি?")).toBe("coupon");
    expect(detectIntent("dor dam kore din")).toBe("bargain");
    expect(detectIntent("দরদাম করা যাবে?")).toBe("bargain");
    expect(detectIntent("return policy ki?")).toBe("return_policy");
    expect(detectIntent("ফেরত দেওয়া যাবে?")).toBe("return_policy");
    expect(detectIntent("tangail saree under 2000")).toBe("product_search");
    expect(detectIntent("return gift under 2000")).toBe("product_search");
  });

  it("does not treat a greeting plus a product request as pure greeting", () => {
    expect(detectIntent("Hello, need a panjabi under 2500")).toBe("product_search");
  });
});

describe("buildConciergeReply", () => {
  it("greets warmly with dynamic catalog stats", () => {
    const result = buildConciergeReply({
      query: "Assalamu Alaikum",
      locale: "en",
      catalog,
    });
    const categoryCount = new Set(catalog.map((item) => item.categorySlug)).size;

    expect(result.intent).toBe("greeting");
    expect(result.source).toBe("catalog");
    expect(result.matches).toEqual([]);
    expect(result.reply).toContain(String(catalog.length));
    expect(result.reply).toContain(String(categoryCount));
    expect(result.reply).toContain("64");

    const bn = buildConciergeReply({
      query: "হ্যালো",
      locale: "bn",
      catalog,
    });
    expect(bn.intent).toBe("greeting");
    expect(bn.reply).toContain("কনসিয়ার্জ");
  });

  it("answers delivery queries with district estimates and free-shipping threshold", () => {
    const dhaka = buildConciergeReply({
      query: "Deliver to Dhaka how many days?",
      locale: "en",
      catalog,
    });
    expect(dhaka.intent).toBe("delivery");
    expect(dhaka.source).toBe("knowledge");
    expect(dhaka.reply).toContain("1-2 working days");
    expect(dhaka.reply).toContain("৳70");
    expect(dhaka.reply).toContain("3-5 working days");
    expect(dhaka.reply).toContain("৳130");
    expect(dhaka.reply).toContain("৳2,500");
    expect(dhaka.reply).toContain("per seller");

    const sylhet = buildConciergeReply({
      query: "Tangail saree Sylhet e delivery koto din?",
      locale: "en",
      catalog,
    });
    expect(sylhet.intent).toBe("delivery");
    expect(sylhet.reply).toContain("Sylhet");
    expect(sylhet.reply).toContain("3-5 working days");
    expect(sylhet.reply).toContain("৳130");

    const bn = buildConciergeReply({
      query: "সিলেটে ডেলিভারি কত দিন?",
      locale: "bn",
      catalog,
    });
    expect(bn.reply).toContain("সিলেট");
    expect(bn.reply).toContain("৩-৫");
    expect(bn.reply).toContain("৳১৩০");
  });

  it("mentions both real coupon codes with their thresholds", () => {
    const result = buildConciergeReply({
      query: "any discount coupon?",
      locale: "en",
      catalog,
    });
    expect(result.intent).toBe("coupon");
    expect(result.source).toBe("knowledge");
    expect(result.reply).toContain("EID15");
    expect(result.reply).toContain("BOISHAKH10");
    expect(result.reply).toContain("15%");
    expect(result.reply).toContain("৳1,500");
    expect(result.reply).toContain("৳1,000");
    expect(result.reply).toContain("10%");
    expect(result.reply).toContain("৳500");

    const bn = buildConciergeReply({
      query: "কুপন কোড আছে?",
      locale: "bn",
      catalog,
    });
    expect(bn.reply).toContain("EID15");
    expect(bn.reply).toContain("BOISHAKH10");
    expect(bn.reply).toContain("৳১,৫০০");
  });

  it("points bargain queries to the Dor-Dam modal on product pages", () => {
    const result = buildConciergeReply({
      query: "dor dam kore dao",
      locale: "en",
      catalog,
    });
    expect(result.intent).toBe("bargain");
    expect(result.source).toBe("knowledge");
    expect(result.reply).toContain("Dor-Dam");
    expect(result.reply.toLowerCase()).toContain("modal");
    expect(result.reply.toLowerCase()).toContain("product page");

    const bn = buildConciergeReply({
      query: "দরদাম করা যাবে?",
      locale: "bn",
      catalog,
    });
    expect(bn.intent).toBe("bargain");
    expect(bn.reply).toContain("দরদাম");
    expect(bn.reply).toContain("Dor-Dam");
  });

  it("explains the return policy without matching a product", () => {
    const result = buildConciergeReply({
      query: "return policy ki?",
      locale: "en",
      catalog,
    });
    expect(result.intent).toBe("return_policy");
    expect(result.source).toBe("knowledge");
    expect(result.reply).toContain("7-Day");
    expect(result.reply).toContain("Return");
    expect(result.matches).toEqual([]);
  });

  it("matches real catalog products with typo tolerance and budget filtering", () => {
    const result = buildConciergeReply({
      query: "tangail jamdanee saree under 5000",
      locale: "en",
      catalog,
    });
    expect(result.intent).toBe("product_search");
    expect(result.source).toBe("catalog");
    expect(result.matches.length).toBeGreaterThan(0);
    expect(result.matches.length).toBeLessThanOrEqual(3);
    for (const match of result.matches) {
      expect(match.pricePaisa).toBeLessThanOrEqual(500_000);
    }
    expect(result.matches[0]?.slug).toContain("jamdani");
    expect(result.reply.toLowerCase()).toContain("jamdani");
  });

  it("matches Bangla queries, makers, colors and materials", () => {
    const bangla = buildConciergeReply({
      query: "ঢাকার গরমের জন্য ৳৪,৫০০ টাকার মধ্যে টাঙ্গাইল শাড়ি",
      locale: "bn",
      catalog,
    });
    expect(bangla.matches.length).toBeGreaterThan(0);
    for (const match of bangla.matches) {
      expect(match.pricePaisa).toBeLessThanOrEqual(450_000);
    }
    expect(bangla.matches.some((match) => match.slug.includes("tangail"))).toBe(true);

    const maker = buildConciergeReply({
      query: "Padma Kantha Guild kantha",
      locale: "en",
      catalog,
    });
    expect(maker.matches.length).toBeGreaterThan(0);
    expect(maker.matches[0]?.sellerName).toBe("Padma Kantha Guild");

    const color = buildConciergeReply({
      query: "blue indigo saree",
      locale: "en",
      catalog,
    });
    expect(color.matches.length).toBeGreaterThan(0);
    expect(
      color.matches.some((match) => match.titleEn.toLowerCase().includes("indigo"))
    ).toBe(true);
  });

  it("filters strictly by budget and is honest when nothing fits", () => {
    const afford = buildConciergeReply({
      query: "honey under 1200",
      locale: "en",
      catalog,
    });
    expect(afford.matches.length).toBeGreaterThan(0);
    for (const match of afford.matches) {
      expect(match.pricePaisa).toBeLessThanOrEqual(120_000);
    }
    expect(afford.reply).toContain("৳1,200");

    const tooLow = buildConciergeReply({
      query: "saree under 100",
      locale: "en",
      catalog,
    });
    expect(tooLow.matches).toEqual([]);
    expect(tooLow.reply.toLowerCase()).toContain("couldn't find");
    expect(tooLow.reply).toContain("৳100");
    expect(tooLow.reply.toLowerCase()).toContain("budget");
    expect(tooLow.reply.toLowerCase()).toContain("category");
  });

  it("acknowledges unmatched queries honestly and suggests real picks", () => {
    const first = buildConciergeReply({
      query: "zxqvbn plush toy",
      locale: "en",
      catalog,
    });
    expect(first.intent).toBe("product_search");
    expect(first.source).toBe("catalog");
    expect(first.reply).toContain("zxqvbn");
    expect(first.reply.toLowerCase()).toContain("couldn't find");
    expect(first.reply.toLowerCase()).toContain("budget");
    expect(first.reply.toLowerCase()).toContain("district");
    expect(first.reply.toLowerCase()).toContain("category");
    expect(first.matches.length).toBeGreaterThan(0);
    for (const match of first.matches) {
      expect(catalog.some((item) => item.id === match.id && item.slug === match.slug)).toBe(true);
    }

    const second = buildConciergeReply({
      query: "quantum submarine",
      locale: "en",
      catalog,
    });
    expect(second.reply).toContain("quantum submarine");
    expect(second.reply).not.toBe(first.reply);
  });

  it("produces distinct replies for distinct intents and queries", () => {
    const queries = [
      "Assalamu Alaikum",
      "delivery to Sylhet koto din",
      "coupon code",
      "dor dam",
      "return policy",
      "tangail saree under 2500",
      "honey",
      "zxqvbn",
    ];
    const replies = queries.map(
      (query) => buildConciergeReply({ query, locale: "en", catalog }).reply
    );
    expect(new Set(replies).size).toBe(queries.length);
  });

  it("returns exactly the public match projection and scrubs PII from echoed terms", () => {
    const result = buildConciergeReply({
      query: "saree my phone 01712345678 email buyer@example.com",
      locale: "en",
      catalog,
    });
    expect(result.matches.length).toBeGreaterThan(0);
    const first = result.matches[0];
    expect(first).toBeDefined();
    if (!first) return;
    expect(Object.keys(first).sort()).toEqual([
      "categorySlug",
      "id",
      "imageUrl",
      "pricePaisa",
      "sellerName",
      "slug",
      "titleBn",
      "titleEn",
    ]);
    expect(result.reply).not.toContain("01712345678");
    expect(result.reply).not.toContain("buyer@example.com");
    expect(result.reply).toContain("[redacted]");
  });
});
