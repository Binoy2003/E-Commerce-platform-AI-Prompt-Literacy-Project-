"use client";

import { useTranslations } from "next-intl";
import {
  Code2,
  Home,
  LayoutGrid,
  LogIn,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  UserRound,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { getPanelRouteForRole, isHaatRole, type HaatRole } from "@/lib/rbac";
import { useBag } from "./BagContext";
import { BrandWordmark } from "./BrandWordmark";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";

type HeaderSection =
  | "home"
  | "shop"
  | "makers"
  | "sell"
  | "developers"
  | "account"
  | "login"
  | "panel"
  | "none";

type HeaderLinkKey = Exclude<HeaderSection, "none" | "panel">;

const linkIcons: Record<HeaderLinkKey, typeof Home> = {
  home: Home,
  shop: LayoutGrid,
  makers: Store,
  sell: Tag,
  developers: Code2,
  account: UserRound,
  login: LogIn,
};

export function SiteHeader({
  locale,
  userRole = null,
  active = "none",
}: {
  locale: "en" | "bn";
  userRole?: HaatRole | null;
  active?: HeaderSection;
}) {
  const tNav = useTranslations("nav");
  const tRoles = useTranslations("roles");
  const { bagCount, setBagOpen } = useBag();

  const role = isHaatRole(userRole) ? userRole : null;
  const panelRoute = role ? getPanelRouteForRole(role) : "/account";
  const panelLabel = role ? tRoles(role) : tNav("rolePanel");

  const links: Array<{
    key: HeaderLinkKey;
    href: string;
    label: string;
  }> = [
    { key: "home", href: "/", label: tNav("home") },
    { key: "shop", href: "/shop", label: tNav("shop") },
    { key: "makers", href: "/makers", label: tNav("makers") },
    { key: "account", href: "/account", label: tNav("account") },
    { key: "sell", href: "/sell", label: tNav("sell") },
    { key: "developers", href: "/developers", label: tNav("developers") },
    { key: "login", href: "/login", label: tNav("login") },
  ];

  return (
    <header className="haat-glass sticky top-0 z-40 border-b">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandWordmark locale={locale} />

        <nav
          aria-label={locale === "bn" ? "মূল নেভিগেশন" : "Main navigation"}
          className="hidden items-center gap-4 text-sm text-ink-muted lg:flex"
        >
          {links.map((link) => (
            <Link
              key={link.key}
              href={link.href}
              aria-current={active === link.key ? "page" : undefined}
              className={`haat-press inline-flex min-h-[44px] items-center transition-colors hover:text-ink ${
                active === link.key ? "font-semibold text-ink" : ""
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={panelRoute}
            aria-current={active === "panel" ? "page" : undefined}
            className={`haat-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${
              active === "panel"
                ? "border-primary bg-primary text-primary-fg hover:bg-primary-hover"
                : "border-primary/40 bg-surface text-primary hover:border-primary hover:bg-surface-warm"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{tNav("rolePanel")}</span>
            {role && <span className="hidden lg:inline">· {panelLabel}</span>}
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href={panelRoute}
            aria-label={`${tNav("rolePanel")}${role ? `: ${panelLabel}` : ""}`}
            className="haat-press inline-flex h-11 w-11 items-center justify-center rounded-full border border-primary/40 bg-surface text-primary hover:border-primary hover:bg-surface-warm md:hidden"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </Link>
          <LocaleSwitcher />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            aria-label={tNav("cart")}
            className="haat-press relative inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-3.5 text-xs font-medium text-primary-fg hover:bg-primary-hover"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{tNav("cart")}</span>
            <span className="tabular-price rounded-full bg-surface/20 px-1.5 py-0.5 text-[11px] font-semibold">
              {bagCount}
            </span>
          </button>
        </div>
      </div>

      <nav
        aria-label={locale === "bn" ? "মোবাইল নেভিগেশন" : "Mobile navigation"}
        className="flex items-center gap-4 overflow-x-auto border-t border-border px-4 py-1.5 text-xs text-ink-muted lg:hidden"
      >
        {links.map((link) => {
          const Icon = linkIcons[link.key];
          return (
            <Link
              key={link.key}
              href={link.href}
              aria-current={active === link.key ? "page" : undefined}
              className={`haat-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 transition-colors hover:text-ink ${
                active === link.key ? "font-semibold text-ink" : ""
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {link.label}
            </Link>
          );
        })}
        <Link
          href={panelRoute}
          aria-current={active === "panel" ? "page" : undefined}
          className={`haat-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 transition-colors hover:text-ink ${
            active === "panel" ? "font-semibold text-ink" : ""
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          {tNav("rolePanel")}
        </Link>
      </nav>
    </header>
  );
}
