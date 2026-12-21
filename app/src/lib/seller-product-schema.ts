import { z } from "zod";

/**
 * Shared validation, category manifest, and verified-asset allowlists for the
 * Manual Product Insertion Panel. Safe to import from both server routes and
 * client components (no Node-only or database imports).
 */

export const SELLER_PRODUCT_CATEGORIES = [
  {
    slug: "handloom-jamdani",
    nameEn: "Handloom & Jamdani",
    nameBn: "তাঁত ও জামদানি",
  },
  {
    slug: "kantha-living",
    nameEn: "Kantha & Living",
    nameBn: "কাঁথা ও অন্দরসজ্জা",
  },
  {
    slug: "dhamrai-craft",
    nameEn: "Dhamrai Metal & Clay",
    nameBn: "ধামরাই কাঁসা ও মাটি",
  },
  {
    slug: "regional-pantry",
    nameEn: "Regional Pantry",
    nameBn: "আঞ্চলিক খাঁটি খাবার",
  },
  {
    slug: "festival-gifting",
    nameEn: "Festival Gifting",
    nameBn: "উৎসবের উপহার",
  },
  {
    slug: "terracotta-pottery",
    nameEn: "Terracotta Pottery",
    nameBn: "পোড়ামাটি ও মৃৎশিল্প",
  },
  {
    slug: "heritage-jewelry",
    nameEn: "Heritage Jewelry",
    nameBn: "ঐতিহ্যবাহী অলংকার",
  },
  {
    slug: "artisanal-leather",
    nameEn: "Artisanal Leather",
    nameBn: "কারু চর্মশিল্প",
  },
] as const;

export type SellerProductCategorySlug =
  (typeof SELLER_PRODUCT_CATEGORIES)[number]["slug"];

export const SELLER_PRODUCT_CATEGORY_SLUGS = [
  "handloom-jamdani",
  "kantha-living",
  "dhamrai-craft",
  "regional-pantry",
  "festival-gifting",
  "terracotta-pottery",
  "heritage-jewelry",
  "artisanal-leather",
] as const;

export const VERIFIED_HERO_ASSET_OPTIONS = [
  {
    path: "/assets/products/jamdani-saree-hero.webp",
    labelEn: "Jamdani saree",
    labelBn: "জামদানি শাড়ি",
  },
  {
    path: "/assets/products/eid-panjabi-hero.webp",
    labelEn: "Eid panjabi",
    labelBn: "ঈদ পাঞ্জাবি",
  },
  {
    path: "/assets/products/jessore-kantha-throw.webp",
    labelEn: "Jessore kantha throw",
    labelBn: "যশোরের নকশী কাঁথা",
  },
  {
    path: "/assets/products/dhamrai-brass-lamp.webp",
    labelEn: "Dhamrai brass lamp",
    labelBn: "ধামরাই পিতলের প্রদীপ",
  },
  {
    path: "/assets/products/sundarbans-honey-jar.webp",
    labelEn: "Sundarbans honey jar",
    labelBn: "সুন্দরবনের মধুর জার",
  },
  {
    path: "/assets/products/terracotta-tea-set-hero.webp",
    labelEn: "Terracotta tea set",
    labelBn: "পোড়ামাটির চায়ের সেট",
  },
  {
    path: "/assets/products/sylhet-tea-terracotta.webp",
    labelEn: "Sylhet tea terracotta",
    labelBn: "সিলেটের চা ও পোড়ামাটি",
  },
  {
    path: "/assets/products/leather-satchel-hero.webp",
    labelEn: "Leather satchel",
    labelBn: "চামড়ার স্যাচেল",
  },
  {
    path: "/assets/products/muslin-shawl-hero.webp",
    labelEn: "Muslin shawl",
    labelBn: "মসলিন শাল",
  },
  {
    path: "/assets/products/nakshi-cushion-set-hero.webp",
    labelEn: "Nakshi cushion set",
    labelBn: "নকশী কুশন সেট",
  },
  {
    path: "/assets/products/kansa-thali-set-hero.webp",
    labelEn: "Kansa thali set",
    labelBn: "কাঁসার থালি সেট",
  },
  {
    path: "/assets/products/shitalpati-mat-hero.webp",
    labelEn: "Shitalpati mat",
    labelBn: "শীতলপাটি ম্যাট",
  },
] as const;

