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

type RoleLoginRoleKey =
  | "customer"
  | "seller"
  | "advertiser"
  | "vendor_staff"
  | "manager"
  | "support"
  | "admin";

const ROLE_PORTALS: ReadonlyArray<{
  roleKey: RoleLoginRoleKey;
  href: string;
  icon: typeof UserRound;
}> = [
  { roleKey: "customer", href: "/login", icon: UserRound },
  { roleKey: "seller", href: "/login/seller", icon: Store },
  { roleKey: "advertiser", href: "/login/advertiser", icon: Megaphone },
  { roleKey: "vendor_staff", href: "/login/vendor-staff", icon: Package },
  { roleKey: "manager", href: "/login/manager", icon: ClipboardList },
  { roleKey: "support", href: "/login/support", icon: MessageSquare },
  { roleKey: "admin", href: "/login/admin", icon: ShieldCheck },
];

export function RoleLoginView({
  locale,
  roleKey,
  titleEn,
  titleBn,
  subtitleEn,
  subtitleBn,
  redirectTo,
  demoEmail,
  isIsolatedDemo,
}: {
  locale: "en" | "bn";
  roleKey: RoleLoginRoleKey;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  redirectTo: string;
  demoEmail: string | null;
  isIsolatedDemo: boolean;
}) {
  const router = useRouter();
  const t = useTranslations("account");
  const tRoles = useTranslations("roles");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const title = locale === "bn" ? titleBn : titleEn;
  const subtitle = locale === "bn" ? subtitleBn : subtitleEn;
  const roleLabel = tRoles(roleKey);
  const showDemoHelper = isIsolatedDemo && Boolean(demoEmail);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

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

  function fillDemoEmail() {
    if (!demoEmail) return;
    setEmail(demoEmail);
    setErrorMsg(null);
    const passwordInput = document.getElementById("role-login-password");
    if (passwordInput instanceof HTMLInputElement) {
      passwordInput.focus();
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
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lg">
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
                {errorMsg}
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

            {showDemoHelper && demoEmail && (
              <div className="mt-6 rounded-xl border border-border bg-surface-warm/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  {locale === "bn" ? "ডেমো অ্যাকাউন্ট" : "Demo Account"}
                </p>
                <p className="mt-1.5 break-all text-xs text-ink-muted">
                  {locale === "bn"
                    ? "আইসোলেটেড ডেমো মোডে এই ভূমিকার সিড করা অ্যাকাউন্ট ব্যবহার করুন:"
                    : "Use the seeded isolated-demo account for this role:"}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
                  <code className="break-all text-xs font-medium text-ink">
                    {demoEmail}
                  </code>
                  <button
                    type="button"
                    onClick={fillDemoEmail}
                    className="haat-press inline-flex min-h-[40px] items-center rounded-md border border-border bg-bg px-3 text-xs font-semibold text-primary hover:border-primary hover:bg-surface-warm"
                  >
                    {locale === "bn" ? "ডেমো ইমেইল বসান" : "Fill demo email"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        <section
          aria-labelledby="other-role-portals"
          className="mt-6 rounded-2xl border border-border bg-surface/85 p-5 shadow-sm backdrop-blur-sm sm:p-6"
        >
          <div className="flex items-end justify-between gap-3 border-b border-border pb-3">
            <div>
              <h2
                id="other-role-portals"
                className="font-display text-base font-medium text-ink"
              >
                {locale === "bn"
                  ? "অন্যান্য ভূমিকা পোর্টাল"
                  : "Other Role Portals"}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {locale === "bn"
                  ? "প্রতিটি ভূমিকার জন্য আলাদা নিরাপদ সাইন-ইন পৃষ্ঠা।"
                  : "Each role has its own dedicated secure sign-in page."}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {ROLE_PORTALS.map((portal) => {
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
      </div>
    </main>
  );
}
