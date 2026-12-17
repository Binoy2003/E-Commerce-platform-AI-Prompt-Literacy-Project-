"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";

export function LocaleSwitcher() {
  const locale = useLocale();
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();

  const nextLocale = locale === "en" ? "bn" : "en";

  return (
    <button
      type="button"
      onClick={() => router.replace(pathname, { locale: nextLocale })}
      aria-label={`Switch language to ${nextLocale === "bn" ? "Bangla" : "English"}`}
      className="haat-press inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surface-warm hover:border-primary/40"
    >
      {t("switchLang")}
    </button>
  );
}
