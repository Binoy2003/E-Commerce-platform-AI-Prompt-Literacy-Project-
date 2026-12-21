import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import { trackOrder } from "@/modules/orders/queries";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { TrackView } from "./client";

export const dynamic = "force-dynamic";

export default async function TrackPage({
  searchParams,
  params,
}: {
  searchParams: Promise<{ order?: string; token?: string }>;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const searchParamsObj = await searchParams;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";
  const session = await auth();
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;

  const orderNumber = searchParamsObj.order;
  const guestToken = searchParamsObj.token;

  let orderData = null;
  if (orderNumber && guestToken) {
    orderData = await trackOrder(orderNumber, guestToken);
  }

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="track" />
      <TrackView
        locale={safeLocale}
        orderData={orderData}
        guestToken={guestToken ?? ""}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
