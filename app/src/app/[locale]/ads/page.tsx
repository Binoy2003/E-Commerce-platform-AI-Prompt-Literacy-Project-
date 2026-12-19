import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { AdsManagerClient } from "@/components/AdsManagerClient";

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
        ? "হাট বিজ্ঞাপন বাজার — স্পন্সরড লিস্টিং"
        : "Haat Ad Market — Sponsored Listings",
    description:
      locale === "bn"
        ? "বিক্রেতা ও বিজ্ঞাপনদাতাদের জন্য সীমিত CPC স্পন্সরড লিস্টিং ক্যাম্পেইন পরিচালনা করুন।"
        : "Launch and manage capped CPC Sponsored Listings campaigns across Haat's storefront placements.",
  };
}

export default async function AdsPortalPage({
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
      <AdsManagerClient locale={safeLocale} />
      <Footer locale={safeLocale} />
    </>
  );
}
