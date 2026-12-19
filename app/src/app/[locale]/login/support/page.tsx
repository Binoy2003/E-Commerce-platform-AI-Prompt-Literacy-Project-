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
    title: locale === "bn" ? "সাপোর্ট ডেস্ক সাইন ইন" : "Support Desk Sign In",
  };
}

export default async function SupportLoginPage({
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
        roleKey="support"
        titleEn="Support Desk Sign In"
        titleBn="সাপোর্ট ডেস্ক সাইন ইন"
        subtitleEn="Access customer conversations and order assistance tools for the Haat support desk."
        subtitleBn="হাট সাপোর্ট ডেস্কের গ্রাহক কথোপকথন এবং অর্ডার সহায়তা টুলস ব্যবহার করুন।"
        redirectTo={`/${safeLocale}/support`}
        demoEmail="tariq@haat.demo"
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
