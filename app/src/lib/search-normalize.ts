/**
 * Pure search normalization + ranking helpers (P2-03 / FR-CAT-03).
 *
 * Shared by the server suggestion route and the client ShopCatalog so English,
 * Bangla and Banglish (Romanized Bangla) queries resolve to the same canonical
 * craft vocabulary. Safe to import from client components (no server-only).
 */

export interface NormalizedSearchQuery {
  normalized: string;
  expandedTerms: string[];
}

export interface SearchMatchItem {
  titleEn: string;
  titleBn: string;
  categoryNameEn?: string;
  categoryNameBn?: string;
  district?: string;
  slug?: string;
}

interface TermGroup {
  canonical: string;
  aliases: readonly string[];
  bangla: readonly string[];
}

const TERM_GROUPS: readonly TermGroup[] = [
  {
    canonical: "saree",
    aliases: ["shari", "sari", "sharee", "sharey", "sarees", "sare", "sarey", "shary"],
    bangla: ["শাড়ি", "শাড়ী", "শারি", "শাড়ির"],
  },
  {
    canonical: "jamdani",
    aliases: ["jamdanee", "jamdany", "jamdhani", "jamdni", "jamdanii", "jamdaani", "jamdanis"],
    bangla: ["জামদানি", "জামদানী", "জামদানির"],
  },
  {
    canonical: "kansa",
    aliases: ["kansha", "kasha", "kansa", "kaansa", "kancha", "kanshaa"],
    bangla: ["কাঁসা", "কাসা", "কাঁসার"],
  },
  {
    canonical: "nakshi",
    aliases: ["nokshi", "naksha", "noksha", "nakshy", "nokshy", "nokhsi", "nakshi"],
    bangla: ["নকশী", "নকশা", "নকশীর", "নকশি"],
  },
  {
    canonical: "kantha",
    aliases: ["katha", "kanthaa", "kaantha", "kanthas", "kanta"],
    bangla: ["কাঁথা", "কাথা", "কাঁথার"],
  },
  {
    canonical: "terracotta",
    aliases: ["teracota", "terracota", "terakota", "terakotta", "teracotta", "mati", "matir", "matti"],
    bangla: ["টেরাকোটা", "মাটি", "মাটির", "পোড়ামাটি", "পোড়ামাটির"],
  },
  {
    canonical: "panjabi",
    aliases: ["punjabi", "panjabee", "ponjabi", "panjaby", "punjabee"],
    bangla: ["পাঞ্জাবি", "পাঞ্জাবী", "পাঞ্জাবির"],
  },
  {
    canonical: "tangail",
    aliases: ["tangile", "tangayl", "tangaile", "tangail"],
    bangla: ["টাঙ্গাইল", "টাংগাইল", "টাঙ্গাইলের"],
  },
  {
    canonical: "rajshahi",
    aliases: ["rajshahy", "rajshai", "rajshahee", "rajshahi"],
    bangla: ["রাজশাহী", "রাজশাহীর"],
  },
  {
    canonical: "sylhet",
    aliases: ["sylheti", "sileti", "silet", "sylhety", "silhet", "sylhet"],
    bangla: ["সিলেট", "সিলেটি", "সিলেটের"],
  },
  {
    canonical: "tea",
    aliases: ["cha", "chaa", "chai", "teas", "tea"],
    bangla: ["চা", "চায়ের"],
  },
  {
    canonical: "honey",
    aliases: ["modhu", "modu", "madhu", "mahu", "honeys", "honey"],
    bangla: ["মধু", "মধুর"],
  },
  {
    canonical: "pottery",
    aliases: ["mitti", "miti", "clay", "ceramic", "ceramics", "earthenware", "potteries"],
    bangla: ["মৃৎশিল্প", "মৃৎপাত্র", "পটারি"],
  },
  {
    canonical: "leather",
    aliases: ["chamra", "chamda", "chorma", "lether", "ledder", "leathers"],
    bangla: ["চামড়া", "চামড়ার", "চর্ম", "চর্মশিল্প"],
  },
  {
    canonical: "brass",
    aliases: ["pitol", "pital", "peetal", "brass"],
    bangla: ["পিতল", "পিতলের", "পিত্তল"],
  },
  {
    canonical: "muslin",
    aliases: ["moslin", "mosleen", "muslinn", "mosline", "muslins"],
    bangla: ["মসলিন", "মসলিনের"],
  },
  {
    canonical: "jewelry",
    aliases: ["goyna", "goina", "gahana", "jwellery", "jewellery", "jewelery", "jewellary", "ornaments"],
    bangla: ["গয়না", "গহনা", "অলংকার", "গয়নার"],
  },
  {
    canonical: "dhaka",
    aliases: ["dhakai", "dhaka", "daccai", "dakai"],
    bangla: ["ঢাকা", "ঢাকাই"],
  },
  {
    canonical: "jashore",
    aliases: ["jessore", "jashore", "joshore", "zashore"],
    bangla: ["যশোর", "যশোরের"],
  },
  {
    canonical: "dhamrai",
    aliases: ["dhamrai", "dhamray", "dhamraii"],
    bangla: ["ধামরাই", "ধামরাইয়ের"],
  },
  {
    canonical: "kora",
    aliases: ["kora", "khora", "koraa"],
    bangla: ["কোরা"],
  },
  {
    canonical: "indigo",
    aliases: ["nil", "indigo", "neel"],
    bangla: ["নীল"],
  },
  {
    canonical: "silk",
    aliases: ["resham", "reshmi", "silk", "silky"],
    bangla: ["সিল্ক", "রেশম", "রেশমি"],
  },
  {
    canonical: "cotton",
    aliases: ["cotton", "suti", "shuti", "karpas"],
    bangla: ["সুতি", "তুলা"],
  },
  {
    canonical: "wood",
    aliases: ["kath", "wood", "wooden", "timber"],
    bangla: ["কাঠ", "কাঠের"],
  },
  {
    canonical: "cane",
    aliases: ["bet", "cane", "rattan", "bett"],
    bangla: ["বেত", "বেতের"],
  },
  {
    canonical: "gift",
    aliases: ["gift", "upohar", "uphaar", "gifts", "gifting"],
    bangla: ["উপহার", "গিফট"],
  },
  {
    canonical: "mango",
    aliases: ["aam", "mango", "mangoes"],
    bangla: ["আম"],
  },
  {
    canonical: "pickle",
    aliases: ["achar", "pickle", "pickles"],
    bangla: ["আচার"],
  },
  {
    canonical: "mustard",
    aliases: ["sorisha", "shorisha", "mustard"],
    bangla: ["সরিষা", "সরিষার"],
  },
  {
    canonical: "rice",
    aliases: ["chal", "rice"],
    bangla: ["চাল"],
  },
  {
    canonical: "incense",
    aliases: ["dhup", "agarbatti", "incense"],
    bangla: ["ধূপ"],
  },
  {
    canonical: "lamp",
    aliases: ["prodip", "pradip", "diya", "lamp"],
    bangla: ["প্রদীপ", "দিয়া", "বাতি"],
  },
];

