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
    title:
      locale === "bn"
        ? "অপারেশন ম্যানেজার সাইন ইন"
        : "Operations Manager Sign In",
  };
}

export default async function ManagerLoginPage({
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
        roleKey="manager"
        titleEn="Operations Manager Sign In"
        titleBn="অপারেশন ম্যানেজার সাইন ইন"
        subtitleEn="Review product moderation queues and oversee marketplace orders across Bangladesh."
        subtitleBn="পণ্য মডারেশন সারি পর্যালোচনা করুন এবং বাংলাদেশজুড়ে মার্কেটপ্লেস অর্ডার তদারকি করুন।"
        redirectTo={`/${safeLocale}/manager`}
        demoEmail="nadia@haat.demo"
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
