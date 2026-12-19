import { setRequestLocale } from "next-intl/server";
import { auth } from "@/lib/auth";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";
import { canAccessPanel, isHaatRole, PANEL_ACCESS } from "@/lib/rbac";
import { getAdminDashboard, getAdminStaffAssignmentData } from "@/modules/rbac/queries";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { RoleRestricted } from "@/components/panels/RoleRestricted";
import { AdminPanel } from "@/components/panels/AdminPanel";

export const dynamic = "force-dynamic";

export default async function AdminPage({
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
  const allowed = Boolean(session?.user?.id) && canAccessPanel(role, "admin");

  if (allowed && session?.user?.id && role) {
    const [data, staffData] = await Promise.all([
      getAdminDashboard(session.user.id, role),
      getAdminStaffAssignmentData(session.user.id, role),
    ]);
    return (
      <>
        <SiteHeader locale={safeLocale} userRole={role} active="panel" />
        <AdminPanel
          locale={safeLocale}
          currentUserId={session.user.id}
          users={data.users}
          audits={data.audits}
          staffUsers={staffData.staffUsers}
          approvedSellers={staffData.approvedSellers}
          sellerStatusCounts={staffData.sellerStatusCounts}
          assignments={staffData.assignments}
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
        allowedRoles={PANEL_ACCESS.admin}
        isIsolatedDemo={isIsolatedDemo}
      />
      <Footer locale={safeLocale} />
    </>
  );
}
