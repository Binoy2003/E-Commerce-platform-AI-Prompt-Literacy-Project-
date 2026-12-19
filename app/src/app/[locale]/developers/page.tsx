import { setRequestLocale } from "next-intl/server";
import {
  ArrowUpRight,
  BookOpen,
  Braces,
  CheckCircle2,
  Code2,
  Database,
  Globe2,
  Lock,
  Server,
  ShieldCheck,
  Terminal,
  Truck,
  Wallet,
  Zap,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

type Locale = "en" | "bn";

type EndpointId =
  | "ucp"
  | "llms"
  | "feed"
  | "products"
  | "geo"
  | "shipping"
  | "coupons"
  | "bargain";

interface EndpointSpec {
  id: EndpointId;
  method: "GET" | "POST";
  path: string;
  curl: string;
}

const ENDPOINTS: readonly EndpointSpec[] = [
  {
    id: "ucp",
    method: "GET",
    path: "/.well-known/ucp",
    curl: `curl -s http://localhost:3000/.well-known/ucp`,
  },
  {
    id: "llms",
    method: "GET",
    path: "/llms.txt",
    curl: `curl -s http://localhost:3000/llms.txt`,
  },
  {
    id: "feed",
    method: "GET",
    path: "/api/agent/v1/feed.json",
    curl: `curl -s http://localhost:3000/api/agent/v1/feed.json`,
  },
  {
    id: "products",
    method: "GET",
    path: "/api/agent/v1/products?q=jamdani",
    curl: `curl -s 'http://localhost:3000/api/agent/v1/products?q=jamdani&limit=5'`,
  },
  {
    id: "geo",
    method: "GET",
    path: "/api/v1/bd/geo?division=Dhaka",
    curl: `curl -s 'http://localhost:3000/api/v1/bd/geo?division=Dhaka'`,
  },
  {
    id: "shipping",
    method: "POST",
    path: "/api/v1/bd/shipping-quote",
    curl: `curl -s -X POST http://localhost:3000/api/v1/bd/shipping-quote \\
  -H 'Content-Type: application/json' \\
  -d '{"district":"Dhaka","subtotalPaisa":350000,"sellerCount":1}'`,
  },
  {
    id: "coupons",
    method: "POST",
    path: "/api/coupons/validate",
    curl: `curl -s -X POST http://localhost:3000/api/coupons/validate \\
  -H 'Content-Type: application/json' \\
  -H 'Origin: http://localhost:3000' \\
  -d '{"code":"EID15","subtotalPaisa":250000}'`,
  },
  {
    id: "bargain",
    method: "POST",
    path: "/api/bargain",
    curl: `curl -s -X POST http://localhost:3000/api/bargain \\
  -H 'Content-Type: application/json' \\
  -H 'Origin: http://localhost:3000' \\
  -d '{"productId":"91111111-1111-4111-8111-111111111111","offerPaisa":420000,"round":1,"locale":"en"}'`,
  },
];

interface EndpointCopy {
  title: string;
  description: string;
}

interface TierCopy {
  name: string;
  tagline: string;
  price: string;
  quota: string;
  rate: string;
  features: string[];
  cta: string;
  popular?: boolean;
}

interface DevelopersCopy {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    liveBadge: string;
    stats: Array<{ value: string; label: string }>;
  };
  endpointsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    liveLabel: string;
    curlLabel: string;
  };
  endpoints: Record<EndpointId, EndpointCopy>;
  pricingSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    popularLabel: string;
    footnote: string;
  };
  tiers: TierCopy[];
  closing: {
    eyebrow: string;
    title: string;
    body: string;
    developers: string;
    shop: string;
    login: string;
  };
}