const CANONICAL_BY_TOKEN = new Map<string, string>();
const GROUP_BY_CANONICAL = new Map<string, TermGroup>();

for (const group of TERM_GROUPS) {
  GROUP_BY_CANONICAL.set(group.canonical, group);
  CANONICAL_BY_TOKEN.set(group.canonical, group.canonical);
  for (const alias of group.aliases) {
    CANONICAL_BY_TOKEN.set(alias.toLowerCase(), group.canonical);
  }
  for (const bangla of group.bangla) {
    CANONICAL_BY_TOKEN.set(bangla.normalize("NFKC"), group.canonical);
  }
}

const BANGLA_SCRIPT_RE = /[\u0980-\u09FF]/;
const WORD_SPLIT_RE = /[^\p{L}\p{N}\p{M}]+/u;

// Fuzzy edit-distance matching is only safe for aliases long enough to be
// unambiguous: 2-4 char aliases such as "chai", "kath", "chal" or "aam" are
// matched exactly (via CANONICAL_BY_TOKEN) and never by edit distance.
const MIN_FUZZY_ALIAS_LENGTH = 5;

const FUZZY_ALIAS_ENTRIES: ReadonlyArray<{ token: string; canonical: string }> =
  Array.from(CANONICAL_BY_TOKEN.entries())
    .filter(
      ([token]) =>
        token.length >= MIN_FUZZY_ALIAS_LENGTH && !BANGLA_SCRIPT_RE.test(token)
    )
    .map(([token, canonical]) => ({ token, canonical }));

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "or",
  "of",
  "for",
  "in",
  "on",
  "with",
  "to",
  "by",
  "from",
  "under",
  "over",
  "the",
]);

