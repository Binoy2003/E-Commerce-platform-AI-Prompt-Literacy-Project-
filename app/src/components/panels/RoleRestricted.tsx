"use client";

import { useTranslations } from "next-intl";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { HaatRole } from "@/lib/rbac";

const ROLE_LOGIN_ROUTES: Record<HaatRole, string> = {
  admin: "/login/admin",
  manager: "/login/manager",
  support: "/login/support",
  vendor_staff: "/login/vendor-staff",
  seller: "/login/seller",
  customer: "/login",
};

export function RoleRestricted({
  locale,
  allowedRoles,
}: {
  locale: "en" | "bn";
  allowedRoles: readonly HaatRole[];
}) {
  const t = useTranslations("panels");
  const tRoles = useTranslations("roles");

  return (
    <main className="haat-stagger mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <section className="haat-card-elevated rounded-2xl p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-warm text-accent">
          <LockKeyhole className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t("badge")}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-ink">
          {t("restrictedTitle")}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">{t("restrictedBody")}</p>

        <div className="mt-6 flex flex-wrap gap-3">
          {allowedRoles.map((role) => (
            <Link
              key={role}
              href={ROLE_LOGIN_ROUTES[role]}
              className="haat-press inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {t("signInAs", { role: tRoles(role) })}
            </Link>
          ))}
        </div>

        <p className="mt-4 text-xs text-ink-muted">
          {locale === "bn"
            ? "অনুমোদিত ভূমিকা: "
            : "Authorized roles: "}
          {allowedRoles.map((role) => tRoles(role)).join(", ")}
        </p>
      </section>
    </main>
  );
}
