import { setRequestLocale } from "next-intl/server";
import { trackOrder } from "@/modules/orders/queries";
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

  const orderNumber = searchParamsObj.order;
  const guestToken = searchParamsObj.token;

  let orderData = null;
  if (orderNumber && guestToken) {
    orderData = await trackOrder(orderNumber, guestToken);
  }

  return <TrackView locale={safeLocale} orderData={orderData} />;
}
