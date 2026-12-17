export interface BdDistrictOption {
  division: string;
  district: string;
  upazila?: string;
  labelEn: string;
  labelBn: string;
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
