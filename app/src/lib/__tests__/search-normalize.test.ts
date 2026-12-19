import { describe, expect, it } from "vitest";
import {
  createSearchQueryMatcher,
  normalizeSearchQuery,
  scoreProductSearchMatch,
  type SearchMatchItem,
} from "../search-normalize";
import {
  ALL_DEMO_PRODUCTS,
  DEMO_CATEGORIES,
  type DemoProduct,
} from "@/modules/catalog/demo-catalog";

describe("normalizeSearchQuery", () => {
  it("maps Banglish transliterations and synonyms to canonical craft terms", () => {
    const cases: Array<[string, string]> = [
      ["shari", "saree"],
      ["sari", "saree"],
      ["sharee", "saree"],
      ["jamdani", "jamdani"],
      ["jamdanee", "jamdani"],
      ["kansha", "kansa"],
      ["kasha", "kansa"],
      ["kansa", "kansa"],
      ["nakshi", "nakshi"],
      ["nokshi", "nakshi"],
      ["naksha", "nakshi"],
      ["kantha", "kantha"],
      ["katha", "kantha"],
      ["teracota", "terracotta"],
      ["terracota", "terracotta"],
      ["mati", "terracotta"],
      ["panjabi", "panjabi"],
      ["punjabi", "panjabi"],
      ["tangail", "tangail"],
      ["tangile", "tangail"],
      ["rajshahi", "rajshahi"],
      ["sylhet", "sylhet"],
      ["sylheti", "sylhet"],
      ["cha", "tea"],
      ["tea", "tea"],
      ["honey", "honey"],
      ["modhu", "honey"],
      ["pottery", "pottery"],
      ["mitti", "pottery"],
      ["leather", "leather"],
      ["chamra", "leather"],
      ["brass", "brass"],
      ["pitol", "brass"],
      ["muslin", "muslin"],
      ["moslin", "muslin"],
      ["jewelry", "jewelry"],
      ["goyna", "jewelry"],
    ];

    for (const [input, expected] of cases) {
      const result = normalizeSearchQuery(input);
      expect(result.normalized, input).toBe(expected);
      expect(result.expandedTerms, input).toContain(expected);
    }
  });

  it("normalizes multi-word queries, casing, punctuation, and possessive tokens", () => {
    expect(normalizeSearchQuery("  Tangail   SHARI ").normalized).toBe("tangail saree");
    expect(normalizeSearchQuery("saree's & (cotton)").normalized).toBe("saree cotton");
    expect(normalizeSearchQuery("nokshi   katha").normalized).toBe("nakshi kantha");
    expect(normalizeSearchQuery("")).toEqual({ normalized: "", expandedTerms: [] });
    expect(normalizeSearchQuery("   & () ")).toEqual({ normalized: "", expandedTerms: [] });
  });

  it("expands canonical terms with Bangla script equivalents", () => {
    const result = normalizeSearchQuery("shari");
    expect(result.normalized).toBe("saree");
    expect(result.expandedTerms).toContain("saree");
    expect(result.expandedTerms).toContain("শাড়ি");
    expect(result.expandedTerms).toContain("shari");
    expect(new Set(result.expandedTerms).size).toBe(result.expandedTerms.length);

    const tea = normalizeSearchQuery("cha");
    expect(tea.normalized).toBe("tea");
    expect(tea.expandedTerms).toContain("চা");
    expect(tea.expandedTerms).toContain("tea");
  });

  it("maps Bangla script queries to canonical terms while keeping Bangla variants", () => {
    const result = normalizeSearchQuery("জামদানি শাড়ি");
    expect(result.normalized).toBe("jamdani saree");
    expect(result.expandedTerms).toContain("জামদানি");
    expect(result.expandedTerms).toContain("শাড়ি");
    expect(result.expandedTerms).toContain("jamdani");
    expect(result.expandedTerms).toContain("saree");

    expect(normalizeSearchQuery("নকশী কাঁথা").normalized).toBe("nakshi kantha");
    expect(normalizeSearchQuery("টেরাকোটা").normalized).toBe("terracotta");
    expect(normalizeSearchQuery("মাটি").normalized).toBe("terracotta");
    expect(normalizeSearchQuery("কাঁসা").normalized).toBe("kansa");
    expect(normalizeSearchQuery("মধু").normalized).toBe("honey");
    expect(normalizeSearchQuery("চা").normalized).toBe("tea");
    expect(normalizeSearchQuery("গয়না").normalized).toBe("jewelry");
  });

  it("corrects common typos via aliases and edit-distance fallback", () => {
    expect(normalizeSearchQuery("jamdni").normalized).toBe("jamdani");
    expect(normalizeSearchQuery("terracotaa").normalized).toBe("terracotta");
    expect(normalizeSearchQuery("tangile").normalized).toBe("tangail");
    expect(normalizeSearchQuery("moslin").normalized).toBe("muslin");
    expect(normalizeSearchQuery("goyna").normalized).toBe("jewelry");
  });
});