const COPY: Record<Locale, DevelopersCopy> = {
  en: {
    hero: {
      eyebrow: "Haat Developer Platform",
      title: "Build on Bangladesh's handmade commerce layer.",
      subtitle:
        "Discoverable storefront manifests, a live product feed, 64-district delivery quotes, coupon validation, and a floor-protected Dor-Dam bargain engine — all priced in integer BDT paisa.",
      primaryCta: "Start in Sandbox",
      secondaryCta: "Read the builder story",
      liveBadge: "8 live endpoints · BDT native",
      stats: [
        { value: "8", label: "live routes" },
        { value: "64", label: "BD districts" },
        { value: "৳", label: "integer paisa" },
      ],
    },
    endpointsSection: {
      eyebrow: "API Reference",
      title: "Eight live endpoints, ready for curl.",
      subtitle:
        "Public catalog and logistics routes respond with JSON today. Prices are always integer paisa (1 BDT = 100 paisa), with RFC 9457 errors and rate-limit headers.",
      liveLabel: "Live",
      curlLabel: "cURL example",
    },
    endpoints: {
      ucp: {
        title: "Universal Commerce Protocol manifest",
        description:
          "Discover Haat as an agent-ready storefront: capabilities, supported locales (en, bn), BDT currency, and live endpoint URLs. Cache-friendly with public s-maxage=300.",
      },
      llms: {
        title: "Human & LLM-readable store guide",
        description:
          "Plain-text guide for AI assistants covering craft categories, BDT payment rules, 64-district delivery zones, free-shipping threshold, and privacy boundaries.",
      },
      feed: {
        title: "Complete public product feed",
        description:
          "Active, approved catalog only. Returns integer-paisa prices, EN/BN titles, craft origin, maker name, and hero image URL so agents can build storefronts.",
      },
      products: {
        title: "Bilingual product search",
        description:
          "Ranked search across English, Bangla, and Banglish queries with optional category slug and limit (1–50). Try q=jamdani to surface Tangail and Dhakai weaves.",
      },
      geo: {
        title: "Bangladesh geo directory",
        description:
          "Query 8 divisions and 64 districts by English or Bangla name, with upazila lists and dataset totals. Filter with division=Dhaka or district=<name>.",
      },
      shipping: {
        title: "BD shipping quote",
        description:
          "Transparent BDT quote from integer-paisa subtotal and seller count, including Dhaka metro, sub-urban, and nationwide zones, ETA days, multi-seller discount, and free-shipping progress.",
      },
      coupons: {
        title: "Coupon validation",
        description:
          "Validates a public coupon against an integer-paisa subtotal and returns the exact discount without storing PII. Includes same-origin guard and rate-limit protection.",
      },
      bargain: {
        title: "Dor-Dam bargain engine",
        description:
          "Three-round floor-clamped haggle response for a product UUID and offer in paisa. Returns accept, counter, or decline without ever leaking the private floor price.",
      },
    },
    pricingSection: {
      eyebrow: "Pricing in BDT",
      title: "Start free. Upgrade when your traffic does.",
      subtitle:
        "Sandbox billing only in this academic demo. Quotas, rate limits, and keys are enforced inside Postgres — no paid metering service required.",
      popularLabel: "Most popular",
      footnote:
        "Prices in Bangladeshi Taka (BDT). Growth overage is ৳15 per 1,000 requests. Annual and enterprise terms available.",
    },
    tiers: [
      {
        name: "Sandbox",
        tagline: "For prototypes & AI agents",
        price: "৳0",
        quota: "1,000 requests / month",
        rate: "10 requests / min",
        features: [
          "2 test keys (hk_test_*)",
          "Catalog read + llms.txt + UCP manifest",
          "BD geo & shipping quote",
          "Coupon & Dor-Dam sandbox",
        ],
        cta: "Open Sandbox",
      },
      {
        name: "Starter",
        tagline: "For BD agencies & storefronts",
        price: "৳1,499/mo",
        quota: "50,000 requests / month",
        rate: "60 requests / min",
        features: [
          "3 keys (live + test)",
          "Everything in Sandbox",
          "Live checkout sessions",
          "Smart Fit API + webhooks",
          "Email support",
        ],
        cta: "Start Starter",
      },
      {
        name: "Growth",
        tagline: "For commerce & AI products",
        price: "৳4,999/mo",
        quota: "250,000 requests / month",
        rate: "180 requests / min",
        features: [
          "10 keys + 10 webhooks",
          "Everything in Starter",
          "Agentic Checkout API",
          "Bilingual Concierge & Dor-Dam",
          "Overages at ৳15 / 1k requests",
        ],
        cta: "Go Growth",
        popular: true,
      },
    ],
    closing: {
      eyebrow: "Behind the API",
      title: "See how a multi-agent DeepSeek swarm built this platform.",
      body: "From force-RLS Postgres policies to 251+ unit tests and an 8/8 RLS scorecard, the full engineering story is open for faculty review.",
      developers: "Faculty showcase",
      shop: "Browse the shop",
      login: "Sign in",
    },
  },
  bn: {
    hero: {
      eyebrow: "হাট ডেভেলপার প্ল্যাটফর্ম",
      title: "বাংলাদেশের হাতের তৈরি কমার্স লেয়ারে তৈরি করুন।",
      subtitle:
        "স্টোরফ্রন্ট ম্যানিফেস্ট, লাইভ পণ্যের ফিড, ৬৪ জেলার ডেলিভারি কোট, কুপন যাচাই আর ন্যূনতম দর-সুরক্ষিত দর-দাম ইঞ্জিন — সবই বিডিটি ইন্টিজার পয়সায়।",
      primaryCta: "স্যান্ডবক্স শুরু করুন",
      secondaryCta: "নির্মাণের গল্প পড়ুন",
      liveBadge: "৮টি লাইভ এন্ডপয়েন্ট · বিডিটি নেটিভ",
      stats: [
        { value: "৮", label: "লাইভ রুট" },
        { value: "৬৪", label: "বিডি জেলা" },
        { value: "৳", label: "ইন্টিজার পয়সা" },
      ],
    },
    endpointsSection: {
      eyebrow: "এপিআই রেফারেন্স",
      title: "আটটি লাইভ এন্ডপয়েন্ট, সরাসরি curl-এ।",
      subtitle:
        "পাবলিক ক্যাটালগ ও লজিস্টিকস রুটগুলো এখনই JSON ফেরত দেয়। সব দাম ইন্টিজার পয়সায় (১ বিডিটি = ১০০ পয়সা), RFC 9457 ত্রুটি ও রেট-লিমিট হেডারসহ।",
      liveLabel: "লাইভ",
      curlLabel: "cURL উদাহরণ",
    },
    endpoints: {
      ucp: {
        title: "ইউনিভার্সাল কমার্স প্রোটোকল ম্যানিফেস্ট",
        description:
          "হাটকে এজেন্ট-রেডি স্টোরফ্রন্ট হিসেবে আবিষ্কার করুন: ক্যাপাবিলিটি, সমর্থিত লোকেল (en, bn), বিডিটি মুদ্রা ও লাইভ এন্ডপয়েন্ট URL। পাবলিক s-maxage=300 ক্যাশ-বান্ধব।",
      },
      llms: {
        title: "মানুষ ও এলএলএম-পাঠযোগ্য স্টোর গাইড",
        description:
          "এআই সহায়কদের জন্য প্লেইন-টেক্সট গাইড — কারুশিল্পের ক্যাটাগরি, বিডিটি পেমেন্ট নিয়ম, ৬৪ জেলার ডেলিভারি জোন, ফ্রি-শিপিং সীমা ও গোপনীয়তার সীমানা।",
      },
      feed: {
        title: "সম্পূর্ণ পাবলিক পণ্যের ফিড",
        description:
          "শুধু সক্রিয় ও অনুমোদিত ক্যাটালগ। ইন্টিজার-পয়সার দাম, বাংলা/ইংরেজি নাম, কারুশিল্পের উৎস, কারিগরের নাম ও হিরো ছবির URL ফেরত দেয়।",
      },
      products: {
        title: "দ্বিভাষিক পণ্য অনুসন্ধান",
        description:
          "ইংরেজি, বাংলা ও বাংলিশ কোয়েরিতে র‍্যাঙ্কড সার্চ, ঐচ্ছিক ক্যাটাগরি স্লাগ ও লিমিট (১–৫০) সহ। q=jamdani দিয়ে টাঙ্গাইল ও ঢাকাই বুনন দেখুন।",
      },
      geo: {
        title: "বাংলাদেশ ভূ-তথ্য ডিরেক্টরি",
        description:
          "ইংরেজি বা বাংলা নামে ৮ বিভাগ ও ৬৪ জেলা খুঁজুন, উপজেলা তালিকা ও ডেটাসেট মোটসহ। division=Dhaka বা district=<name> দিয়ে ফিল্টার করুন।",
      },
      shipping: {
        title: "বিডি শিপিং কোট",
        description:
          "ইন্টিজার-পয়সার সাবটোটাল ও বিক্রেতা সংখ্যা থেকে স্বচ্ছ বিডিটি কোট — ঢাকা মেট্রো, সাবার্ব ও সারাদেশ জোন, ডেলিভারি সময়, মাল্টি-সেলার ছাড় ও ফ্রি-শিপিং অগ্রগতি।",
      },
      coupons: {
        title: "কুপন যাচাই",
        description:
          "ইন্টিজার-পয়সার সাবটোটালের বিপরীতে পাবলিক কুপন যাচাই করে সঠিক ছাড় ফেরত দেয়, কোনো ব্যক্তিগত তথ্য সংরক্ষণ করে না। Same-origin সুরক্ষা ও রেট-লিমিটসহ।",
      },
      bargain: {
        title: "দর-দাম ইঞ্জিন",
        description:
          "প্রোডাক্ট UUID ও পয়সায় অফারের জন্য তিন রাউন্ডের ন্যূনতম দর-সুরক্ষিত জবাব — গ্রহণ, পাল্টা দর বা প্রত্যাখ্যান; গোপন ন্যূনতম দর কখনো প্রকাশ পায় না।",
      },
    },
    pricingSection: {
      eyebrow: "বিডিটি প্রাইসিং",
      title: "ফ্রিতে শুরু করুন। ট্রাফিক বাড়লে আপগ্রেড করুন।",
      subtitle:
        "এই একাডেমিক ডেমোতে শুধু স্যান্ডবক্স বিলিং। কোটা, রেট-লিমিট ও কী সব পোস্টগ্রেসেই প্রয়োগ হয় — আলাদা পেইড মিটারিং পরিষেবা লাগে না।",
      popularLabel: "সবচেয়ে জনপ্রিয়",
      footnote:
        "দাম বাংলাদেশি টাকায় (BDT)। গ্রোথ ওভারেজ প্রতি ১,০০০ রিকোয়েস্টে ৳15। বার্ষিক ও এন্টারপ্রাইজ শর্ত উপলব্ধ।",
    },
    tiers: [
      {
        name: "Sandbox",
        tagline: "প্রোটোটাইপ ও এআই এজেন্টের জন্য",
        price: "৳0",
        quota: "১,০০০ রিকোয়েস্ট / মাস",
        rate: "১০ রিকোয়েস্ট / মিনিট",
        features: [
          "২টি টেস্ট কী (hk_test_*)",
          "ক্যাটালগ রিড + llms.txt + UCP ম্যানিফেস্ট",
          "বিডি জিও ও শিপিং কোট",
          "কুপন ও দর-দাম স্যান্ডবক্স",
        ],
        cta: "স্যান্ডবক্স খুলুন",
      },
      {
        name: "Starter",
        tagline: "বিডি এজেন্সি ও স্টোরফ্রন্টের জন্য",
        price: "৳1,499/mo",
        quota: "৫০,০০০ রিকোয়েস্ট / মাস",
        rate: "৬০ রিকোয়েস্ট / মিনিট",
        features: [
          "৩টি কী (লাইভ + টেস্ট)",
          "স্যান্ডবক্সের সবকিছু",
          "লাইভ চেকআউট সেশন",
          "স্মার্ট ফিট এপিআই + ওয়েবহুক",
          "ইমেইল সাপোর্ট",
        ],
        cta: "স্টার্টার শুরু করুন",
      },
      {
        name: "Growth",
        tagline: "কমার্স ও এআই প্রোডাক্টের জন্য",
        price: "৳4,999/mo",
        quota: "২,৫০,০০০ রিকোয়েস্ট / মাস",
        rate: "১৮০ রিকোয়েস্ট / মিনিট",
        features: [
          "১০টি কী + ১০টি ওয়েবহুক",
          "স্টার্টারের সবকিছু",
          "এজেন্টিক চেকআউট এপিআই",
          "দ্বিভাষিক কনসিয়ার্জ ও দর-দাম",
          "ওভারেজ প্রতি ১ হাজারে ৳15",
        ],
        cta: "গ্রোথ শুরু করুন",
        popular: true,
      },
    ],
    closing: {
      eyebrow: "এপিআই-এর পেছনে",
      title: "দেখুন কীভাবে মাল্টি-এজেন্ট ডিপসিক স্বার্ম এই প্ল্যাটফর্ম গড়েছে।",
      body: "ফোর্স-আরএলএস পোস্টগ্রেস নীতি থেকে ২৫১+ ইউনিট টেস্ট ও ৮/৮ আরএলএস স্কোরকার্ড — পুরো ইঞ্জিনিয়ারিং গল্প ফ্যাকাল্টি পর্যালোচনার জন্য খোলা।",
      developers: "ফ্যাকাল্টি শোকেস",
      shop: "দোকান ঘুরে দেখুন",
      login: "লগইন",
    },
  },
};

