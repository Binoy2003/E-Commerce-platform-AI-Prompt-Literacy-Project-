import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import {
  getFeaturedStorefrontCategories,
  getFeaturedStorefrontProducts,
} from "@/modules/catalog/queries";
import { SiteHeader } from "@/components/SiteHeader";
import { ShopCatalog } from "@/components/ShopCatalog";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const session = await auth();
  const [{ products }, { categories }] = await Promise.all([
    getFeaturedStorefrontProducts(),
    getFeaturedStorefrontCategories(),
  ]);

  return (
    <>
      <SiteHeader
        locale={safeLocale}
        userRole={isHaatRole(session?.user?.role) ? session.user.role : null}
        active="shop"
      />
      <ShopCatalog
        locale={safeLocale}
        products={products}
        categories={categories}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