const jamdaniSaree: SearchMatchItem = {
  titleEn: "Tangail Kora & Indigo Jamdani Saree",
  titleBn: "টাঙ্গাইল কোরা ও নীল জামদানি শাড়ি",
  categoryNameEn: "Handloom & Jamdani",
  categoryNameBn: "তাঁত ও জামদানি",
  district: "Delduar, Tangail",
  slug: "tangail-kora-indigo-jamdani-saree",
};

const nakshiKantha: SearchMatchItem = {
  titleEn: "Jessore Hand-Stitched Nakshi Kantha Throw",
  titleBn: "যশোরের হাতে সেলাই নকশী কাঁথা থ্রো",
  categoryNameEn: "Kantha & Living",
  categoryNameBn: "কাঁথা ও অন্দরসজ্জা",
  district: "Jhikargacha, Jashore",
  slug: "jessore-nakshi-kantha-cotton-throw",
};

const terracottaKettle: SearchMatchItem = {
  titleEn: "Dhamrai Terracotta Kettle & Sylhet Tea Pairing",
  titleBn: "ধামরাই পোড়ামাটির কেটলি ও সিলেটের চা সেট",
  categoryNameEn: "Terracotta Pottery",
  categoryNameBn: "পোড়ামাটি ও মৃৎশিল্প",
  district: "Dhamrai & Sreemangal",
  slug: "dhamrai-terracotta-sylhet-tea-set",
};

const kansaBowl: SearchMatchItem = {
  titleEn: "Kansa Rice & Curry Bowl Set (6 Pieces)",
  titleBn: "কাঁসার ভাত ও তরকারি বাটি সেট",
  categoryNameEn: "Dhamrai Metal & Clay",
  categoryNameBn: "ধামরাই কাঁসা ও মাটি",
  district: "Dhamrai, Dhaka",
  slug: "kansa-rice-curry-bowl-set",
};

const unrelated: SearchMatchItem = {
  titleEn: "Dhamrai Hand-Beaten Brass Table Lamp",
  titleBn: "ধামরাই হাতে পেটানো পিতলের প্রদীপ",
  categoryNameEn: "Dhamrai Metal & Clay",
  categoryNameBn: "ধামরাই কাঁসা ও মাটি",
  district: "Dhamrai, Dhaka",
  slug: "dhamrai-lost-wax-brass-lamp",
};

