import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { canAccessPanel, isHaatRole, PANEL_ACCESS } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";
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
        ? "বিজ্ঞাপন মডারেশন ও আয় — হাট অ্যাড অপস"
        : "Ad Moderation & Revenue — Haat Ad Ops",
    description:
      locale === "bn"
        ? "স্পনসরড লিস্টিং মডারেশন কিউ, কারণসহ অনুমোদন/প্রত্যাখ্যান, প্লেসমেন্ট ব্রেকডাউন ও প্ল্যাটফর্ম বিজ্ঞাপন আয়।"
        : "Review the Sponsored Listings approval queue, moderate campaigns with reasons, and monitor platform ad revenue by placement.",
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

  const isIsolatedDemo = assertSafeRuntimeMode();
  const session = await auth();
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;
  const allowed =
    Boolean(session?.user?.id) && canAccessPanel(role, "manager");

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="panel" />
      {allowed ? (
        <AdsAdminClient locale={safeLocale} />
      ) : (
        <RoleRestricted
          locale={safeLocale}
          allowedRoles={PANEL_ACCESS.manager}
          isIsolatedDemo={isIsolatedDemo}
        />
      )}
      <Footer locale={safeLocale} />
    </>
  );
}
