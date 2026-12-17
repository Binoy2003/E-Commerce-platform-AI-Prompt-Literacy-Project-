import { getTranslations, setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import { getStorefrontProductBySlug } from "@/modules/catalog/queries";
import { Link } from "@/i18n/routing";
import { SiteHeader } from "@/components/SiteHeader";
import { ProductDetailView } from "@/components/ProductDetailView";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const session = await auth();
  const [{ product }] = await Promise.all([
    getStorefrontProductBySlug(slug),
    Promise.resolve(),
  ]);

  if (!product) {
    const t = await getTranslations({
      locale: safeLocale,
      namespace: "panels",
    });
    return (
      <>
        <SiteHeader
          locale={safeLocale}
          userRole={isHaatRole(session?.user?.role) ? session.user.role : null}
          active="shop"
        />
        <main className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            {t("productNotFoundTitle")}
          </p>
          <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
            {t("productNotFoundTitle")}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-ink-muted">
            {t("productNotFoundBody")}
          </p>
          <Link
            href="/shop"
            className="haat-press mt-6 inline-flex min-h-[48px] items-center rounded-md bg-primary px-6 text-sm font-medium text-primary-fg hover:bg-primary-hover"
          >
            {t("backToShop")}
          </Link>
        </main>
        <Footer locale={safeLocale} />
      </>
    );
  }

  return (
    <>
      <SiteHeader
        locale={safeLocale}
        userRole={isHaatRole(session?.user?.role) ? session.user.role : null}
        active="shop"
      />
      <ProductDetailView locale={safeLocale} product={product} />
      <Footer locale={safeLocale} />
    </>
  );
}
