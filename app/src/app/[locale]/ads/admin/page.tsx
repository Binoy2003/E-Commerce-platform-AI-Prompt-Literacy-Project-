import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { AdsAdminClient } from "@/components/AdsAdminClient";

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
        ? "বিজ্ঞাপন মডারেশন ও রাজস্ব — হাট"
        : "Ad Moderation & Revenue — Haat",
    description:
      locale === "bn"
        ? "হাটের স্পন্সরড লিস্টিং অনুমোদন, প্রত্যাখ্যান, পজ ও প্ল্যাটফর্ম বিজ্ঞাপন রাজস্ব দেখুন।"
        : "Review, approve, reject or pause Haat Sponsored Listings and track platform ad revenue.",
  };
}

export default async function AdsAdminPage({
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
      <SiteHeader locale={safeLocale} userRole={role} active="none" />
      <AdsAdminClient locale={safeLocale} />
      <Footer locale={safeLocale} />
    </>
  );
}
