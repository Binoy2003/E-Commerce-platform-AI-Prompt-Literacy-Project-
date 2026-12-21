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
    title: locale === "bn" ? "ক্রেতা সাইন ইন" : "Customer Sign In",
  };
}

export default async function CustomerLoginPage({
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
        roleKey="customer"
        titleEn="Customer Sign In"
        titleBn="ক্রেতা সাইন ইন"
        subtitleEn="Sign in to track orders, manage your Bangladesh delivery addresses, and check out faster."
        subtitleBn="অর্ডার ট্র্যাক করুন, আপনার বাংলাদেশ ডেলিভারি ঠিকানা পরিচালনা করুন এবং দ্রুত চেকআউট করুন।"
        redirectTo={`/${safeLocale}/account`}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