describe("scoreProductSearchMatch", () => {
  it("matches Banglish and typo queries against English and Bangla titles", () => {
    expect(scoreProductSearchMatch("shari", jamdaniSaree)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("jamdanee", jamdaniSaree)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("nokshi", nakshiKantha)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("katha", nakshiKantha)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("teracota", terracottaKettle)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("kansha", kansaBowl)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("kansa", kansaBowl)).toBeGreaterThan(0);
  });

  it("matches Bangla script queries and keeps unrelated products at zero", () => {
    expect(scoreProductSearchMatch("জামদানি শাড়ি", jamdaniSaree)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("নকশী কাঁথা", nakshiKantha)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("ধামরাই পোড়ামাটির", terracottaKettle)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("জামদানি শাড়ি", unrelated)).toBe(0);
    expect(scoreProductSearchMatch("zzzz-no-match", jamdaniSaree)).toBe(0);
    expect(scoreProductSearchMatch("", jamdaniSaree)).toBe(0);
    expect(scoreProductSearchMatch("   ", jamdaniSaree)).toBe(0);
  });

  it("falls back to bigram/trigram fuzzy matching when exact substring misses", () => {
    expect(scoreProductSearchMatch("kettel", terracottaKettle)).toBeGreaterThan(0);
    expect(scoreProductSearchMatch("terakotta", terracottaKettle)).toBeGreaterThan(0);
  });

  it("matches district and slug fields while ranking title matches highest", () => {
    const slugOnly: SearchMatchItem = {
      titleEn: "Handloom Cotton Throw",
      titleBn: "হ্যান্ডলুম সুতি থ্রো",
      slug: "jamdani-inspired-throw",
    };
    const categoryOnly: SearchMatchItem = {
      titleEn: "Festival Gift Box",
      titleBn: "উৎসবের উপহার বাক্স",
      categoryNameEn: "Handloom & Jamdani",
      slug: "festival-gift-box",
    };

    const titleScore = scoreProductSearchMatch("jamdani", jamdaniSaree);
    const slugScore = scoreProductSearchMatch("jamdani", slugOnly);
    const categoryScore = scoreProductSearchMatch("jamdani", categoryOnly);

    expect(titleScore).toBeGreaterThan(slugScore);
    expect(slugScore).toBeGreaterThan(0);
    expect(categoryScore).toBeGreaterThan(0);
    expect(titleScore).toBeGreaterThan(categoryScore);

    const districtOnly: SearchMatchItem = {
      titleEn: "Handwoven Cotton Throw",
      titleBn: "হাতে বোনা সুতি থ্রো",
      district: "Delduar, Tangail",
    };
    expect(scoreProductSearchMatch("tangail", districtOnly)).toBeGreaterThan(0);
  });

  it("ranks exact phrase matches above scattered token matches", () => {
    const exact: SearchMatchItem = {
      titleEn: "Jamdani Saree",
      titleBn: "জামদানি শাড়ি",
    };
    const scattered: SearchMatchItem = {
      titleEn: "Jamdani Border Cotton Saree",
      titleBn: "জামদানি পাড় সুতি শাড়ি",
    };
    expect(scoreProductSearchMatch("jamdani saree", exact)).toBeGreaterThan(
      scoreProductSearchMatch("jamdani saree", scattered)
    );
    expect(scoreProductSearchMatch("jamdani saree", scattered)).toBeGreaterThan(0);
  });

  it("caps repeated query words: 'jamdani ' x10 scores fast like 'jamdani'", () => {
    const repeatedQuery = "jamdani ".repeat(10);

    // P1-1 regression: every duplicate token used to re-run ~15 variants x 6
    // fields per catalog item (459ms of blocking CPU per uncached request on a
    // 250-item DB page). Measure both queries the same way so the repeated
    // query must stay in the same ballpark as the single-word query.
    const measureScores = (query: string): number => {
      const startedAt = performance.now();
      for (const product of ALL_DEMO_PRODUCTS) {
        scoreProductSearchMatch(query, toMatchItem(product));
      }
      return performance.now() - startedAt;
    };

    // Warm up the JIT, then keep the best of two rounds to cut timing noise.
    measureScores(repeatedQuery);
    measureScores("jamdani");
    const repeatedMs = Math.min(
      measureScores(repeatedQuery),
      measureScores(repeatedQuery)
    );
    const singleMs = Math.min(
      measureScores("jamdani"),
      measureScores("jamdani")
    );

    // Fast in absolute terms, and only a fraction of the single-word query —
    // pre-fix this was ~1.55x, with deduplicated tokens it is ~1.05x.
    expect(repeatedMs).toBeLessThan(500);
    expect(repeatedMs).toBeLessThan(singleMs * 1.3);

    const repeatedScores = ALL_DEMO_PRODUCTS.map((product) =>
      scoreProductSearchMatch(repeatedQuery, toMatchItem(product))
    );
    const singleScores = ALL_DEMO_PRODUCTS.map((product) =>
      scoreProductSearchMatch("jamdani", toMatchItem(product))
    );

    // Same result set: exactly the products matched by "jamdani" are matched
    // by the repeated query (score > 0 requires every unique token to match).
    expect(repeatedScores.map((score) => score > 0)).toEqual(
      singleScores.map((score) => score > 0)
    );
    expect(singleScores.some((score) => score > 0)).toBe(true);

    // Same match score where the exact-phrase bonus (which keeps the original
    // token order) cannot apply: a slug-only match has no title phrase.
    const slugOnly: SearchMatchItem = {
      titleEn: "Handloom Cotton Throw",
      titleBn: "হ্যান্ডলুম সুতি থ্রো",
      slug: "jamdani-inspired-throw",
    };
    const repeatedSlugScore = scoreProductSearchMatch(repeatedQuery, slugOnly);
    expect(repeatedSlugScore).toBeGreaterThan(0);
    expect(repeatedSlugScore).toBe(scoreProductSearchMatch("jamdani", slugOnly));
  });
});

const CATEGORY_BY_SLUG = new Map(DEMO_CATEGORIES.map((category) => [category.slug, category]));

