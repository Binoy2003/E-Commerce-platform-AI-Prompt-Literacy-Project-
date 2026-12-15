import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

export default function NotFoundPage() {
  const t = useTranslations("errors");
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <Image
        src="/assets/empty-states/empty-search.svg"
        alt=""
        width={96}
        height={96}
        unoptimized
        className="mb-6"
      />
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