export const VERIFIED_MACRO_ASSET_OPTIONS = [
  {
    path: "/assets/products/jamdani-saree-macro.webp",
    labelEn: "Jamdani weave close-up",
    labelBn: "জামদানি বুননের ক্লোজ-আপ",
  },
  {
    path: "/assets/products/eid-panjabi-macro.webp",
    labelEn: "Panjabi stitch detail",
    labelBn: "পাঞ্জাবির সেলাইয়ের কাছের ছবি",
  },
  {
    path: "/assets/products/jessore-kantha-throw-macro.webp",
    labelEn: "Kantha thread close-up",
    labelBn: "নকশী কাঁথার সেলাইয়ের ক্লোজ-আপ",
  },
  {
    path: "/assets/products/dhamrai-brass-lamp-macro.webp",
    labelEn: "Brass patina close-up",
    labelBn: "পিতলের কারুকাজের ক্লোজ-আপ",
  },
  {
    path: "/assets/products/sundarbans-honey-jar-macro.webp",
    labelEn: "Honey texture close-up",
    labelBn: "মধুর ক্লোজ-আপ",
  },
  {
    path: "/assets/products/terracotta-tea-set-macro.webp",
    labelEn: "Terracotta grain close-up",
    labelBn: "পোড়ামাটির দানার ক্লোজ-আপ",
  },
  {
    path: "/assets/products/sylhet-tea-terracotta-macro.webp",
    labelEn: "Tea leaf close-up",
    labelBn: "চা পাতার ক্লোজ-আপ",
  },
  {
    path: "/assets/products/leather-satchel-macro.webp",
    labelEn: "Leather grain close-up",
    labelBn: "চামড়ার দানার ক্লোজ-আপ",
  },
  {
    path: "/assets/products/muslin-shawl-macro.webp",
    labelEn: "Muslin weave close-up",
    labelBn: "মসলিন বুননের ক্লোজ-আপ",
  },
  {
    path: "/assets/products/nakshi-cushion-set-macro.webp",
    labelEn: "Kantha embroidery close-up",
    labelBn: "নকশী সেলাইয়ের ক্লোজ-আপ",
  },
  {
    path: "/assets/products/kansa-thali-set-macro.webp",
    labelEn: "Kansa hammering close-up",
    labelBn: "কাঁসার হাতের কাজের ক্লোজ-আপ",
  },
  {
    path: "/assets/products/shitalpati-mat-macro.webp",
    labelEn: "Shitalpati weave close-up",
    labelBn: "শীতলপাটির বুননের ক্লোজ-আপ",
  },
] as const;

export type VerifiedHeroImage = (typeof VERIFIED_HERO_ASSET_OPTIONS)[number]["path"];
export type VerifiedMacroImage = (typeof VERIFIED_MACRO_ASSET_OPTIONS)[number]["path"];

export const VERIFIED_HERO_IMAGE_PATHS = VERIFIED_HERO_ASSET_OPTIONS.map(
  (asset) => asset.path
) as unknown as readonly [VerifiedHeroImage, ...VerifiedHeroImage[]];

export const VERIFIED_MACRO_IMAGE_PATHS = VERIFIED_MACRO_ASSET_OPTIONS.map(
  (asset) => asset.path
) as unknown as readonly [VerifiedMacroImage, ...VerifiedMacroImage[]];

const MAX_PRICE_BDT = 10_000_000;

function hasAtMostTwoDecimalPlaces(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

export const UPLOADED_IMAGE_PATH_RE =
  /^\/api\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;

const heroImageSchema = z.union([
  z.enum(VERIFIED_HERO_IMAGE_PATHS),
  z.string().regex(UPLOADED_IMAGE_PATH_RE, "Invalid uploaded image URL"),
]);

export const createSellerProductSchema = z
  .object({
    categorySlug: z.enum(SELLER_PRODUCT_CATEGORY_SLUGS),
    titleEn: z.string().trim().min(2).max(160),
    titleBn: z.string().trim().min(2).max(160),
    descriptionEn: z.string().trim().min(10).max(3000),
    descriptionBn: z.string().trim().min(10).max(3000),
    craftOriginEn: z.string().trim().min(2).max(120),
    craftOriginBn: z.string().trim().min(2).max(120),
    priceBdt: z
      .number({ invalid_type_error: "Price must be a number" })
      .finite()
      .min(1, "Price must be at least ৳1")
      .max(MAX_PRICE_BDT, "Price is too large")
      .refine(hasAtMostTwoDecimalPlaces, {
        message: "Price may have at most 2 decimal places",
      }),
    stockQty: z
      .number({ invalid_type_error: "Stock quantity must be a number" })
      .int("Stock quantity must be a whole number")
      .min(0, "Stock quantity cannot be negative")
      .max(100_000, "Stock quantity is too large"),
    variantLabelEn: z.string().trim().min(1).max(120),
    variantLabelBn: z.string().trim().min(1).max(120),
    heroImage: heroImageSchema,
    macroImage: z.enum(VERIFIED_MACRO_IMAGE_PATHS),
  })
  .strict();

export type CreateSellerProductInput = z.infer<typeof createSellerProductSchema>;

export function bdtToPaisa(priceBdt: number): number {
  return Math.round(priceBdt * 100);
}

export function slugifyProductTitle(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug.length > 0 ? slug : "haat-product";
}

export interface SellerProductSession {
  user?: {
    id?: string | null;
    role?: string | null;
  } | null;
}

export type SellerProductAuthResult =
  | { ok: true; userId: string; role: "seller" | "admin" }
  | { ok: false; status: 401 | 403; title: string };

/**
 * Strict API auth guard: unauthenticated -> 401, customer/pending/unknown -> 403,
 * seller or admin -> allowed. Pure function so routes and tests share one policy.
 */
export function authorizeSellerOrAdmin(
  session: SellerProductSession | null | undefined
): SellerProductAuthResult {
  const userId = session?.user?.id;
  if (!userId) {
    return { ok: false, status: 401, title: "Unauthorized" };
  }
  const role = session.user?.role;
  if (role !== "seller" && role !== "admin") {
    return {
      ok: false,
      status: 403,
      title: "Forbidden: seller or admin role required",
    };
  }
  return { ok: true, userId, role };
}
