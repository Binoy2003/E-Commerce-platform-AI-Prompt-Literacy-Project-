"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { signOut } from "next-auth/react";
import {
  ClipboardList,
  LogOut,
  Megaphone,
  MessageSquare,
  Package,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { PORTAL_OPTIONS, type PortalKey } from "@/lib/portals";

const PORTAL_ICONS: Record<PortalKey, typeof UserRound> = {
  customer: UserRound,
  seller: Store,
  advertiser: Megaphone,
  vendor_staff: Package,
  manager: ClipboardList,
  support: MessageSquare,
  admin: ShieldCheck,
};

export function PortalOptionsNav({
  role,
  locale,
  activeKey,
}: {
  role: PortalKey;
  locale: "en" | "bn";
  activeKey: string;
}) {
  const tRoles = useTranslations("roles");
  const Icon = PORTAL_ICONS[role];
  const options = PORTAL_OPTIONS[role];
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    const syncHash = () => setActiveHash(window.location.hash || "");
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  return (
    <nav
      aria-label={
        locale === "bn"
          ? `${tRoles(role)} পোর্টাল অপশন`
          : `${tRoles(role)} portal options`
      }
      className="haat-card-elevated mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5"
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            {locale === "bn" ? "সক্রিয় পোর্টাল" : "Active Portal"}
          </p>
          <p className="text-xs font-semibold text-ink">{tRoles(role)}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {options.map((opt) => {
          const optHash = opt.href.includes("#")
            ? `#${opt.href.split("#")[1]}`
            : "";
          const isActive = activeHash
            ? optHash === activeHash
            : opt.key === activeKey;
          return (
            <Link
              key={opt.key}
              href={opt.href}
              onClick={() => setActiveHash(optHash)}
              aria-current={isActive ? "page" : undefined}
              className={`haat-press inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-xs font-medium transition-colors ${
                isActive
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-border bg-bg text-ink-muted hover:border-primary/40 hover:bg-surface-warm hover:text-ink"
              }`}
            >
              {locale === "bn" ? opt.labelBn : opt.labelEn}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() =>
            void signOut({
              callbackUrl:
                role === "customer" ? `/${locale}/login` : `/${locale}/portals`,
            })
          }
          className="haat-press inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-danger/30 bg-bg px-3.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/10"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{locale === "bn" ? "লগ আউট" : "Log out"}</span>
        </button>
      </div>
    </nav>
  );
}
