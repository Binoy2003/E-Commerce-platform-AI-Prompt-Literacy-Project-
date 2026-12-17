import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { canAccessPanel, isHaatRole, PANEL_ACCESS } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { ManualProductPanel } from "@/components/ManualProductPanel";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";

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
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;
  const allowed = Boolean(session?.user?.id) && canAccessPanel(role, "seller_new");

  if (!allowed) {
    return (
      <>
        <SiteHeader locale={safeLocale} userRole={role} active="panel" />
        <RoleRestricted
          locale={safeLocale}
          allowedRoles={PANEL_ACCESS.seller_new}
          isIsolatedDemo={isIsolatedDemo}
        />
        <Footer locale={safeLocale} />
      </>
    );
  }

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
