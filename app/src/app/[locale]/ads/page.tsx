import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { and, asc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { products, sellers } from "@/db/schema";
import { isHaatRole, type HaatRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { AdsManagerClient } from "@/components/AdsManagerClient";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";

const ADS_ALLOWED_ROLES: readonly HaatRole[] = ["seller", "manager", "admin"];

export const dynamic = "force-dynamic";

interface SelectableProduct {
  id: string;
  titleEn: string;
  titleBn: string;
  slug: string;
  pricePaisa: number;
}

async function getSelectableProducts(
  userId: string,
  role: HaatRole
): Promise<SelectableProduct[]> {
  try {
    return await asUser({ userId, role }, async (tx) => {
      const baseSelection = {
        id: products.id,
        titleEn: products.titleEn,
        titleBn: products.titleBn,
        slug: products.slug,
        pricePaisa: products.basePricePaisa,
      };

      if (role === "seller") {
        const [ownSeller] = await tx
          .select({ id: sellers.id })
          .from(sellers)
          .where(
            and(eq(sellers.ownerId, userId), eq(sellers.status, "approved"))
          )
          .limit(1);

        if (!ownSeller) {
          return [];
        }

        return tx
          .select(baseSelection)
          .from(products)
          .where(
            and(
              eq(products.sellerId, ownSeller.id),
              eq(products.status, "active")
            )
          )
          .orderBy(asc(products.titleEn))
          .limit(100);
      }

      return tx
        .select(baseSelection)
        .from(products)
        .where(eq(products.status, "active"))
        .orderBy(asc(products.titleEn))
        .limit(100);
    });
  } catch (err: unknown) {
    console.error("[ads] Failed to load selectable products:", err);
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title:
      locale === "bn"
        ? "হাট অ্যাড মার্কেট — বিজ্ঞাপনদাতা ও বিক্রেতা পোর্টাল"
        : "Haat Ad Market — Advertiser & Seller Portal",
    description:
      locale === "bn"
        ? "হোমপেজ হিরো, শপ টপ, সার্চ স্পনসরড ও প্রোডাক্ট পেজে সিপিসি স্পনসরড লিস্টিং চালু করুন এবং পারফরম্যান্স ট্র্যাক করুন।"
        : "Launch and manage CPC Sponsored Listings across Homepage Hero, Shop Top, Search Sponsored, and Product Page placements.",
  };
}

export default async function AdsMarketPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?:
    | Promise<{ productId?: string | string[] }>
    | { productId?: string | string[] };
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const session = await auth();
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;
  const allowed =
    Boolean(session?.user?.id) &&
    role !== null &&
    ADS_ALLOWED_ROLES.includes(role);

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawProductId = resolvedSearchParams?.productId;
  const initialProductId =
    (typeof rawProductId === "string"
      ? rawProductId
      : Array.isArray(rawProductId)
        ? rawProductId[0]
        : undefined
    )?.trim() || undefined;

  const selectableProducts =
    allowed && session?.user?.id && role
      ? await getSelectableProducts(session.user.id, role)
      : [];

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="panel" />
      {allowed ? (
        <AdsManagerClient
          locale={safeLocale}
          products={selectableProducts}
          initialProductId={initialProductId}
          userRole={role ?? undefined}
        />
      ) : (
        <RoleRestricted locale={safeLocale} allowedRoles={ADS_ALLOWED_ROLES} />
      )}
      <Footer locale={safeLocale} />
    </>
  );
}
