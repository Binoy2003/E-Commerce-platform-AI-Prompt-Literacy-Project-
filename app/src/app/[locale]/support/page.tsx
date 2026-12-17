import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { canAccessPanel, isHaatRole, PANEL_ACCESS } from "@/lib/rbac";
import { getSupportDashboard } from "@/modules/rbac/queries";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";
import { SupportPanel } from "@/components/panels/SupportPanel";

export const dynamic = "force-dynamic";

export default async function SupportPage({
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
  const allowed = Boolean(session?.user?.id) && canAccessPanel(role, "support");

  if (allowed && session?.user?.id && role) {
    const data = await getSupportDashboard(session.user.id, role);
    return (
      <>
        <SiteHeader locale={safeLocale} userRole={role} active="panel" />
        <SupportPanel
          locale={safeLocale}
          orders={data.orders}
          emails={data.emails}
        />
        <Footer locale={safeLocale} />
      </>
    );
  }

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="panel" />
      <RoleRestricted
        locale={safeLocale}
        allowedRoles={PANEL_ACCESS.support}
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
