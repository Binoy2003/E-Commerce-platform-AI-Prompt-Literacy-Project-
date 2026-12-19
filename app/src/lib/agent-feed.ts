/**
 * Pure helpers for the Agent-Ready Storefront (P4-06 / XF-03).
 *
 * Builds the Universal Commerce Protocol discovery manifest and the
 * human/LLM-readable `llms.txt` store guide. Safe to import from anywhere:
 * no database access, no environment reads, and no secrets/PII.
 */

export interface UcpManifest {
  name: string;
  version: string;
  currency: "BDT";
  locale: ["en", "bn"];
  endpoints: {
    feed: string;
    products: string;
    searchSuggest: string;
  };
  capabilities: string[];
}

export interface LlmsCategory {
  slug: string;
  nameEn: string;
  nameBn: string;
}

function normalizeBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) {
    throw new Error("baseUrl is required");
  }

  const parsed = new URL(trimmed);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("baseUrl must use http or https");
  }

  return parsed.toString().replace(/\/+$/, "");
}

function cleanInline(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
}

function cleanCategorySlug(value: string): string {
  return cleanInline(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Universal Commerce Protocol discovery manifest served at `/.well-known/ucp`.
 */
export function buildUcpManifest(baseUrl: string): UcpManifest {
  const base = normalizeBaseUrl(baseUrl);

  return {
    name: "Haat",
    version: "1.0",
    currency: "BDT",
    locale: ["en", "bn"],
    endpoints: {
      feed: `${base}/api/agent/v1/feed.json`,
      products: `${base}/api/agent/v1/products`,
      searchSuggest: `${base}/api/search/suggest`,
    },
    capabilities: ["catalog_read", "search", "coupon_validate"],
  };
}

/**
 * Human/LLM-readable store guide served at `/llms.txt`.
 */
export function buildLlmsTxt(
  baseUrl: string,
  categories: Array<{ slug: string; nameEn: string; nameBn: string }>
): string {
  const base = normalizeBaseUrl(baseUrl);

  const categoryLines = categories
    .map((category) => {
      const slug = cleanCategorySlug(category.slug);
      const nameEn = cleanInline(category.nameEn);
      const nameBn = cleanInline(category.nameBn);
      if (!slug && !nameEn) return null;

      const title = nameEn || slug;
      const bangla = nameBn ? ` (${nameBn})` : "";
      const slugSuffix = slug ? ` — slug: \`${slug}\`` : "";
      return `- **${title}**${bangla}${slugSuffix}`;
    })
    .filter((line): line is string => line !== null);

  const categoriesSection =
    categoryLines.length > 0
      ? categoryLines.join("\n")
      : "- Categories are being curated — browse the live product feed below.";

  return [
    "# Haat (হাট)",
    "",
    "> Haat is a Bangladeshi multi-vendor marketplace connecting shoppers with verified makers and independent brands across Bangladesh.",
    "",
    "## What you can buy",
    "",
    "Haat curates handloom textiles, Nakshi Kantha, Dhamrai brass and clay, terracotta pottery, regional pantry staples, heritage jewelry, artisanal leather, and festival gifts.",
    "",
    "## Craft categories",
    "",
    categoriesSection,
    "",
    "## Currency, payment, and delivery",
    "",
    "- **Currency:** BDT (Bangladeshi Taka, ৳). API prices are integer paisa (1 BDT = 100 paisa).",
    "- **Locales:** English (`en`) and Bangla (`bn`).",
    "- **Payment:** Cash on Delivery (COD) and supported online payment gateways at checkout.",
    "- **Delivery:** Bangladesh-wide. Dhaka Metro 1–2 days (৳60), Dhaka Suburb 2–3 days (৳90), Outside Dhaka 3–5 days (৳120). Free delivery on orders of ৳2,500 or more per seller.",
    "- **Privacy:** This storefront and its read-only agent endpoints expose public catalog data only; no account, personal, or payment data is returned.",
    "",
    "## Machine-readable API",
    "",
    `- UCP discovery manifest: ${base}/.well-known/ucp`,
    `- Product feed (JSON): ${base}/api/agent/v1/feed.json`,
    `- Product search (JSON): ${base}/api/agent/v1/products?q=<query>&category=<slug>&limit=<1-50>`,
    `- Search suggestions (JSON): ${base}/api/search/suggest?q=<query>`,
    `- This guide: ${base}/llms.txt`,
    "",
  ].join("\n");
}