/** Mirrors the fields the storefront/suggestion routes actually score. */
function toMatchItem(product: DemoProduct): SearchMatchItem {
  const category = CATEGORY_BY_SLUG.get(product.categorySlug);
  return {
    titleEn: product.titleEn,
    titleBn: product.titleBn,
    categoryNameEn: category?.nameEn ?? product.categorySlug.replace(/-/g, " "),
    categoryNameBn: category?.nameBn,
    district: `${product.craftOriginEn} ${product.craftOriginBn}`,
    slug: product.slug,
  };
}

function matchedProducts(query: string): DemoProduct[] {
  const matcher = createSearchQueryMatcher(query);
  return ALL_DEMO_PRODUCTS.filter((product) => matcher(toMatchItem(product)) > 0);
}

describe("search precision against ALL_DEMO_PRODUCTS", () => {
  it("keeps 'kansa' on a small, genuinely relevant result set", () => {
    const matches = matchedProducts("kansa");
    const slugs = matches.map((product) => product.slug);

    // Was 83 of 108 before the precision fixes.
    expect(matches.length).toBeLessThan(25);
    expect(matches.length).toBeGreaterThan(0);
    expect(slugs).toContain("kansa-thali-set");
    expect(slugs).toContain("hand-beaten-kansa-bala-bangles");
    // Pure leather/kantha pieces are not bronze craft.
    expect(slugs).not.toContain("full-grain-leather-belt-brass-buckle");
    expect(slugs).not.toContain("nakshi-kantha-queen-bedspread");
  });

  it("never matches short tokens ('tea' / 'cha') inside Jhikargacha or Kantha words", () => {
    const kanthaItems = ALL_DEMO_PRODUCTS.filter((product) =>
      /kantha|jhikargacha/i.test(`${product.slug} ${product.craftOriginEn}`)
      // Shared gift boxes that really do contain tea stay out of scope.
    ).filter((product) => !/\btea\b/i.test(`${product.titleEn} ${product.slug}`));

    expect(kanthaItems.length).toBeGreaterThan(5);

    for (const product of kanthaItems) {
      const item = toMatchItem(product);
      expect(scoreProductSearchMatch("tea", item), product.slug).toBe(0);
      expect(scoreProductSearchMatch("cha", item), product.slug).toBe(0);
      expect(scoreProductSearchMatch("চা", item), product.slug).toBe(0);
    }
  });

  it("does not let 'indigo' reach Mustard Oil or 'mango' reach Kansa Bala", () => {
    const indigoSlugs = matchedProducts("indigo").map((product) => product.slug);
    expect(indigoSlugs).not.toContain("cold-pressed-satkhira-mustard-oil");
    expect(indigoSlugs).toContain("bengal-indigo-kantha-eid-panjabi");

    const mangoSlugs = matchedProducts("mango").map((product) => product.slug);
    expect(mangoSlugs).not.toContain("hand-beaten-kansa-bala-bangles");
    expect(mangoSlugs).toContain("rajshahi-sun-dried-mango-leather");
  });

  it("keeps 'chat' out of the tea vocabulary entirely", () => {
    expect(normalizeSearchQuery("chat").normalized).toBe("chat");

    const teaItem = toMatchItem(
      ALL_DEMO_PRODUCTS.find((product) => product.slug === "sreemangal-orthodox-black-tea")!
    );
    expect(scoreProductSearchMatch("chat", teaItem)).toBe(0);

    for (const product of matchedProducts("chat")) {
      expect(/\btea\b/i.test(`${product.titleEn} ${product.slug}`)).toBe(false);
    }
  });

  it("createSearchQueryMatcher normalizes once and matches like scoreProductSearchMatch", () => {
    const matcher = createSearchQueryMatcher("  Nokshi   Katha ");
    expect(matcher.normalized).toBe("nakshi kantha");

    for (const product of ALL_DEMO_PRODUCTS.slice(0, 20)) {
      const item = toMatchItem(product);
      expect(matcher(item), product.slug).toBe(
        scoreProductSearchMatch("  Nokshi   Katha ", item)
      );
    }

    expect(createSearchQueryMatcher("").normalized).toBe("");
    const sample = ALL_DEMO_PRODUCTS.find(
      (product) => product.slug === "kansa-thali-set"
    );
    expect(sample).toBeDefined();
    expect(createSearchQueryMatcher("   & () ")(toMatchItem(sample!))).toBe(0);
  });
});
