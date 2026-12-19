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
    title: locale === "bn" ? "সুপার অ্যাডমিন সাইন ইন" : "Super Admin Sign In",
  };
}

export default async function AdminLoginPage({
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
        roleKey="admin"
        titleEn="Super Admin Sign In"
        titleBn="সুপার অ্যাডমিন সাইন ইন"
        subtitleEn="Manage platform roles, staff assignments, and audit logs with elevated Super Admin controls."
        subtitleBn="উন্নত সুপার অ্যাডমিন নিয়ন্ত্রণসহ প্ল্যাটফর্মের ভূমিকা, স্টাফ নিয়োগ ও অডিট লগ পরিচালনা করুন।"
        redirectTo={`/${safeLocale}/admin`}
        demoEmail="admin@haat.demo"
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