function tokenizeText(raw: string): string[] {
  const normalized = raw.normalize("NFKC").toLowerCase();
  return normalized
    .split(WORD_SPLIT_RE)
    .map((token) => token.replace(/['’`]/g, ""))
    .filter((token) => token.length > 0);
}

function isSearchableToken(token: string): boolean {
  if (STOP_WORDS.has(token)) return false;
  if (token.length === 1 && /[a-z0-9]/.test(token)) return false;
  return true;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current: number[] = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const deletion = (previous[j] ?? 0) + 1;
      const insertion = (current[j - 1] ?? 0) + 1;
      const substitution = (previous[j - 1] ?? 0) + cost;
      current[j] = Math.min(deletion, insertion, substitution);
    }
    previous = current;
  }
  return previous[b.length] ?? Math.max(a.length, b.length);
}

function canonicalizeToken(token: string): string {
  const direct = CANONICAL_BY_TOKEN.get(token);
  if (direct) return direct;

  // Bangla script and short tokens (2-4 chars, e.g. "chat", "cha", "oil")
  // are only canonicalized through the exact alias table above — edit-distance
  // guessing on short tokens produces false positives like "chat" -> "tea".
  if (BANGLA_SCRIPT_RE.test(token) || token.length < MIN_FUZZY_ALIAS_LENGTH) {
    return token;
  }

  // One edit is tolerated from 5 chars, two edits only from 8 chars so that
  // short-ish words ("kansa" vs "kantha") never collapse into each other.
  const maxDistance = token.length >= 8 ? 2 : 1;
  let bestCanonical: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const entry of FUZZY_ALIAS_ENTRIES) {
    if (Math.abs(entry.token.length - token.length) > maxDistance) continue;
    const distance = levenshteinDistance(token, entry.token);
    if (distance <= maxDistance && distance < bestDistance) {
      bestDistance = distance;
      bestCanonical = entry.canonical;
    }
  }

  return bestCanonical ?? token;
}

export function normalizeSearchQuery(raw: string): NormalizedSearchQuery {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return { normalized: "", expandedTerms: [] };
  }

  const tokens = tokenizeText(raw).filter(isSearchableToken);
  if (tokens.length === 0) {
    return { normalized: "", expandedTerms: [] };
  }

  const canonicalTokens: string[] = [];
  const expanded = new Set<string>();

  for (const token of tokens) {
    const canonical = canonicalizeToken(token);
    canonicalTokens.push(canonical);
    expanded.add(canonical);
    expanded.add(token);

    const group = GROUP_BY_CANONICAL.get(canonical);
    if (group) {
      for (const bangla of group.bangla) {
        expanded.add(bangla.normalize("NFKC"));
      }
      for (const alias of group.aliases) {
        expanded.add(alias);
      }
    }
  }

  return {
    normalized: canonicalTokens.join(" "),
    expandedTerms: Array.from(expanded),
  };
}

interface PreparedField {
  text: string;
  tokens: readonly string[];
  weight: number;
}

function prepareField(value: string | undefined, weight: number): PreparedField | null {
  if (!value) return null;
  const tokens = tokenizeText(value);
  if (tokens.length === 0) return null;
  return { text: tokens.join(" "), tokens, weight };
}

function ngramDiceSimilarity(a: string, b: string, size: number): number {
  if (a === b) return 1;
  const gramsA = new Set<string>();
  const gramsB = new Set<string>();
  if (a.length < size) {
    gramsA.add(a);
  } else {
    for (let i = 0; i <= a.length - size; i++) gramsA.add(a.slice(i, i + size));
  }
  if (b.length < size) {
    gramsB.add(b);
  } else {
    for (let i = 0; i <= b.length - size; i++) gramsB.add(b.slice(i, i + size));
  }
  if (gramsA.size === 0 || gramsB.size === 0) return 0;

  let overlap = 0;
  for (const gram of gramsA) {
    if (gramsB.has(gram)) overlap++;
  }
  return (2 * overlap) / (gramsA.size + gramsB.size);
}

function fuzzyTokenSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const bigram = ngramDiceSimilarity(a, b, 2);
  const trigram = ngramDiceSimilarity(a, b, 3);
  return Math.max(bigram * 0.9, trigram);
}

