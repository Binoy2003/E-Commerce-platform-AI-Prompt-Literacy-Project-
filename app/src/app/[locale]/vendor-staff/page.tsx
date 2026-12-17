import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { canAccessPanel, isHaatRole, PANEL_ACCESS } from "@/lib/rbac";
import { getVendorStaffDashboard } from "@/modules/rbac/queries";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";
import { VendorStaffPanel } from "@/components/panels/VendorStaffPanel";

export const dynamic = "force-dynamic";

export default async function VendorStaffPage({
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
  const allowed =
    Boolean(session?.user?.id) && canAccessPanel(role, "vendor_staff");

  if (allowed && session?.user?.id && role) {
    const data = await getVendorStaffDashboard(session.user.id, role);
    return (
      <>
        <SiteHeader locale={safeLocale} userRole={role} active="panel" />
        <VendorStaffPanel
          locale={safeLocale}
          assignments={data.assignments}
          items={data.items}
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
        allowedRoles={PANEL_ACCESS.vendor_staff}
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
