import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

export default function NotFoundPage() {
  const t = useTranslations("errors");
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <svg
        width="72"
        height="72"
        viewBox="0 0 72 72"
        fill="none"
        aria-hidden="true"
        className="mb-6 text-ink-muted"
      >
        <rect
          x="10"
          y="22"
          width="52"
          height="38"
          rx="6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M24 22V16a12 12 0 0 1 24 0v6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <h1 className="font-display text-3xl font-medium text-ink">
        {t("notFoundTitle")}
      </h1>
      <p className="mt-3 text-sm text-ink-muted">{t("notFoundBody")}</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover"
      >
        {t("backHome")}
      </Link>
    </main>
  );
}
