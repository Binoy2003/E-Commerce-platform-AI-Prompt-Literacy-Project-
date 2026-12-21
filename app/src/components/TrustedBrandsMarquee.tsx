"use client";

import {
  Award,
  Landmark,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Wallet,
} from "lucide-react";

const TRUSTED_BRANDS: ReadonlyArray<{
  key: string;
  nameEn: string;
  nameBn: string;
  tagEn: string;
  tagBn: string;
  icon: typeof Store;
}> = [
  {
    key: "karim",
    nameEn: "Karim Handloom",
    nameBn: "করিম হ্যান্ডলুম",
    tagEn: "Tangail Weaves",
    tagBn: "টাঙ্গাইল তাঁত",
    icon: Store,
  },
  {
    key: "padma",
    nameEn: "Padma Kantha",
    nameBn: "পদ্মা কাঁথা",
    tagEn: "Artisan Embroidery",
    tagBn: "নকশী কাঁথা",
    icon: Sparkles,
  },
  {
    key: "banik",
    nameEn: "Banik Brass",
    nameBn: "বণিক ব্রাস",
    tagEn: "Dhamrai Metalcraft",
    tagBn: "ধামরাই পিতল",
    icon: Award,
  },
  {
    key: "jamdani",
    nameEn: "Dhakai Weavers Guild",
    nameBn: "ঢাকাই তাঁতি সংঘ",
    tagEn: "GI Heritage",
    tagBn: "জিআই ঐতিহ্য",
    icon: Landmark,
  },
  {
    key: "steadfast",
    nameEn: "Steadfast Courier",
    nameBn: "স্টেডফাস্ট কুরিয়ার",
    tagEn: "64-District Delivery",
    tagBn: "৬৪ জেলা ডেলিভারি",
    icon: Truck,
  },
  {
    key: "pathao",
    nameEn: "Pathao Parcel",
    nameBn: "পাঠাও পার্সেল",
    tagEn: "Express Logistics",
    tagBn: "এক্সপ্রেস লজিস্টিকস",
    icon: Truck,
  },
  {
    key: "redx",
    nameEn: "RedX Express",
    nameBn: "রেডএক্স এক্সপ্রেস",
    tagEn: "Open-Box COD",
    tagBn: "ওপেন-বক্স সিওডি",
    icon: ShieldCheck,
  },
  {
    key: "bkash",
    nameEn: "bKash",
    nameBn: "বিকাশ",
    tagEn: "Mobile Payments",
    tagBn: "মোবাইল পেমেন্ট",
    icon: Wallet,
  },
  {
    key: "nagad",
    nameEn: "Nagad",
    nameBn: "নগদ",
    tagEn: "Instant Wallet",
    tagBn: "তাৎক্ষণিক ওয়ালেট",
    icon: Wallet,
  },
  {
    key: "sslcommerz",
    nameEn: "SSLCommerz",
    nameBn: "এসএসএলকমার্জ",
    tagEn: "Card Gateway",
    tagBn: "কার্ড গেটওয়ে",
    icon: ShieldCheck,
  },
];

export function TrustedBrandsMarquee({ locale }: { locale: "en" | "bn" }) {
  const repeated = [...TRUSTED_BRANDS, ...TRUSTED_BRANDS];

  return (
    <section
      aria-label={locale === "bn" ? "যাদের আস্থায় আমরা" : "Trusted by"}
      className="overflow-hidden border-b border-border bg-surface py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
          {locale === "bn"
            ? "দেশের শীর্ষ কারিগর ও পার্টনারদের আস্থায়"
            : "Trusted by Bangladesh's Makers, Couriers & Payment Partners"}
        </p>
      </div>

      <div className="relative mt-6 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-surface to-transparent sm:w-28"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-surface to-transparent sm:w-28"
        />

        <div className="haat-marquee-track flex w-max items-center gap-4 px-4">
          {repeated.map((brand, idx) => {
            const Icon = brand.icon;
            const isDuplicate = idx >= TRUSTED_BRANDS.length;
            return (
              <div
                key={`${brand.key}-${idx}`}
                aria-hidden={isDuplicate || undefined}
                className="flex shrink-0 items-center gap-3 rounded-full border border-border bg-surface-warm px-5 py-2.5 transition-colors hover:border-primary/40"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="leading-tight">
                  <p className="whitespace-nowrap text-sm font-semibold text-ink">
                    {locale === "bn" ? brand.nameBn : brand.nameEn}
                  </p>
                  <p className="whitespace-nowrap text-[11px] text-ink-muted">
                    {locale === "bn" ? brand.tagBn : brand.tagEn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
