import { setRequestLocale } from "next-intl/server";
import {
  getFeaturedStorefrontCategories,
  getFeaturedStorefrontProducts,
} from "@/modules/catalog/queries";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { VisualDemoStorefront } from "@/components/VisualDemoStorefront";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const isIsolatedDemo = assertSafeRuntimeMode();
  const [{ products, source }, { categories }] = await Promise.all([
    getFeaturedStorefrontProducts(),
    getFeaturedStorefrontCategories(),
  ]);

  return (
    <>
      <VisualDemoStorefront
        locale={safeLocale}
        products={products}
        categories={categories}
        catalogSource={source}
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
