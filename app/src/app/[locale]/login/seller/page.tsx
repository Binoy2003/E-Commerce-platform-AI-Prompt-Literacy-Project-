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
    title: locale === "bn" ? "বিক্রেতা সাইন ইন" : "Seller Sign In",
  };
}

export default async function SellerLoginPage({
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
        roleKey="seller"
        titleEn="Seller Sign In"
        titleBn="বিক্রেতা সাইন ইন"
        subtitleEn="Manage your workshop catalog, inventory, customer orders, and vendor staff from one seller workspace."
        subtitleBn="একটি বিক্রেতা ওয়ার্কস্পেস থেকে আপনার কর্মশালার ক্যাটালগ, ইনভেন্টরি, গ্রাহক অর্ডার ও ভেন্ডর স্টাফ পরিচালনা করুন।"
        redirectTo={`/${safeLocale}/seller`}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
