import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { ManualProductPanel } from "@/components/ManualProductPanel";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default async function NewSellerProductPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";

  const isIsolatedDemo = assertSafeRuntimeMode();
  const session = await auth();

  return (
    <>
      <ManualProductPanel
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
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
