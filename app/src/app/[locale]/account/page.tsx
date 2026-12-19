import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { AccountPortal } from "@/components/AccountPortal";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const session = await auth();

  return (
    <>
      <AccountPortal
        locale={safeLocale}
        user={
          session?.user
            ? {
                id: session.user.id,
                email: session.user.email,
                name: session.user.name,
                role: session.user.role,
              }
            : null
        }
      />
      <Footer locale={safeLocale} />
    </>
  );
}
