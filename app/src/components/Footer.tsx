import { useTranslations } from "next-intl";
import { ShieldCheck, Truck, Wallet } from "lucide-react";
import { Link } from "@/i18n/routing";
import { BrandWordmark } from "./BrandWordmark";

export function Footer({ locale }: { locale: "en" | "bn" }) {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");

  return (
    <footer className="mt-24 border-t border-border bg-surface-warm/70">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandWordmark locale={locale} />
            <p className="mt-4 max-w-md text-sm text-ink-muted">{t("about")}</p>
            <div className="mt-6 flex flex-wrap gap-4 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-success" />
                {t("openBox")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-primary" />
                {t("sslcommerz")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-success" />
                {t("privacy")}
              </span>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              {t("colShop")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
              <li>
                <a href="#collections" className="hover:text-ink transition-colors">
                  {nav("collections")}
                </a>
              </li>
              <li>
                <a href="#makers" className="hover:text-ink transition-colors">
                  {nav("makers")}
                </a>
              </li>
              <li>
                <Link href="/account" className="hover:text-ink transition-colors">
                  {nav("account")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
              {t("colTrust")}
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-ink-muted">
              {t("demoDisclosure")}
            </p>
            <p className="mt-3 text-xs text-ink-muted">
              Dhaka, Bangladesh · BDT (৳) · Asia/Dhaka (+06:00)
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
