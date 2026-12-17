"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { signIn } from "next-auth/react";
import { LockKeyhole, ShieldCheck, UserCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import {
  getDemoPersonaByRole,
  type HaatRole,
} from "@/lib/rbac";

export function RoleRestricted({
  locale,
  allowedRoles,
  isIsolatedDemo,
}: {
  locale: "en" | "bn";
  allowedRoles: readonly HaatRole[];
  isIsolatedDemo: boolean;
}) {
  const t = useTranslations("panels");
  const tRoles = useTranslations("roles");
  const [busyEmail, setBusyEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function switchPersona(email: string) {
    if (busyEmail) return;
    setBusyEmail(email);
    setError(null);
    try {
      const result = await signIn("demo-persona", { email, redirect: false });
      if (result?.error) {
        setError(t("demoUnavailable"));
        return;
      }
      window.location.reload();
    } catch {
      setError(t("demoUnavailable"));
    } finally {
      setBusyEmail(null);
    }
  }

  const personas = allowedRoles
    .map((role) => getDemoPersonaByRole(role))
    .filter((persona): persona is NonNullable<typeof persona> => Boolean(persona));

  return (
    <main className="haat-stagger mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <section className="haat-glass rounded-2xl border p-6 sm:p-8">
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

        {isIsolatedDemo ? (
          <div className="mt-6 space-y-3">
            <div className="flex flex-wrap gap-3">
              {personas.map((persona) => (
                <button
                  key={persona.email}
                  type="button"
                  disabled={Boolean(busyEmail)}
                  onClick={() => void switchPersona(persona.email)}
                  className="haat-press inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  {busyEmail === persona.email
                    ? t("switching")
                    : t("switchTo", { role: tRoles(persona.role) })}
                </button>
              ))}
            </div>
            <Link
              href="/account"
              className="haat-press inline-flex min-h-[44px] items-center text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
            >
              {t("goAccount")}
            </Link>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-border bg-surface-warm/70 p-4">
            <p className="text-sm text-ink-muted">{t("demoUnavailable")}</p>
            <Link
              href="/account"
              className="haat-press mt-3 inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover"
            >
              {t("goAccount")}
            </Link>
          </div>
        )}

        {error && (
          <p role="alert" className="haat-toast mt-4 text-sm text-danger">
            {error}
          </p>
        )}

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
