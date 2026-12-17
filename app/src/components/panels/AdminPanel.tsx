"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  History,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  HAAT_ROLES,
  ROLE_PERMISSIONS,
  type HaatRole,
} from "@/lib/rbac";
import type {
  AdminAuditRow,
  AdminUserRow,
} from "@/modules/rbac/queries";

export function AdminPanel({
  locale,
  currentUserId,
  users: initialUsers,
  audits,
}: {
  locale: "en" | "bn";
  currentUserId: string;
  users: AdminUserRow[];
  audits: AdminAuditRow[];
}) {
  const t = useTranslations("panels");
  const tRoles = useTranslations("roles");
  const [users, setUsers] = useState(initialUsers);
  const [drafts, setDrafts] = useState<Record<string, HaatRole>>(() =>
    Object.fromEntries(initialUsers.map((user) => [user.id, user.role]))
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      <section className="haat-glass rounded-2xl border p-6 sm:p-8">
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

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("adminUsersTitle")}
          </h2>
          <span className="text-xs text-ink-muted">{users.length}</span>
        </div>

        <div className="haat-stagger mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-ink-muted">
                <th className="py-2 pr-4 font-medium">{t("adminName")}</th>
                <th className="py-2 pr-4 font-medium">{t("adminEmail")}</th>
                <th className="py-2 pr-4 font-medium">{t("adminRole")}</th>
                <th className="py-2 font-medium">{t("adminChangeRole")}</th>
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
                    <td className="py-3 pr-4 text-xs font-medium text-ink">
                      {user.fullName}
                      {isSelf && (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          {t("adminCurrentUser")}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs text-ink-muted">
                      {user.email}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <span className="rounded-full border border-border bg-surface-warm px-2.5 py-0.5 font-medium text-ink">
                        {tRoles(user.role)}
                      </span>
                    </td>
                    <td className="py-3">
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
                          className="haat-field min-h-[40px] rounded-md border border-border bg-bg px-2.5 text-xs text-ink disabled:opacity-60"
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

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          {t("adminRoleMatrixTitle")}
        </h2>
        <div className="haat-stagger mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {HAAT_ROLES.map((role) => (
            <article
              key={role}
              className="rounded-xl border border-border bg-bg p-4"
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
                    className="rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-ink-muted"
                  >
                    {permission}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
          <History className="h-5 w-5 text-primary" aria-hidden="true" />
          {t("adminAuditTitle")}
        </h2>

        {audits.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-surface-warm/60 p-5 text-sm text-ink-muted">
            {t("adminAuditEmpty")}
          </p>
        ) : (
          <ul className="haat-stagger mt-5 space-y-3">
            {audits.map((audit) => (
              <li
                key={audit.id}
                className="rounded-xl border border-border bg-bg p-4 text-xs"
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
    </main>
  );
}
