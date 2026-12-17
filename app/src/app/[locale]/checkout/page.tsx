import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { CheckoutView } from "./client";
import type { SessionUser } from "./client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const session = await auth();

  return <CheckoutView locale={safeLocale} sessionUser={session?.user as SessionUser | null} />;
}
