import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { canAccessPanel, isHaatRole, PANEL_ACCESS } from "@/lib/rbac";
import { getSellerDashboard, getSellerInventoryDashboardData } from "@/modules/rbac/queries";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";
import { SellerPanel } from "@/components/panels/SellerPanel";

export const dynamic = "force-dynamic";

export default async function SellerPanelPage({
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
  const allowed = Boolean(session?.user?.id) && canAccessPanel(role, "seller");

  const [dashboardData, inventoryData] = allowed && session?.user?.id && role
    ? role === "admin"
      ? await Promise.all([
          getSellerDashboard(session.user.id, role),
          getSellerInventoryDashboardData(session.user.id, role),
        ])
      : [await getSellerDashboard(session.user.id, role), await getSellerInventoryDashboardData(session.user.id, role)]
    : [null, null];

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="panel" />
      {allowed && session?.user?.id && role && dashboardData && inventoryData ? (
        <SellerPanel
          locale={safeLocale}
          dashboardData={dashboardData}
          inventoryData={inventoryData}
        />
      ) : (
        <RoleRestricted
          locale={safeLocale}
          allowedRoles={PANEL_ACCESS.seller}
          isIsolatedDemo={isIsolatedDemo}
        />
      )}
      <Footer locale={safeLocale} />
    </>
  );
}
