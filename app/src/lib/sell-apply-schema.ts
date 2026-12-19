import { z } from "zod";

/**
 * Shared validation contract for the `/sell` "Become a BD Maker/Seller"
 * onboarding flow (P3-01 / FR-AUTH-05).
 *
 * Pure module (no server-only or database imports) so the page form, the
 * `/api/sell/apply` route handler and unit tests share one strict schema.
 */

export const SELLER_PAYOUT_METHODS = [
  {
    value: "bkash",
    nameEn: "bKash",
    nameBn: "বিকাশ",
    mobile: true,
  },
  {
    value: "nagad",
    nameEn: "Nagad",
    nameBn: "নগদ",
    mobile: true,
  },
  {
    value: "rocket",
    nameEn: "Rocket",
    nameBn: "রকেট",
    mobile: true,
  },
  {
    value: "bank",
    nameEn: "Bank account",
    nameBn: "ব্যাংক অ্যাকাউন্ট",
    mobile: false,
  },
] as const;

export type SellerPayoutMethod = (typeof SELLER_PAYOUT_METHODS)[number]["value"];

export const SELLER_PAYOUT_METHOD_VALUES = [
  "bkash",
  "nagad",
  "rocket",
  "bank",
] as const satisfies readonly SellerPayoutMethod[];

export const SELLER_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SELLER_APPLY_MAX_LOGO_LENGTH = 500;

const SAFE_LOCAL_LOGO_REGEX =
  /^\/assets\/[a-z0-9][a-z0-9/_-]*\.(?:webp|png|jpe?g|svg)$/i;
const BD_MOBILE_PAYOUT_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;
const BANK_ACCOUNT_REGEX = /^\d{8,24}$/;

/** True only for same-origin `/assets/...` image paths or credential-free HTTPS URLs. */
export function isSafeSellerLogoUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.length > SELLER_APPLY_MAX_LOGO_LENGTH) return false;
  if (value.includes("..") || value.includes("\\")) return false;

  if (value.startsWith("/")) {
    return SAFE_LOCAL_LOGO_REGEX.test(value);
  }

  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.length > 0 &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export function isValidSellerPayoutAccount(
  method: SellerPayoutMethod,
  accountNumber: string
): boolean {
  const compact = accountNumber.replace(/[\s\-()]/g, "");
  if (method === "bank") {
    return BANK_ACCOUNT_REGEX.test(compact);
  }
  return BD_MOBILE_PAYOUT_REGEX.test(compact);
}

export function slugifyStoreName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug.length >= 3 ? slug : "haat-workshop";
}

const optionalLogoUrlSchema = z.preprocess(
  (value) => {
    if (value === undefined || value === null) return null;
    if (typeof value === "string") {
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed;
    }
    return value;
  },
  z
    .string()
    .max(SELLER_APPLY_MAX_LOGO_LENGTH)
    .refine(isSafeSellerLogoUrl, {
      message: "Logo must be an https URL or a verified /assets/ path",
    })
    .nullable()
);

export const sellApplySchema = z
  .object({
    storeNameEn: z.string().trim().min(2).max(120),
    storeNameBn: z.string().trim().min(2).max(120),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(60)
      .regex(
        SELLER_SLUG_REGEX,
        "Slug must use lowercase letters, numbers and single hyphens"
      ),
    regionEn: z.string().trim().min(2).max(120),
    regionBn: z.string().trim().min(2).max(120),
    bioEn: z.string().trim().min(20).max(1200),
    bioBn: z.string().trim().min(20).max(1200),
    logoUrl: optionalLogoUrlSchema,
    payoutMethod: z.enum(SELLER_PAYOUT_METHOD_VALUES),
    payoutAccountName: z.string().trim().min(2).max(120),
    payoutAccountNumber: z.string().trim().min(8).max(40),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (!isValidSellerPayoutAccount(data.payoutMethod, data.payoutAccountNumber)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["payoutAccountNumber"],
        message:
          data.payoutMethod === "bank"
            ? "Enter a valid bank account number (8–24 digits)"
            : "Enter a valid Bangladesh mobile number (01XXXXXXXXX or +8801XXXXXXXXX)",
      });
    }
  });

export type SellApplyInput = z.input<typeof sellApplySchema>;
export type SellApplyPayload = z.output<typeof sellApplySchema>;