/**
 * Optimal string alignment distance: Levenshtein plus a single adjacent
 * transposition, so the common "kettel" / "kettle" slip still scores while a
 * full substitution ("kancha" / "kantha") stays a distance that only the
 * alias-clash guard below has to reason about.
 */
function osaDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) =>
      i === 0 ? j : j === 0 ? i : 0
    )
  );

  for (let i = 1; i <= a.length; i++) {
    const row = rows[i];
    const prevRow = rows[i - 1];
    const prev2Row = rows[i - 2];
    if (!row || !prevRow) continue;

    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        (prevRow[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (prevRow[j - 1] ?? 0) + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        prev2Row &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, (prev2Row[j - 2] ?? 0) + 1);
      }
      row[j] = best;
    }
  }

  return rows[a.length]?.[b.length] ?? Math.max(a.length, b.length);
}

/**
 * True when both tokens are known aliases but resolve to two *different*
 * craft terms — e.g. "kancha" (kansa) vs "kantha". Such pairs must never be
 * fuzzy-corrected into each other.
 */
function isKnownAliasClash(variant: string, fieldToken: string): boolean {
  const variantCanonical = CANONICAL_BY_TOKEN.get(variant);
  const fieldCanonical = CANONICAL_BY_TOKEN.get(fieldToken);
  if (!variantCanonical || !fieldCanonical) return false;
  return variantCanonical !== fieldCanonical;
}

function variantsForCanonicalToken(canonicalToken: string): readonly string[] {
  const group = GROUP_BY_CANONICAL.get(canonicalToken);
  if (!group) return [canonicalToken];
  const variants = new Set<string>([canonicalToken]);
  for (const alias of group.aliases) variants.add(alias);
  for (const bangla of group.bangla) variants.add(bangla.normalize("NFKC"));
  return Array.from(variants);
}

/**
 * Minimum Dice similarity for a fuzzy (typo) token match. 0.45 was far too
 * permissive — "kansha" ~ "hand" and "kasha" ~ "dhaka" both cleared it, which
 * is why a "kansa" query returned 83 of 108 demo products.
 */
const FUZZY_DICE_THRESHOLD = 0.68;

/** Tokens shorter than this only ever match as an exact whole word. */
const MIN_FUZZY_TOKEN_LENGTH = 4;

/**
 * Unanchored substring matching (`text.includes(variant)`) is only allowed for
 * tokens at least this long: at 4 chars it still fires inside unrelated words
 * ("chai" inside "keychain").
 */
const MIN_SUBSTRING_TOKEN_LENGTH = 5;

/** Longest tokens that may still be corrected by a single edit distance. */
const MIN_EDIT_DISTANCE_TOKEN_LENGTH = 5;

function scoreTokenAgainstField(
  variants: readonly string[],
  field: PreparedField
): number {
  let best = 0;

  for (const variant of variants) {
    if (!variant) continue;

    // Short variants ("tea", "cha", "oil", "nil", "চা") must match a whole
    // word token exactly — no prefix, no fuzzy Dice and above all no
    // unanchored `text.includes()`, which let "cha" hit inside "Jhikargacha".
    // Bangla script variants are exact-only too (mirrors FUZZY_ALIAS_ENTRIES).
    const exactOnly =
      variant.length < MIN_FUZZY_TOKEN_LENGTH || BANGLA_SCRIPT_RE.test(variant);

    for (const fieldToken of field.tokens) {
      if (fieldToken === variant) {
        return 1;
      }
      if (exactOnly) continue;

      if (
        variant.length >= MIN_SUBSTRING_TOKEN_LENGTH &&
        fieldToken.startsWith(variant)
      ) {
        // A query token only counts as a prefix of a longer word when it is
        // long enough to be unambiguous ("chai" must not prefix "chain").
        best = Math.max(best, 0.9);
      } else if (fieldToken.length >= 3 && variant.startsWith(fieldToken)) {
        best = Math.max(best, 0.84);
      } else if (
        fieldToken.length >= MIN_FUZZY_TOKEN_LENGTH &&
        // A short query that is a prefix of a longer word is decided by the
        // prefix rule above (rejected below 5 chars) — fuzzy Dice must not
        // sneak it back in, e.g. "chai" ~ "chain".
        !fieldToken.startsWith(variant)
      ) {
        const similarity = fuzzyTokenSimilarity(variant, fieldToken);
        if (similarity >= FUZZY_DICE_THRESHOLD) {
          best = Math.max(best, similarity * 0.7);
        } else if (
          variant.length >= MIN_EDIT_DISTANCE_TOKEN_LENGTH &&
          fieldToken.length >= MIN_EDIT_DISTANCE_TOKEN_LENGTH &&
          Math.abs(variant.length - fieldToken.length) <= 1 &&
          osaDistance(variant, fieldToken) <= 1 &&
          !isKnownAliasClash(variant, fieldToken)
        ) {
          // Single-edit typo tolerance ("kettel" -> "kettle") only for tokens
          // long enough that one edit cannot be ambiguous — and never across
          // two different known craft terms ("kancha" -> "kantha").
          best = Math.max(best, 0.7);
        }
      }
    }

    if (
      variant.length >= MIN_SUBSTRING_TOKEN_LENGTH &&
      field.text.includes(variant)
    ) {
      best = Math.max(best, 0.76);
    }
  }

  return best;
}

