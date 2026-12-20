"use client";

import { useTranslations } from "next-intl";
import {
  Code2,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  ShoppingBag,
  Store,
  Tag,
  Truck,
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
  | "track"
  | "developers"
  | "account"
  | "login"
  | "panel"
  | "none";

type HeaderLinkKey = Exclude<HeaderSection, "none">;

const linkIcons: Record<HeaderLinkKey, typeof Home> = {
  home: Home,
  shop: LayoutGrid,
  makers: Store,
  sell: Tag,
  track: Truck,
  developers: Code2,
  account: UserRound,
  login: LogIn,
  panel: LayoutDashboard,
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
  const { bagCount, setBagOpen } = useBag();

  const role = isHaatRole(userRole) ? userRole : null;
  const panelRoute = role ? getPanelRouteForRole(role) : "/account";

  const links: Array<{
    key: HeaderLinkKey;
    href: string;
    label: string;
  }> = [
    { key: "home", href: "/", label: tNav("home") },
    { key: "shop", href: "/shop", label: tNav("shop") },
    { key: "makers", href: "/makers", label: tNav("makers") },
    { key: "sell", href: "/sell", label: tNav("sell") },
    { key: "track", href: "/track", label: tNav("track") },
    ...(role
      ? [
          { key: "panel" as const, href: panelRoute, label: tNav("dashboard") },
          { key: "account" as const, href: "/account", label: tNav("account") },
        ]
      : [{ key: "login" as const, href: "/login", label: tNav("login") }]),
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
        </nav>

        <div className="flex items-center gap-2.5">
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
      </nav>
    </header>
  );
}
