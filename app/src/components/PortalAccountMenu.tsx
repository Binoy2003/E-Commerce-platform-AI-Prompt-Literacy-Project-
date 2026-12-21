"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { signOut } from "next-auth/react";
import {
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  Megaphone,
  MessageSquare,
  Package,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { getPanelRouteForRole, isHaatRole, type HaatRole } from "@/lib/rbac";
import {
  PORTAL_LOGIN_ROUTES,
  STAFF_PORTAL_KEYS,
  type StaffPortalKey,
} from "@/lib/portals";

const STAFF_PORTAL_ICONS: Record<StaffPortalKey, typeof Store> = {
  seller: Store,
  advertiser: Megaphone,
  vendor_staff: Package,
  manager: ClipboardList,
  support: MessageSquare,
  admin: ShieldCheck,
};

export function PortalAccountMenu({
  locale,
  userRole = null,
}: {
  locale: "en" | "bn";
  userRole?: HaatRole | null;
}) {
  const tNav = useTranslations("nav");
  const tRoles = useTranslations("roles");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const role = isHaatRole(userRole) ? userRole : null;
  const logoutRedirect =
    role === "customer" ? `/${locale}/login` : `/${locale}/portals`;

  useEffect(() => {
    if (!open) return;

    function handleMouseDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${
          role
            ? "border-primary/40 bg-surface text-primary hover:border-primary hover:bg-surface-warm"
            : "border-border bg-surface text-ink hover:border-primary/40 hover:bg-surface-warm"
        }`}
      >
        {role ? (
          <>
            <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{tRoles(role)}</span>
          </>
        ) : (
          <>
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{tNav("login")}</span>
          </>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-border bg-surface p-2 shadow-lg"
        >
          {role ? (
            <>
              <div className="rounded-xl bg-surface-warm px-3 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  {locale === "bn" ? "সক্রিয় ভূমিকা" : "Signed in as"}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-ink">
                  {tRoles(role)}
                </p>
              </div>

              <div className="mt-1.5 space-y-0.5">
                <Link
                  role="menuitem"
                  href={getPanelRouteForRole(role)}
                  onClick={() => setOpen(false)}
                  className="flex min-h-[38px] items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-warm"
                >
                  <LayoutDashboard className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{locale === "bn" ? "আমার পোর্টাল" : "My Portal"}</span>
                </Link>
                <Link
                  role="menuitem"
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[38px] items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
                >
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  <span>{tNav("account")}</span>
                </Link>
              </div>

              <div className="my-1.5 border-t border-border" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  void signOut({ callbackUrl: logoutRedirect });
                }}
                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-danger transition-colors hover:bg-danger/10"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{locale === "bn" ? "লগ আউট" : "Log out"}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                role="menuitem"
                href="/login"
                onClick={() => setOpen(false)}
                className="flex min-h-[40px] items-center gap-2.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-fg transition-colors hover:bg-primary-hover"
              >
                <UserRound className="h-4 w-4" aria-hidden="true" />
                <span>
                  {locale === "bn" ? "ক্রেতা সাইন ইন" : "Customer Sign In"}
                </span>
              </Link>

              <div className="my-2 border-t border-border" />

              <div className="flex items-center justify-between px-3 pb-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  {locale === "bn"
                    ? "পার্টনার ও স্টাফ পোর্টাল"
                    : "Partner & Staff Portals"}
                </p>
                <Link
                  href="/portals"
                  onClick={() => setOpen(false)}
                  className="text-[10px] font-semibold text-primary hover:underline"
                >
                  {locale === "bn" ? "সব দেখুন" : "View Hub"}
                </Link>
              </div>

              <div className="space-y-0.5">
                {STAFF_PORTAL_KEYS.map((key) => {
                  const Icon = STAFF_PORTAL_ICONS[key];
                  return (
                    <Link
                      key={key}
                      role="menuitem"
                      href={PORTAL_LOGIN_ROUTES[key]}
                      onClick={() => setOpen(false)}
                      className="flex min-h-[36px] items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-warm hover:text-ink"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tRoles(key)}</span>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
