import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import { getApprovedSellers } from "@/modules/catalog/queries";
import { SiteHeader } from "@/components/SiteHeader";
import { MakersDirectory } from "@/components/MakersDirectory";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default async function MakersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const session = await auth();
  const { makers } = await getApprovedSellers();

  return (
    <>
      <SiteHeader
        locale={safeLocale}
        userRole={isHaatRole(session?.user?.role) ? session.user.role : null}
        active="makers"
      />
      <MakersDirectory locale={safeLocale} makers={makers} />
      <Footer locale={safeLocale} />
    </>
  );
}
