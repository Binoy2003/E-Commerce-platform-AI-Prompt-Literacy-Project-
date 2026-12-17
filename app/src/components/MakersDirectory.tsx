"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  ArrowUpRight,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import type { StorefrontMaker } from "@/modules/catalog/queries";

function makerImageForSlug(slug: string): string {
  if (slug.includes("tangail") || slug.includes("karim")) {
    return "/assets/editorial/maker-tangail-loom.webp";
  }
  if (slug.includes("kantha") || slug.includes("jessore") || slug.includes("padma")) {
    return "/assets/editorial/maker-jessore-kantha.webp";
  }
  if (slug.includes("dhamrai") || slug.includes("banik")) {
    return "/assets/editorial/maker-dhamrai-brass.webp";
  }
  return "/assets/editorial/cat-handicrafts.webp";
}

export function MakersDirectory({
  locale,
  makers,
}: {
  locale: "en" | "bn";
  makers: StorefrontMaker[];
}) {
  const t = useTranslations("makers");

  return (
    <main className="pb-16">
      <section className="border-b border-border bg-surface-warm">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {t("directoryEyebrow")}
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-medium leading-tight text-ink sm:text-5xl">
            {t("directoryTitle")}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            {t("directorySubtitle")}
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            {t("workshopCount", { count: makers.length })}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="haat-stagger grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {makers.map((maker) => {
            const name = locale === "bn" ? maker.nameBn : maker.nameEn;
            const region = locale === "bn" ? maker.regionBn : maker.regionEn;
            const bio = locale === "bn" ? maker.bioBn : maker.bioEn;
            const image = makerImageForSlug(maker.slug);
            return (
              <article
                key={maker.id}
                className="haat-card-shadow group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-surface-warm">
                  <Image
                    src={image}
                    alt={name}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="haat-media-fade object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-success">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("verified")}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-2xl font-medium leading-snug text-ink">
                      {name}
                    </h2>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-bg px-2.5 py-1 text-xs font-medium text-ink">
                      <Star
                        className="h-3.5 w-3.5 fill-marigold text-marigold"
                        aria-hidden="true"
                      />
                      {maker.ratingAvg.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {region}
                  </p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-muted">
                    {bio}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link
                      href={`/shop?maker=${maker.slug}`}
                      className="haat-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-fg hover:bg-primary-hover"
                    >
                      {t("viewCatalog")}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/account"
                      className="haat-press inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-surface px-4 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm"
                    >
                      {t("viewWorkshop")}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
