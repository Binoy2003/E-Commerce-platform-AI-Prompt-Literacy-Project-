import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import {
  ArrowRight,
  ClipboardList,
  LockKeyhole,
  Megaphone,
  MessageSquare,
  Package,
  ShieldCheck,
  Store,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import {
  PORTAL_LOGIN_ROUTES,
  PORTAL_OPTIONS,
  STAFF_PORTAL_KEYS,
  type StaffPortalKey,
} from "@/lib/portals";
import { Link } from "@/i18n/routing";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title:
      locale === "bn"
        ? "পার্টনার ও স্টাফ পোর্টালসমূহ"
        : "Partner & Staff Portals",
  };
}

const PORTAL_META: Record<
  StaffPortalKey,
  {
    icon: typeof Store;
    titleEn: string;
    titleBn: string;
    descEn: string;
    descBn: string;
    badgeEn: string;
    badgeBn: string;
  }
> = {
  seller: {
    icon: Store,
    titleEn: "Seller Portal",
    titleBn: "বিক্রেতা পোর্টাল",
    descEn: "Manage your workshop products, inventory levels, orders, and courier shipments.",
    descBn: "আপনার দোকানের পণ্য, স্টক, অর্ডার এবং কুরিয়ার শিপমেন্ট পরিচালনা করুন।",
    badgeEn: "Partner",
    badgeBn: "পার্টনার",
  },
  advertiser: {
    icon: Megaphone,
    titleEn: "Advertiser Portal",
    titleBn: "বিজ্ঞাপনদাতা পোর্টাল",
    descEn: "Launch sponsored product campaigns and track impressions, clicks, and conversions.",
    descBn: "স্পনসর্ড পণ্যের ক্যাম্পেইন চালু করুন এবং ইম্প্রেশন, ক্লিক ও কনভার্সন দেখুন।",
    badgeEn: "Partner",
    badgeBn: "পার্টনার",
  },
  vendor_staff: {
    icon: Package,
    titleEn: "Vendor Staff Portal",
    titleBn: "ভেন্ডর স্টাফ পোর্টাল",
    descEn: "Update stock counts and monitor low-stock alerts for your assigned workshop only.",
    descBn: "শুধুমাত্র নির্ধারিত দোকানের স্টক আপডেট করুন এবং কম স্টক সতর্কতা দেখুন।",
    badgeEn: "Staff",
    badgeBn: "স্টাফ",
  },
  manager: {
    icon: ClipboardList,
    titleEn: "Manager Portal",
    titleBn: "ম্যানেজার পোর্টাল",
    descEn: "Review and moderate draft listings, oversee operations orders, and approve ads.",
    descBn: "খসড়া পণ্য যাচাই ও মডারেট করুন, অপারেশনস অর্ডার দেখুন এবং বিজ্ঞাপন অনুমোদন করুন।",
    badgeEn: "Operations",
    badgeBn: "অপারেশনস",
  },
  support: {
    icon: MessageSquare,
    titleEn: "Support Desk Portal",
    titleBn: "সাপোর্ট ডেস্ক পোর্টাল",
    descEn: "Look up customer orders, verify COD statuses, and review the support inbox.",
    descBn: "ক্রেতার অর্ডার খুঁজুন, সিওডি অবস্থা যাচাই করুন এবং সাপোর্ট ইনবক্স দেখুন।",
    badgeEn: "Support",
    badgeBn: "সাপোর্ট",
  },
  admin: {
    icon: ShieldCheck,
    titleEn: "Admin Portal",
    titleBn: "অ্যাডমিন পোর্টাল",
    descEn: "Manage user roles, assign vendor staff to sellers, and inspect platform audit logs.",
    descBn: "ব্যবহারকারীর ভূমিকা পরিবর্তন, ভেন্ডর স্টাফ নিয়োগ এবং অডিট লগ পর্যবেক্ষণ করুন।",
    badgeEn: "Admin",
    badgeBn: "অ্যাডমিন",
  },
};

export default async function PortalsHubPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";
  const session = await auth();
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="none" />
      <main className="relative min-h-screen overflow-hidden bg-bg px-4 py-12 text-ink sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary/5 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-accent/5 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl">
          <header className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <LockKeyhole className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {safeLocale === "bn"
                ? "পৃথক রোল-ভিত্তিক প্রবেশ"
                : "Isolated Role-Based Access"}
            </p>
            <h1 className="mt-4 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {safeLocale === "bn"
                ? "পার্টনার ও স্টাফ পোর্টালসমূহ"
                : "Partner & Staff Portals"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              {safeLocale === "bn"
                ? "প্রতিটি ভূমিকার জন্য আলাদা সাইন-ইন পৃষ্ঠা এবং শুধুমাত্র সেই ভূমিকার নিজস্ব অপশনসমূহ রয়েছে। অন্য ভূমিকার অ্যাকাউন্ট দিয়ে প্রবেশ করা যাবে না।"
                : "Each role has its own dedicated sign-in page and strictly isolated workspace options. Accounts cannot sign in through another role's portal."}
            </p>
          </header>

          <section
            aria-label={
              safeLocale === "bn" ? "পোর্টাল তালিকা" : "Available portals"
            }
            className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {STAFF_PORTAL_KEYS.map((key) => {
              const meta = PORTAL_META[key];
              const Icon = meta.icon;
              const options = PORTAL_OPTIONS[key];
              return (
                <article
                  key={key}
                  className="haat-card-elevated flex flex-col justify-between rounded-2xl p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full border border-border bg-surface-warm px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                        {safeLocale === "bn" ? meta.badgeBn : meta.badgeEn}
                      </span>
                    </div>

                    <h2 className="mt-4 font-display text-xl font-medium text-ink">
                      {safeLocale === "bn" ? meta.titleBn : meta.titleEn}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {safeLocale === "bn" ? meta.descBn : meta.descEn}
                    </p>

                    <ul className="mt-4 space-y-1.5 border-t border-border pt-4">
                      {options.map((opt) => (
                        <li
                          key={opt.key}
                          className="flex items-center gap-2 text-xs text-ink-muted"
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                          />
                          <span>
                            {safeLocale === "bn" ? opt.labelBn : opt.labelEn}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={PORTAL_LOGIN_ROUTES[key]}
                    className="haat-press mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-fg hover:bg-primary-hover"
                  >
                    {safeLocale === "bn" ? "সাইন ইন করুন" : "Open Login Portal"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </section>

          <div className="mt-10 rounded-2xl border border-border bg-surface px-5 py-4 text-sm text-ink-muted sm:flex sm:items-center sm:justify-between">
            <p>
              {safeLocale === "bn"
                ? "ক্রেতা হিসেবে কেনাকাটা বা অর্ডার ট্র্যাক করতে চান?"
                : "Shopping as a customer or tracking an order?"}
            </p>
            <Link
              href="/login"
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline sm:mt-0"
            >
              {safeLocale === "bn"
                ? "ক্রেতা সাইন-ইনে যান"
                : "Go to Customer Sign In"}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
      <Footer locale={safeLocale} />
    </>
  );
}
