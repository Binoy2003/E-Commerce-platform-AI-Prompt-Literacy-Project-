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
    title: locale === "bn" ? "ভেন্ডর স্টাফ সাইন ইন" : "Vendor Staff Sign In",
  };
}

export default async function VendorStaffLoginPage({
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
        roleKey="vendor_staff"
        titleEn="Vendor Staff Sign In"
        titleBn="ভেন্ডর স্টাফ সাইন ইন"
        subtitleEn="Sign in to update inventory for your assigned seller workshop with scoped access."
        subtitleBn="নির্ধারিত বিক্রেতা কর্মশালার ইনভেন্টরি হালনাগাদ করতে সীমিত অ্যাক্সেসসহ সাইন ইন করুন।"
        redirectTo={`/${safeLocale}/vendor-staff`}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
