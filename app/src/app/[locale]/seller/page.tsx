import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { canAccessPanel, isHaatRole, PANEL_ACCESS } from "@/lib/rbac";
import { getSellerDashboard, getSellerEarningsSummary, getSellerInventoryDashboardData } from "@/modules/rbac/queries";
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

  const [dashboardData, inventoryData, earningsData] =
    allowed && session?.user?.id && role
      ? await Promise.all([
          getSellerDashboard(session.user.id, role),
          getSellerInventoryDashboardData(session.user.id, role),
          getSellerEarningsSummary(session.user.id, role),
        ])
      : [null, null, null];

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="panel" />
      {allowed && session?.user?.id && role && dashboardData && inventoryData && earningsData ? (
        <SellerPanel
          locale={safeLocale}
          dashboardData={dashboardData}
          inventoryData={inventoryData}
          earningsData={earningsData}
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
