"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { signIn } from "next-auth/react";
import {
  ArrowRight,
  ClipboardList,
  Loader2,
  LockKeyhole,
  Megaphone,
  MessageSquare,
  Package,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { isHaatRole } from "@/lib/rbac";
import {
  PORTAL_LOGIN_ROUTES,
  ROLE_TO_LOGIN_ROUTE,
  STAFF_PORTAL_KEYS,
  type PortalKey,
} from "@/lib/portals";

const PORTAL_ICONS: Record<PortalKey, typeof UserRound> = {
  customer: UserRound,
  seller: Store,
  advertiser: Megaphone,
  vendor_staff: Package,
  manager: ClipboardList,
  support: MessageSquare,
  admin: ShieldCheck,
};

const STAFF_PORTALS = STAFF_PORTAL_KEYS.map((key) => ({
  roleKey: key,
  href: PORTAL_LOGIN_ROUTES[key],
  icon: PORTAL_ICONS[key],
}));

export function RoleLoginView({
  locale,
  roleKey,
  titleEn,
  titleBn,
  subtitleEn,
  subtitleBn,
  redirectTo,
}: {
  locale: "en" | "bn";
  roleKey: PortalKey;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  redirectTo: string;
}) {
  const router = useRouter();
  const t = useTranslations("account");
  const tRoles = useTranslations("roles");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wrongRoleTarget, setWrongRoleTarget] = useState<{
    href: string;
    label: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const isCustomerPortal = roleKey === "customer";
  const title = locale === "bn" ? titleBn : titleEn;
  const subtitle = locale === "bn" ? subtitleBn : subtitleEn;
  const roleLabel = tRoles(roleKey);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    setWrongRoleTarget(null);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        expectedRole: roleKey,
        redirect: false,
      });

      if (result?.code?.startsWith("wrong_role:")) {
        const actualRoleRaw = result.code.slice("wrong_role:".length);
        if (isHaatRole(actualRoleRaw)) {
          const actualLabel = tRoles(actualRoleRaw);
          setWrongRoleTarget({
            href: ROLE_TO_LOGIN_ROUTE[actualRoleRaw],
            label: actualLabel,
          });
          setErrorMsg(
            locale === "bn"
              ? `এই অ্যাকাউন্টটি একটি "${actualLabel}" অ্যাকাউন্ট। অনুগ্রহ করে আপনার নিজস্ব পোর্টাল থেকে সাইন ইন করুন।`
              : `This account belongs to the ${actualLabel} role. Please sign in through your own portal.`
          );
        } else {
          setErrorMsg(
            locale === "bn"
              ? "এই অ্যাকাউন্টের এই পোর্টালে প্রবেশের অনুমতি নেই।"
              : "This account is not permitted to sign in through this portal."
          );
        }
        return;
      }

      if (result?.error) {
        setErrorMsg(
          locale === "bn"
            ? "ভুল ইমেইল অথবা পাসওয়ার্ড (অথবা ইমেইল যাচাই বাকি)।"
            : "Invalid email or password (or email verification pending)."
        );
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMsg(
        locale === "bn"
          ? "সাইন ইন করতে নেটওয়ার্ক ত্রুটি হয়েছে।"
          : "Network error while signing in."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-bg px-4 py-10 text-ink sm:px-6 sm:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary/5 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-accent/5 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-xl">
        <section className="haat-card-elevated overflow-hidden rounded-2xl">
          <header className="relative border-b border-border bg-primary px-6 pb-7 pt-8 text-primary-fg sm:px-8">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-accent"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="inline-flex items-center gap-2 rounded-full border border-primary-fg/25 bg-primary-fg/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
                <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
                {locale === "bn" ? "নিরাপদ প্রবেশ" : "Secure Access"}
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent-fg">
                {roleLabel}
              </span>
            </div>
            <h1 className="mt-5 font-display text-3xl font-medium leading-tight text-primary-fg sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-primary-fg/80">
              {subtitle}
            </p>
          </header>

          <div className="p-6 sm:p-8">
            {errorMsg && (
              <div
                role="alert"
                className="haat-toast mb-5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
              >
                <p>{errorMsg}</p>
                {wrongRoleTarget && (
                  <Link
                    href={wrongRoleTarget.href}
                    className="mt-2 inline-flex items-center gap-1.5 font-semibold underline underline-offset-2 hover:opacity-80"
                  >
                    {locale === "bn"
                      ? `${wrongRoleTarget.label} পোর্টালে যান`
                      : `Go to ${wrongRoleTarget.label} Portal`}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="role-login-email"
                  className="block text-xs font-semibold text-ink"
                >
                  {t("email")}
                </label>
                <input
                  id="role-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="haat-field mt-1.5 min-h-[46px] w-full rounded-md border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-ink-muted/60"
                />
              </div>

              <div>
                <label
                  htmlFor="role-login-password"
                  className="block text-xs font-semibold text-ink"
                >
                  {t("password")}
                </label>
                <input
                  id="role-login-password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="haat-field mt-1.5 min-h-[46px] w-full rounded-md border border-border bg-bg px-3.5 text-sm text-ink"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                aria-busy={busy}
                className="haat-press inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    {locale === "bn" ? "সাইন ইন হচ্ছে…" : "Signing in…"}
                  </>
                ) : (
                  <>
                    {locale === "bn" ? "সাইন ইন করুন" : "Sign in"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </div>
        </section>

        {isCustomerPortal ? (
          <p className="mt-6 text-center text-xs text-ink-muted">
            {locale === "bn"
              ? "নতুন ক্রেতা? "
              : "New to Haat? "}
            <Link
              href="/account"
              className="font-semibold text-primary hover:underline"
            >
              {locale === "bn"
                ? "ক্রেতা অ্যাকাউন্ট তৈরি করুন"
                : "Create a customer account"}
            </Link>
          </p>
        ) : (
          <section
            aria-labelledby="other-role-portals"
            className="haat-card-elevated mt-6 rounded-2xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2
                  id="other-role-portals"
                  className="font-display text-base font-medium text-ink"
                >
                  {locale === "bn"
                    ? "পার্টনার ও স্টাফ পোর্টালসমূহ"
                    : "Partner & Staff Portals"}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {locale === "bn"
                    ? "প্রতিটি ভূমিকার জন্য আলাদা নিরাপদ সাইন-ইন পৃষ্ঠা।"
                    : "Each role has its own dedicated secure sign-in page."}
                </p>
              </div>
              <Link
                href="/portals"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                {locale === "bn" ? "সব পোর্টাল" : "All Portals"}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {STAFF_PORTALS.map((portal) => {
                const Icon = portal.icon;
                const isCurrent = portal.roleKey === roleKey;
                return (
                  <Link
                    key={portal.roleKey}
                    href={portal.href}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`haat-press group flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-xs font-medium ${
                      isCurrent
                        ? "border-primary/40 bg-surface-warm text-ink"
                        : "border-border bg-bg text-ink-muted hover:border-primary/30 hover:bg-surface-warm hover:text-ink"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isCurrent ? "text-primary" : "text-ink-muted"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{tRoles(portal.roleKey)}</span>
                    </span>
                    {isCurrent ? (
                      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                        {locale === "bn" ? "বর্তমান" : "Current"}
                      </span>
                    ) : (
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
