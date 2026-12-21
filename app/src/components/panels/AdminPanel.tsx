"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Code2,
  History,
  Megaphone,
  PackageSearch,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
  UserPlus,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { PortalOptionsNav } from "@/components/panels/PortalOptionsNav";
import { AdminDevInboxCard } from "@/components/panels/AdminDevInboxCard";
import {
  HAAT_ROLES,
  ROLE_PERMISSIONS,
  type HaatRole,
} from "@/lib/rbac";
import type {
  AdminApprovedSellerRow,
  AdminAuditRow,
  AdminSellerStatusCounts,
  AdminStaffAssignmentRow,
  AdminStaffUserRow,
  AdminUserRow,
} from "@/modules/rbac/queries";

const ROLE_BAR_COLORS: Record<HaatRole, string> = {
  customer: "bg-primary",
  seller: "bg-success",
  vendor_staff: "bg-marigold",
  manager: "bg-accent",
  support: "bg-warning",
  admin: "bg-danger",
};

export function AdminPanel({
  locale,
  currentUserId,
  users: initialUsers,
  audits,
  staffUsers,
  approvedSellers,
  sellerStatusCounts,
  assignments: initialAssignments,
}: {
  locale: "en" | "bn";
  currentUserId: string;
  users: AdminUserRow[];
  audits: AdminAuditRow[];
  staffUsers: AdminStaffUserRow[];
  approvedSellers: AdminApprovedSellerRow[];
  sellerStatusCounts?: AdminSellerStatusCounts;
  assignments: AdminStaffAssignmentRow[];
}) {
  const t = useTranslations("panels");
  const tRoles = useTranslations("roles");
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [drafts, setDrafts] = useState<Record<string, HaatRole>>(() =>
    Object.fromEntries(initialUsers.map((user) => [user.id, user.role]))
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [staffAssignments, setStaffAssignments] =
    useState(initialAssignments);
  const [selectedStaffUserId, setSelectedStaffUserId] = useState("");
  const [selectedSellerId, setSelectedSellerId] = useState("");
  const [staffBusy, setStaffBusy] = useState<string | null>(null);
  const [staffErrorMsg, setStaffErrorMsg] = useState<string | null>(null);
  const [staffSuccessMsg, setStaffSuccessMsg] = useState<string | null>(null);

  const sellerCounts: AdminSellerStatusCounts = sellerStatusCounts ?? {
    approved: approvedSellers.length,
    pending: 0,
    suspended: 0,
  };

  const roleCounts = HAAT_ROLES.reduce<Record<HaatRole, number>>(
    (acc, role) => {
      acc[role] = users.filter((user) => user.role === role).length;
      return acc;
    },
    {
      customer: 0,
      seller: 0,
      vendor_staff: 0,
      manager: 0,
      support: 0,
      admin: 0,
    }
  );

  const totalUsers = users.length;
  const rolePct = (count: number) =>
    totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0;

  const kpis = [
    {
      key: "users",
      label: t("adminKpiUsers"),
      hint: t("adminKpiUsersHint"),
      value: totalUsers,
      icon: Users,
      badgeClass: "border-primary/30 bg-primary/10 text-primary",
    },
    {
      key: "approved-sellers",
      label: t("adminKpiApprovedSellers"),
      hint: t("adminKpiApprovedSellersHint"),
      value: sellerCounts.approved,
      icon: Store,
      badgeClass: "border-success/30 bg-success/10 text-success",
    },
    {
      key: "pending-sellers",
      label: t("adminKpiPendingSellers"),
      hint: t("adminKpiPendingSellersHint"),
      value: sellerCounts.pending,
      icon: PackageSearch,
      badgeClass: "border-warning/30 bg-warning/10 text-warning",
    },
    {
      key: "audit-events",
      label: t("adminKpiAuditEvents"),
      hint: t("adminKpiAuditEventsHint"),
      value: audits.length,
      icon: History,
      badgeClass: "border-accent/30 bg-accent/10 text-accent",
    },
  ];

  const portals = [
    {
      key: "seller",
      href: "/seller",
      label: t("adminPortalSeller"),
      icon: Store,
    },
    {
      key: "manager",
      href: "/manager",
      label: t("adminPortalManager"),
      icon: ShieldCheck,
    },
    {
      key: "support",
      href: "/support",
      label: t("adminPortalSupport"),
      icon: Ticket,
    },
    {
      key: "vendor-staff",
      href: "/vendor-staff",
      label: t("adminPortalVendorStaff"),
      icon: PackageSearch,
    },
    {
      key: "ads",
      href: "/ads",
      label: t("adminPortalAdCampaigns"),
      icon: Megaphone,
    },
    {
      key: "ads-admin",
      href: "/ads/admin",
      label: t("adminPortalAds"),
      icon: Megaphone,
    },
    {
      key: "developers",
      href: "/developers",
      label: t("adminPortalDevelopers"),
      icon: Code2,
    },
    {
      key: "how-we-built-it",
      href: "/how-we-built-it",
      label: t("adminPortalHowBuilt"),
      icon: BookOpen,
    },
  ];

  function staffStatusLabel(status: string) {
    if (status === "active") return t("adminStaffStatusActive");
    if (status === "suspended") return t("adminStaffStatusSuspended");
    if (status === "invited") return t("adminStaffStatusInvited");
    return status;
  }

  async function submitStaffAssignment(
    action: "assign" | "revoke",
    userId: string,
    sellerId: string
  ) {
    if (staffBusy) return;
    if (!userId || !sellerId) {
      setStaffSuccessMsg(null);
      setStaffErrorMsg(t("adminStaffNeedSelection"));
      return;
    }
    const pendingKey = `${action}:${userId}:${sellerId}`;
    setStaffBusy(pendingKey);
    setStaffErrorMsg(null);
    setStaffSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/staff-assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, sellerId, action }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        title?: string;
        assignment?: {
          id: string;
          userId: string;
          sellerId: string;
          status: string;
          title: string | null;
          updatedAt: string;
        };
      };
      if (!res.ok || !data.assignment) {
        setStaffErrorMsg(data.title ?? t("adminStaffError"));
        return;
      }
      const updated = data.assignment;
      setStaffAssignments((prev) => {
        const exists = prev.some(
          (item) =>
            item.userId === updated.userId && item.sellerId === updated.sellerId
        );
        if (exists) {
          return prev.map((item) =>
            item.userId === updated.userId && item.sellerId === updated.sellerId
              ? {
                  ...item,
                  status: updated.status,
                  title: updated.title ?? item.title,
                  updatedAt: updated.updatedAt ?? item.updatedAt,
                }
              : item
          );
        }
        const staffUser = staffUsers.find((item) => item.id === updated.userId);
        const seller = approvedSellers.find(
          (item) => item.id === updated.sellerId
        );
        return [
          {
            id: updated.id,
            userId: updated.userId,
            userName: staffUser?.fullName ?? null,
            userEmail: staffUser?.email ?? null,
            sellerId: updated.sellerId,
            sellerName: seller?.name ?? "",
            sellerNameBn: seller?.nameBn ?? "",
            status: updated.status,
            title: updated.title ?? null,
            updatedAt: updated.updatedAt ?? new Date().toISOString(),
          },
          ...prev,
        ];
      });
      setStaffSuccessMsg(
        action === "assign" ? t("adminStaffAssigned") : t("adminStaffRevoked")
      );
      if (action === "assign") {
        setSelectedStaffUserId("");
        setSelectedSellerId("");
      }
      router.refresh();
    } catch {
      setStaffErrorMsg(t("adminStaffError"));
    } finally {
      setStaffBusy(null);
    }
  }

  async function saveRole(userId: string) {
    if (savingId) return;
    const nextRole = drafts[userId];
    if (!nextRole) return;
    setSavingId(userId);
    setSavedId(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: nextRole }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        title?: string;
        user?: { id: string; role: HaatRole };
      };
      if (!res.ok || !data.user) {
        setErrorMsg(data.title ?? t("adminError"));
        return;
      }
      const confirmedRole = data.user.role;
      setUsers((prev) =>
        prev.map((user) =>
          user.id === userId ? { ...user, role: confirmedRole } : user
        )
      );
      setSavedId(userId);
    } catch {
      setErrorMsg(t("adminError"));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="haat-stagger mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PortalOptionsNav role="admin" locale={locale} activeKey="users" />
      <section className="haat-card-elevated rounded-2xl p-6 sm:p-8">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {t("badge")} · {t("adminTitle")}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">
          {t("adminTitle")}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-ink-muted">
          {t("adminSubtitle")}
        </p>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="haat-toast mt-5 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </div>
      )}
      {savedId && (
        <p
          role="status"
          className="haat-toast mt-5 inline-flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("adminSaved")}
        </p>
      )}

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-5 sm:p-6"
        aria-labelledby="admin-kpis-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="admin-kpis-title"
            className="font-display text-xl font-medium text-ink"
          >
            {t("adminOverviewTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted">
            {t("adminSellerApprovalNote")}: {sellerCounts.approved} /{" "}
            {sellerCounts.pending}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <article key={kpi.key} className="haat-card-elevated rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      {kpi.label}
                    </p>
                    <p className="tabular-price mt-2 text-2xl font-semibold text-ink">
                      {kpi.value}
                    </p>
                  </div>
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${kpi.badgeClass}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {kpi.hint}
                </p>
              </article>
            );
          })}
        </div>

      </section>

      <section className="mt-6" aria-labelledby="admin-portals-title">
        <h2
          id="admin-portals-title"
          className="font-display text-xl font-medium text-ink"
        >
          {t("adminPortalLinksTitle")}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <Link
                key={portal.key}
                href={portal.href}
                className="haat-card-elevated group flex items-center justify-between gap-3 rounded-xl p-4"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink">
                      {portal.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-ink-muted">
                      {t("adminPortalOpen")}
                    </span>
                  </span>
                </span>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="haat-card-elevated mt-6 rounded-2xl p-6" aria-labelledby="admin-users-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="admin-users-title" className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("adminUsersTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {users.length}
          </span>
        </div>

        <div className="haat-stagger mt-5 overflow-x-auto rounded-xl border border-border-strong bg-bg">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                <th className="px-4 py-3 font-medium">{t("adminName")}</th>
                <th className="px-4 py-3 font-medium">{t("adminEmail")}</th>
                <th className="px-4 py-3 font-medium">{t("adminRole")}</th>
                <th className="px-4 py-3 font-medium">{t("adminChangeRole")}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isSelf = user.id === currentUserId;
                const draftRole = drafts[user.id] ?? user.role;
                return (
                  <tr
                    key={user.id}
                    className="border-b border-border/60 last:border-b-0"
                  >
                    <td className="px-4 py-3 text-xs font-medium text-ink">
                      {user.fullName}
                      {isSelf && (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          {t("adminCurrentUser")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      {user.email}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="rounded-full border border-border-strong bg-surface-warm px-2.5 py-0.5 font-medium text-ink">
                        {tRoles(user.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor={`role-${user.id}`} className="sr-only">
                          {t("adminChangeRole")}
                        </label>
                        <select
                          id={`role-${user.id}`}
                          disabled={isSelf}
                          value={draftRole}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [user.id]: e.target.value as HaatRole,
                            }))
                          }
                          className="haat-field min-h-[40px] rounded-md border border-border-strong bg-surface px-2.5 text-xs text-ink disabled:opacity-60"
                        >
                          {HAAT_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {tRoles(role)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={
                            isSelf ||
                            savingId === user.id ||
                            draftRole === user.role
                          }
                          onClick={() => void saveRole(user.id)}
                          className="haat-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-40"
                        >
                          {savingId === user.id
                            ? t("adminSaving")
                            : t("adminSaveRole")}
                        </button>
                        {isSelf && (
                          <span className="text-[11px] text-ink-muted">
                            {t("adminSelfNote")}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section
        className="haat-section-band mt-6 rounded-2xl border border-border-strong p-4 sm:p-5"
        aria-label={t("adminRoleBreakdownTitle")}
      >
        <div className="mt-4 rounded-xl border border-border-strong bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {t("adminRoleBreakdownTitle")}
            </h3>
            <span className="text-[11px] text-ink-muted">{totalUsers}</span>
          </div>
          <div
            className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-warm"
            role="img"
            aria-label={t("adminRoleBreakdownTitle")}
          >
            {HAAT_ROLES.map((role) =>
              roleCounts[role] > 0 ? (
                <div
                  key={role}
                  className={`haat-progress h-full ${ROLE_BAR_COLORS[role]}`}
                  style={{ width: `${rolePct(roleCounts[role])}%` }}
                  title={`${tRoles(role)}: ${roleCounts[role]}`}
                />
              ) : null
            )}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {HAAT_ROLES.map((role) => (
              <div
                key={role}
                className="rounded-lg border border-border-strong bg-bg p-3"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${ROLE_BAR_COLORS[role]}`}
                    aria-hidden="true"
                  />
                  <p className="truncate text-[11px] font-medium text-ink-muted">
                    {tRoles(role)}
                  </p>
                </div>
                <p className="tabular-price mt-1 text-lg font-semibold text-ink">
                  {roleCounts[role]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="staff"
        className="haat-section-band mt-8 scroll-mt-24 rounded-2xl border border-border-strong p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
              <UserPlus className="h-5 w-5 text-primary" aria-hidden="true" />
              {t("adminStaffTitle")}
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-ink-muted">
              {t("adminStaffSubtitle")}
            </p>
          </div>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {staffAssignments.length}
          </span>
        </div>

        {staffErrorMsg && (
          <div
            role="alert"
            className="haat-toast mt-4 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            {staffErrorMsg}
          </div>
        )}
        {staffSuccessMsg && (
          <p
            role="status"
            className="haat-toast mt-4 inline-flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-4 py-2.5 text-sm text-success"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {staffSuccessMsg}
          </p>
        )}

        <div className="mt-5 grid gap-3 rounded-xl border border-border-strong bg-surface p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label
              htmlFor="admin-staff-user"
              className="mb-1.5 block text-xs font-medium text-ink-muted"
            >
              {t("adminStaffUser")}
            </label>
            <select
              id="admin-staff-user"
              value={selectedStaffUserId}
              disabled={staffBusy !== null}
              onChange={(e) => setSelectedStaffUserId(e.target.value)}
              className="haat-field min-h-[44px] w-full rounded-md border border-border-strong bg-bg px-3 text-sm text-ink disabled:opacity-60"
            >
              <option value="">
                {staffUsers.length === 0
                  ? t("adminStaffNoUsers")
                  : t("adminStaffSelectUser")}
              </option>
              {staffUsers.map((staffUser) => (
                <option key={staffUser.id} value={staffUser.id}>
                  {staffUser.fullName} · {staffUser.email}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="admin-staff-seller"
              className="mb-1.5 block text-xs font-medium text-ink-muted"
            >
              {t("adminStaffSeller")}
            </label>
            <select
              id="admin-staff-seller"
              value={selectedSellerId}
              disabled={staffBusy !== null}
              onChange={(e) => setSelectedSellerId(e.target.value)}
              className="haat-field min-h-[44px] w-full rounded-md border border-border-strong bg-bg px-3 text-sm text-ink disabled:opacity-60"
            >
              <option value="">
                {approvedSellers.length === 0
                  ? t("adminStaffNoSellers")
                  : t("adminStaffSelectSeller")}
              </option>
              {approvedSellers.map((seller) => (
                <option key={seller.id} value={seller.id}>
                  {locale === "bn" ? seller.nameBn : seller.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={
              !selectedStaffUserId ||
              !selectedSellerId ||
              staffBusy !== null
            }
            onClick={() =>
              void submitStaffAssignment(
                "assign",
                selectedStaffUserId,
                selectedSellerId
              )
            }
            className="haat-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-40"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {staffBusy ===
            `assign:${selectedStaffUserId}:${selectedSellerId}`
              ? t("adminStaffAssigning")
              : t("adminStaffAssign")}
          </button>
        </div>

        <h3 className="mt-6 font-display text-lg font-medium text-ink">
          {t("adminStaffTableTitle")}
        </h3>
        {staffAssignments.length === 0 ? (
          <p className="mt-3 rounded-xl border border-border-strong bg-surface p-5 text-sm text-ink-muted">
            {t("adminStaffEmpty")}
          </p>
        ) : (
          <div className="haat-stagger mt-4 overflow-x-auto rounded-xl border border-border-strong bg-surface">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3 font-medium">
                    {t("adminStaffColUser")}
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {t("adminStaffColSeller")}
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {t("adminStaffColStatus")}
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {t("adminStaffColUpdated")}
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {t("adminStaffColAction")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {staffAssignments.map((assignment) => {
                  const rowKey = `${assignment.userId}:${assignment.sellerId}`;
                  const isSuspended = assignment.status === "suspended";
                  const statusClass =
                    assignment.status === "active"
                      ? "border-success/40 bg-success/10 text-success"
                      : isSuspended
                        ? "border-danger/40 bg-danger/10 text-danger"
                        : "border-border-strong bg-surface-warm text-ink-muted";
                  return (
                    <tr
                      key={assignment.id}
                      className="border-b border-border/60 last:border-b-0"
                    >
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-ink">
                          {assignment.userName ?? "—"}
                        </p>
                        {assignment.userEmail && (
                          <p className="mt-0.5 text-ink-muted">
                            {assignment.userEmail}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink">
                        {locale === "bn"
                          ? assignment.sellerNameBn
                          : assignment.sellerName}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-medium ${statusClass}`}
                        >
                          {staffStatusLabel(assignment.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-muted">
                        {new Date(assignment.updatedAt).toLocaleString(
                          locale === "bn" ? "bn-BD" : "en-BD",
                          { timeZone: "Asia/Dhaka" }
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={
                            isSuspended ||
                            staffBusy !== null
                          }
                          onClick={() =>
                            void submitStaffAssignment(
                              "revoke",
                              assignment.userId,
                              assignment.sellerId
                            )
                          }
                          className="haat-press inline-flex min-h-[36px] items-center rounded-md border border-danger/40 bg-danger/10 px-3 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-40"
                        >
                          {staffBusy === `revoke:${rowKey}`
                            ? t("adminStaffRevoking")
                            : t("adminStaffRevoke")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="haat-card-elevated mt-8 rounded-2xl p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          {t("adminRoleMatrixTitle")}
        </h2>
        <div className="haat-stagger mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {HAAT_ROLES.map((role) => (
            <article
              key={role}
              className="rounded-xl border border-border-strong bg-bg p-4"
            >
              <h3 className="font-display text-lg font-medium text-ink">
                {tRoles(role)}
              </h3>
              <p className="mt-1 text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                {role}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                {t("adminPermissions")}: {ROLE_PERMISSIONS[role].length}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ROLE_PERMISSIONS[role].map((permission) => (
                  <span
                    key={permission}
                    className="rounded-full border border-border-strong bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-muted"
                  >
                    {permission}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        id="audit"
        className="haat-section-band mt-8 scroll-mt-24 rounded-2xl border border-border-strong p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <History className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("adminAuditTitle")}
          </h2>
          <span className="rounded-full border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
            {audits.length}
          </span>
        </div>

        {audits.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border-strong bg-surface p-5 text-sm text-ink-muted">
            {t("adminAuditEmpty")}
          </p>
        ) : (
          <ul className="haat-stagger mt-5 space-y-3">
            {audits.map((audit) => (
              <li
                key={audit.id}
                className="haat-card-elevated rounded-xl p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {audit.action}{" "}
                    <span className="font-normal text-ink-muted">
                      · {audit.targetType} {audit.targetId.slice(0, 8)}
                    </span>
                  </p>
                  <span className="text-ink-muted">
                    {new Date(audit.createdAt).toLocaleString(
                      locale === "bn" ? "bn-BD" : "en-BD",
                      { timeZone: "Asia/Dhaka" }
                    )}
                  </span>
                </div>
                <p className="mt-1 text-ink-muted">
                  {audit.actorName ?? "—"} · {audit.diffPreview}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AdminDevInboxCard locale={locale} />
    </main>
  );
}