const ENDPOINT_ICONS: Record<EndpointId, typeof Globe2> = {
  ucp: Braces,
  llms: BookOpen,
  feed: Database,
  products: Code2,
  geo: Globe2,
  shipping: Truck,
  coupons: Wallet,
  bargain: Zap,
};

export default async function DevelopersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale: Locale = locale === "bn" ? "bn" : "en";
  const t = COPY[safeLocale];

  const session = await auth();
  const userRole = isHaatRole(session?.user?.role) ? session.user.role : null;

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={userRole} active="developers" />

      <main className="pb-16">
        <section className="border-b border-border bg-surface-warm">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid items-end gap-10 lg:grid-cols-12">
              <div className="haat-anim-fade-up lg:col-span-8">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                  <Terminal className="h-4 w-4" aria-hidden="true" />
                  {t.hero.eyebrow}
                </p>
                <h1 className="mt-3 max-w-3xl font-display text-3xl font-medium leading-tight text-ink sm:text-5xl">
                  {t.hero.title}
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
                  {t.hero.subtitle}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/login"
                    className="haat-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
                  >
                    {t.hero.primaryCta}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/how-we-built-it"
                    className="haat-press inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
                  >
                    {t.hero.secondaryCta}
                  </Link>
                </div>
              </div>

              <div className="haat-stagger grid gap-3 sm:grid-cols-3 lg:col-span-4 lg:grid-cols-1">
                <div className="haat-card-shadow rounded-2xl border border-border bg-surface p-4">
                  <p className="inline-flex items-center gap-2 text-xs font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {t.hero.liveBadge}
                  </p>
                </div>
                {t.hero.stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="haat-card-shadow flex items-baseline justify-between gap-4 rounded-2xl border border-border bg-surface px-4 py-3"
                  >
                    <span className="tabular-price font-display text-2xl font-semibold text-primary">
                      {stat.value}
                    </span>
                    <span className="text-xs font-medium text-ink-muted">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-10 flex flex-wrap gap-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                RFC 9457 errors
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
                <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                RateLimit-* headers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
                <Server className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                X-API-Version 2026-12-01
              </span>
            </div>
          </div>
        </section>

        <section
          id="endpoints"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {t.endpointsSection.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {t.endpointsSection.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {t.endpointsSection.subtitle}
            </p>
          </div>

          <div className="haat-stagger mt-8 grid gap-5 lg:grid-cols-2">
            {ENDPOINTS.map((endpoint) => {
              const endpointCopy = t.endpoints[endpoint.id];
              const EndpointIcon = ENDPOINT_ICONS[endpoint.id];
              const isGet = endpoint.method === "GET";

              return (
                <article
                  key={endpoint.path}
                  className="haat-card-shadow flex flex-col rounded-2xl border border-border bg-surface p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-warm text-primary">
                        <EndpointIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                          isGet
                            ? "border-success/30 bg-success/10 text-success"
                            : "border-accent/30 bg-accent/10 text-accent"
                        }`}
                      >
                        {endpoint.method}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-success"
                        aria-hidden="true"
                      />
                      {t.endpointsSection.liveLabel}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-xl font-medium leading-snug text-ink">
                    {endpointCopy.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                    {endpointCopy.description}
                  </p>

                  <code className="mt-4 block overflow-x-auto rounded-lg border border-border bg-surface-warm px-3 py-2 font-mono text-xs text-ink">
                    {endpoint.path}
                  </code>

                  <div className="mt-4 overflow-hidden rounded-xl border border-border bg-bg">
                    <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.endpointsSection.curlLabel}
                    </div>
                    <pre className="overflow-x-auto p-3.5 text-xs leading-relaxed text-ink">
                      <code>{endpoint.curl}</code>
                    </pre>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="pricing"
          className="border-y border-border bg-surface-warm"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                {t.pricingSection.eyebrow}
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
                {t.pricingSection.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {t.pricingSection.subtitle}
              </p>
            </div>

            <div className="haat-stagger mt-8 grid gap-6 lg:grid-cols-3">
              {t.tiers.map((tier) => (
                <article
                  key={tier.name}
                  className={`haat-card-shadow relative flex flex-col rounded-2xl border bg-surface p-6 ${
                    tier.popular
                      ? "border-primary ring-1 ring-primary/30"
                      : "border-border"
                  }`}
                >
                  {tier.popular && (
                    <span className="absolute right-5 top-5 rounded-full bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-fg">
                      {t.pricingSection.popularLabel}
                    </span>
                  )}

                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    {tier.name}
                  </p>
                  <p className="mt-1 text-sm text-ink-muted">{tier.tagline}</p>

                  <p className="tabular-price mt-6 font-display text-4xl font-semibold leading-none text-ink">
                    {tier.price}
                  </p>

                  <div className="mt-4 grid gap-2 text-xs text-ink-muted">
                    <span className="rounded-lg border border-border bg-bg px-3 py-2 font-medium text-ink">
                      {tier.quota}
                    </span>
                    <span className="rounded-lg border border-border bg-bg px-3 py-2 font-medium text-ink">
                      {tier.rate}
                    </span>
                  </div>

                  <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink-muted">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-success"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/login"
                    className={`haat-press mt-6 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md px-4 text-sm font-medium ${
                      tier.popular
                        ? "bg-primary text-primary-fg hover:bg-primary-hover"
                        : "border border-border bg-surface text-ink hover:border-primary hover:bg-surface-warm"
                    }`}
                  >
                    {tier.cta}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>

            <p className="mt-6 text-xs leading-relaxed text-ink-muted">
              {t.pricingSection.footnote}
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {t.closing.eyebrow}
            </p>
            <h2 className="mt-2 max-w-2xl font-display text-2xl font-medium leading-snug text-ink sm:text-3xl">
              {t.closing.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
              {t.closing.body}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/how-we-built-it"
                className="haat-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover"
              >
                {t.closing.developers}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/shop"
                className="haat-press inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
              >
                {t.closing.shop}
              </Link>
              <Link
                href="/login"
                className="haat-press inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
              >
                {t.closing.login}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer locale={safeLocale} />
    </>
  );
}
