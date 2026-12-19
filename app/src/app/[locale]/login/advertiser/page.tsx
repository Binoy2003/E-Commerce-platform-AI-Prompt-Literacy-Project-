import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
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
    title:
      locale === "bn"
        ? "বিজ্ঞাপনদাতা সাইন ইন — হাট অ্যাড মার্কেট"
        : "Advertiser Sign In — Haat Ad Market",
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
  const session = await auth();
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="login" />
      <RoleLoginView
        locale={safeLocale}
        roleKey="advertiser"
        titleEn="Advertiser Sign In"
        titleBn="বিজ্ঞাপনদাতা সাইন ইন"
        subtitleEn="Launch CPC Sponsored Listings across Homepage Hero, Shop Top, Search Sponsored, and Product Page placements from the Haat Ad Market portal."
        subtitleBn="হাট অ্যাড মার্কেট পোর্টাল থেকে হোমপেজ হিরো, শপ টপ, সার্চ স্পনসরড ও প্রোডাক্ট পেজ প্লেসমেন্টে সিপিসি স্পনসরড লিস্টিং চালু করুন।"
        redirectTo={`/${safeLocale}/ads`}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
