"use client";

import { useTranslations } from "next-intl";

export default function LocaleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errors");
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-6 h-12 w-12 rounded-full border border-border bg-surface-warm flex items-center justify-center text-accent font-display text-xl">
        !
      </div>
      <h1 className="font-display text-3xl font-medium text-ink">
        {t("errorTitle")}
      </h1>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-fg transition-colors hover:bg-primary-hover"
      >
        {t("tryAgain")}
      </button>
    </main>
  );
}
