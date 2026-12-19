import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole, type HaatRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { AdsManagerClient } from "@/components/AdsManagerClient";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";

const ADS_ALLOWED_ROLES: readonly HaatRole[] = ["seller", "manager", "admin"];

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
        ? "হাট অ্যাড মার্কেট — বিজ্ঞাপনদাতা ও বিক্রেতা পোর্টাল"
        : "Haat Ad Market — Advertiser & Seller Portal",
    description:
      locale === "bn"
        ? "হোমপেজ হিরো, শপ টপ, সার্চ স্পনসরড ও প্রোডাক্ট পেজে সিপিসি স্পনসরড লিস্টিং চালু করুন এবং পারফরম্যান্স ট্র্যাক করুন।"
        : "Launch and manage CPC Sponsored Listings across Homepage Hero, Shop Top, Search Sponsored, and Product Page placements.",
  };
}

export default async function AdsMarketPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const session = await auth();
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;
  const allowed =
    Boolean(session?.user?.id) &&
    role !== null &&
    ADS_ALLOWED_ROLES.includes(role);

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="panel" />
      {allowed ? (
        <AdsManagerClient locale={safeLocale} />
      ) : (
        <RoleRestricted locale={safeLocale} allowedRoles={ADS_ALLOWED_ROLES} />
      )}
      <Footer locale={safeLocale} />
    </>
  );
}
