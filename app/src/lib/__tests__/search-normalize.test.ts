import { describe, expect, it } from "vitest";
import {
  normalizeSearchQuery,
  scoreProductSearchMatch,
  type SearchMatchItem,
} from "../search-normalize";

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
});
