import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { SiteHeader } from "@/components/SiteHeader";
import { RoleLoginView } from "@/components/RoleLoginView";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: locale === "bn" ? "বিজ্ঞাপনদাতা সাইন ইন" : "Advertiser Sign In",
  };
}

export default async function AdvertiserLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";
  const isIsolatedDemo = assertSafeRuntimeMode();

  return (
    <>
      <SiteHeader locale={safeLocale} active="account" />
      <RoleLoginView
        locale={safeLocale}
        roleKey="advertiser"
        titleEn="Advertiser Sign In"
        titleBn="বিজ্ঞাপনদাতা সাইন ইন"
        subtitleEn="Launch Sponsored Listings, manage daily and total CPC budgets, and track clicks across Haat's home, shop, search and product placements."
        subtitleBn="হাটের হোম, দোকান, সার্চ ও পণ্য পাতায় স্পন্সরড লিস্টিং চালু করুন, দৈনিক ও মোট CPC বাজেট পরিচালনা করুন এবং ক্লিক ট্র্যাক করুন।"
        redirectTo={`/${safeLocale}/ads`}
        demoEmail="karim@haat.demo"
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
