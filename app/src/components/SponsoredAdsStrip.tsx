"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Megaphone } from "lucide-react";
import { Link } from "@/i18n/routing";
import { formatPaisaToBdt } from "@/lib/format";
import type { DemoProduct } from "@/modules/catalog/demo-catalog";

interface SponsoredCampaign {
  id: string;
  productId: string;
  title: string;
  placement: string;
}

export function SponsoredAdsStrip({
  locale,
  products,
}: {
  locale: "en" | "bn";
  products: DemoProduct[];
}) {
  const [campaigns, setCampaigns] = useState<SponsoredCampaign[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/ads/sponsored?limit=4")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { campaigns?: unknown } | null) => {
        if (!active || !data || !Array.isArray(data.campaigns)) return;
        const parsed = data.campaigns.filter(
          (c): c is SponsoredCampaign =>
            typeof c === "object" &&
            c !== null &&
            typeof (c as Record<string, unknown>).id === "string" &&
            typeof (c as Record<string, unknown>).productId === "string" &&
            typeof (c as Record<string, unknown>).title === "string"
        );
        setCampaigns(parsed);
      })
      .catch(() => {
        // Silently omit sponsored strip if endpoint fails
      });
    return () => {
      active = false;
    };
  }, []);

  const matched = campaigns
    .map((campaign) => ({
      campaign,
      product: products.find((p) => p.id === campaign.productId),
    }))
    .filter(
      (item): item is { campaign: SponsoredCampaign; product: DemoProduct } =>
        Boolean(item.product)
    );

  if (matched.length === 0) return null;

  return (
    <section
      aria-label={locale === "bn" ? "স্পনসর্ড পণ্য" : "Sponsored products"}
      className="mb-8 rounded-2xl border border-border bg-surface-warm p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
        <Megaphone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span>{locale === "bn" ? "স্পনসর্ড" : "Sponsored"}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {matched.map(({ campaign, product }) => (
          <Link
            key={campaign.id}
            href={`/products/${product.slug}`}
            className="haat-press flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5 hover:border-primary/40"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-warm">
              <Image
                src={product.heroImage}
                alt={locale === "bn" ? product.titleBn : product.titleEn}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">
                {locale === "bn" ? product.titleBn : product.titleEn}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {campaign.title}
              </p>
              <p className="tabular-price mt-0.5 text-xs font-semibold text-primary">
                {formatPaisaToBdt(product.pricePaisa, locale)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
