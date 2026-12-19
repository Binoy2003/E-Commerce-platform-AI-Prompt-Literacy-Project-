import { getDivisions } from "./bd-geo";
import { computeSellerFreeShippingProgress } from "./cart-sync-schema";
import {
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  estimateBdShippingPaisa,
} from "./format";

export interface BdDistrictOption {
  division: string;
  district: string;
  upazila?: string;
  labelEn: string;
  labelBn: string;
}

export const MULTI_SELLER_DISCOUNT_PAISA = 10_000;
export const MAX_QUOTE_SELLER_COUNT = 10;

export interface ResolvedBdDistrict {
  division: string;
  divisionNameBn: string;
  district: string;
  districtNameBn: string;
  upazilas: string[];
}

export interface BdShippingQuote {
  currency: "BDT";
  division: string;
  divisionNameBn: string;
  district: string;
  districtNameBn: string;
  zone: "dhaka_metro" | "dhaka_suburb" | "outside_dhaka";
  etaDays: string;
  subtotalPaisa: number;
  sellerCount: number;
  baseShippingPaisa: number;
  shippingPaisa: number;
  multiSellerDiscountPaisa: number;
  totalPaisa: number;
  freeShipping: {
    thresholdPaisa: number;
    qualified: boolean;
    remainingPaisa: number;
    percent: number;
  };
}

/** Resolves a district by English or Bangla name across all 8 divisions. */
export function resolveBdDistrict(
  districtInput: string
): ResolvedBdDistrict | null {
  const needle = districtInput.trim().toLowerCase();
  if (!needle) return null;

  for (const division of getDivisions()) {
    const match = division.districts.find(
      (district) =>
        district.name_en.toLowerCase() === needle ||
        district.name_bn.toLowerCase() === needle
    );
    if (match) {
      return {
        division: division.name_en,
        divisionNameBn: division.name_bn,
        district: match.name_en,
        districtNameBn: match.name_bn,
        upazilas: match.upazilas,
      };
    }
  }

  return null;
}

/**
 * Computes a transparent BDT-paisa shipping quote for a Bangladeshi district.
 * Uses the shared zone estimator, free-shipping threshold, and multi-seller discount.
 */
export function computeBdShippingQuote(input: {
  district: ResolvedBdDistrict;
  subtotalPaisa: number;
  sellerCount: number;
}): BdShippingQuote {
  const { district, sellerCount } = input;
  const subtotalPaisa = Math.max(0, Math.round(input.subtotalPaisa));

  const estimate = estimateBdShippingPaisa(
    district.division,
    district.district
  );
  const progress = computeSellerFreeShippingProgress(subtotalPaisa);
  const shippingPaisa = progress.qualified ? 0 : estimate.feePaisa;
  const multiSellerDiscountPaisa =
    sellerCount >= 2 ? Math.min(MULTI_SELLER_DISCOUNT_PAISA, subtotalPaisa) : 0;
  const totalPaisa = Math.max(
    0,
    subtotalPaisa + shippingPaisa - multiSellerDiscountPaisa
  );

  return {
    currency: "BDT",
    division: district.division,
    divisionNameBn: district.divisionNameBn,
    district: district.district,
    districtNameBn: district.districtNameBn,
    zone: estimate.zone,
    etaDays: estimate.etaDays,
    subtotalPaisa,
    sellerCount,
    baseShippingPaisa: estimate.feePaisa,
    shippingPaisa,
    multiSellerDiscountPaisa,
    totalPaisa,
    freeShipping: {
      thresholdPaisa: BD_FREE_SHIPPING_THRESHOLD_PAISA,
      qualified: progress.qualified,
      remainingPaisa: progress.remainingPaisa,
      percent: progress.percent,
    },
  };
}

export const DEMO_BD_DISTRICTS: BdDistrictOption[] = [
  {
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Dhanmondi",
    labelEn: "Dhaka Metro (Dhanmondi / Gulshan / Uttara)",
    labelBn: "ঢাকা মেট্রো (ধানমন্ডি / গুলশান / উত্তরা)",
  },
  {
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Savar",
    labelEn: "Savar / Gazipur (Dhaka Suburb)",
    labelBn: "সাভার / গাজীপুর (ঢাকা উপশহর)",
  },
  {
    division: "Chattogram",
    district: "Chattogram",
    labelEn: "Chattogram City",
    labelBn: "চট্টগ্রাম শহর",
  },
  {
    division: "Sylhet",
    district: "Sylhet",
    labelEn: "Sylhet City",
    labelBn: "সিলেট শহর",
  },
  {
    division: "Rajshahi",
    district: "Rajshahi",
    labelEn: "Rajshahi",
    labelBn: "রাজশাহী",
  },
  {
    division: "Khulna",
    district: "Jashore",
    labelEn: "Khulna / Jashore",
    labelBn: "খুলনা / যশোর",
  },
];