interface PreparedQuery {
  normalized: string;
  tokens: readonly string[];
  variants: ReadonlyArray<readonly string[]>;
  phrase: string;
}

/**
 * Normalizes the raw query exactly once and pre-resolves its canonical token
 * variants, so callers can score many catalog items without repeating the
 * alias/Levenshtein work per item (P1-2).
 */
function prepareSearchQuery(raw: string): PreparedQuery {
  const { normalized } = normalizeSearchQuery(raw);
  const tokens = normalized ? normalized.split(" ").filter(Boolean) : [];
  // Deduplicate and cap the scoring tokens so a repeated word cannot amplify
  // CPU per item (P1-1: `"jamdani ".repeat(10)` ran ~10x variants x 6 fields
  // per catalog row). `phrase` keeps the original token order for the
  // exact-phrase bonus below.
  const uniqueTokens = Array.from(new Set(tokens)).slice(0, 8);
  return {
    normalized,
    tokens: uniqueTokens,
    variants: uniqueTokens.map((token) => variantsForCanonicalToken(token)),
    phrase: tokens.join(" "),
  };
}

function scorePreparedQueryAgainstItem(
  query: PreparedQuery,
  item: SearchMatchItem
): number {
  if (query.tokens.length === 0) return 0;

  const fields: PreparedField[] = [];
  const addField = (value: string | undefined, weight: number) => {
    const field = prepareField(value, weight);
    if (field) fields.push(field);
  };

  addField(item.titleEn, 100);
  addField(item.titleBn, 96);
  addField(item.slug, 44);
  addField(item.categoryNameEn, 32);
  addField(item.categoryNameBn, 30);
  addField(item.district, 24);

  if (fields.length === 0) return 0;

  let total = 0;
  for (let index = 0; index < query.tokens.length; index++) {
    const variants = query.variants[index] ?? [];
    let bestForToken = 0;

    for (const field of fields) {
      const strength = scoreTokenAgainstField(variants, field);
      if (strength > 0) {
        bestForToken = Math.max(bestForToken, field.weight * strength);
      }
    }

    if (bestForToken <= 0) return 0;
    total += bestForToken;
  }

  for (const field of fields) {
    if (field.weight < 96) continue;
    if (field.text === query.phrase) {
      total += 70;
    } else if (` ${field.text} `.includes(` ${query.phrase} `)) {
      total += 35;
    }
  }

  return total;
}

/**
 * A pre-normalized query matcher: the raw query is normalized once and each
 * call only scores a single catalog item. `normalized` exposes the canonical
 * query string (used by the suggestion API response).
 */
export type SearchQueryMatcher = ((item: SearchMatchItem) => number) & {
  readonly normalized: string;
};

export function createSearchQueryMatcher(query: string): SearchQueryMatcher {
  const prepared = prepareSearchQuery(query);
  const match = (item: SearchMatchItem): number =>
    scorePreparedQueryAgainstItem(prepared, item);
  return Object.assign(match, { normalized: prepared.normalized });
}

/**
 * Ranks a catalog item against a raw user query (English, Bangla or Banglish).
 * Returns 0 when the item does not match. Exact/prefix title matches rank above
 * slug/category/district matches, with bigram/trigram fuzzy fallback for typos.
 *
 * Prefer {@link createSearchQueryMatcher} when scoring more than one item with
 * the same query.
 */
export function scoreProductSearchMatch(
  query: string,
  item: SearchMatchItem
): number {
  return createSearchQueryMatcher(query)(item);
}
