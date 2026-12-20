import { setRequestLocale } from "next-intl/server";
import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Code2,
  Database,
  FlaskConical,
  GitBranch,
  Layers,
  ScrollText,
  Server,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { auth } from "@/lib/auth";
import { isHaatRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

type Locale = "en" | "bn";

const SWARM_CARD_IDS = [
  "deepseek",
  "routing",
  "qa",
  "prompts",
  "council",
  "branches",
] as const;

type SwarmCardId = (typeof SWARM_CARD_IDS)[number];

const STACK_CARD_IDS = [
  "next",
  "postgres",
  "identity",
  "docker",
] as const;

type StackCardId = (typeof STACK_CARD_IDS)[number];

const SWARM_ICONS: Record<SwarmCardId, typeof Bot> = {
  deepseek: Bot,
  routing: Users,
  qa: FlaskConical,
  prompts: ScrollText,
  council: ShieldCheck,
  branches: GitBranch,
};

const STACK_ICONS: Record<StackCardId, typeof Bot> = {
  next: Code2,
  postgres: Database,
  identity: ShieldCheck,
  docker: Server,
};

interface CardCopy {
  tag: string;
  title: string;
  body: string;
}

interface ScorecardItem {
  value: string;
  label: string;
  detail: string;
}

interface ShowcaseCopy {
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    loginCta: string;
    pills: string[];
  };
  swarmSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  swarm: Record<SwarmCardId, CardCopy>;
  stackSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  stack: Record<StackCardId, CardCopy>;
  scorecardSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  scorecard: ScorecardItem[];
  closing: {
    eyebrow: string;
    title: string;
    body: string;
    developers: string;
    shop: string;
    login: string;
    disclosure: string;
  };
}

const COPY: Record<Locale, ShowcaseCopy> = {
  en: {
    hero: {
      eyebrow: "Faculty Showcase · Engineering",
      title: "Built by a multi-agent DeepSeek swarm on PostgreSQL 16 Force-RLS.",
      subtitle:
        "Haat is a working bilingual Bangladesh marketplace built in public: logged prompts, clean-session QA gates, token-locked design, and a database that refuses cross-tenant leaks.",
      primaryCta: "Explore the API portal",
      secondaryCta: "Browse the shop",
      loginCta: "Sign in",
      pills: [
        "Multi-agent DeepSeek swarm",
        "Next.js 15 + Postgres 16 Force-RLS",
        "251+ unit tests · 8/8 RLS scorecard",
      ],
    },
    swarmSection: {
      eyebrow: "The Swarm",
      title: "Five-tier routing. Clean-session reviewers. One auditable trail.",
      subtitle:
        "Builder work runs first on free OpenCode DeepSeek workers, then Cline and a Colab Qwen fallback; final gatekeeping runs on stronger reviewer models in fresh sessions.",
    },
    swarm: {
      deepseek: {
        tag: "Tier 0 · Builders",
        title: "DeepSeek swarm",
        body: "OpenCode DeepSeek Flash workers take the first pass on pages, APIs, i18n, schemas and tests. Every delegated prompt is appended verbatim to the sub-agent log.",
      },
      routing: {
        tag: "Orchestration",
        title: "Orchestrator & routing",
        body: "The orchestrator splits work across parallel branches, keeps the lead context lean, and fails over on quota limits instead of improvising in one giant context.",
      },
      qa: {
        tag: "Clean-session QA",
        title: "Tester & Bug Finder",
        body: "Fresh-context agents re-verify each branch after lint, typecheck, build and higher-model review — with a zero P0/P1 merge gate.",
      },
      prompts: {
        tag: "Transparency",
        title: "Verbatim prompt trail",
        body: "Human prompts, delegated prompts and session transcripts are kept for faculty inspection, alongside mistake-memory lessons from every failure.",
      },
      council: {
        tag: "Guardrails",
        title: "Adversarial review",
        body: "Ambiguity stops for a human decision or a recorded adversarial council verdict. Security and RLS boundaries are re-tested, never assumed.",
      },
      branches: {
        tag: "Branch discipline",
        title: "Parallel branches, gated merges",
        body: "Non-overlapping work runs in separate worktrees and branches; only verified changes land on main after the clean-session gate.",
      },
    },
    stackSection: {
      eyebrow: "The Stack",
      title: "Next.js 15 + Postgres 16 Force-RLS, shipped in Docker.",
      subtitle:
        "Every layer is chosen for bilingual storefront speed and tenant isolation, with a free-tier cloud path that mirrors local Docker.",
    },
    stack: {
      next: {
        tag: "Frontend",
        title: "Next.js 15 App Router",
        body: "React 19 server components, next-intl EN/BN routing, self-hosted WOFF2 fonts (Fraunces, Inter, Hind Siliguri, Noto Serif Bengali), and zero-raw-hex design tokens.",
      },
      postgres: {
        tag: "Database",
        title: "PostgreSQL 16 + Drizzle",
        body: "21 public tables with ENABLE + FORCE ROW LEVEL SECURITY, column guards, security_invoker views, transaction-scoped asUser() and a read-only haat_anon catalog pool.",
      },
      identity: {
        tag: "Identity",
        title: "Auth.js v5 + Zod",
        body: "Six-role RBAC, server-only modules, constant-time API key hashing, sliding-window rate limits and RFC 9457 problem responses.",
      },
      docker: {
        tag: "Runtime",
        title: "100% Docker & free-tier parity",
        body: "Pull-and-run Docker images, local PostgreSQL, isolated demo mode and a $0 free-tier cloud path — no paid metering or vector database required.",
      },
    },
    scorecardSection: {
      eyebrow: "Quality Scorecard",
      title: "Measured, not promised.",
      subtitle:
        "The teaching demo ships with a visible verification ledger: unit suite, peer-tenant RLS matrix, design guard and bug gate.",
    },
    scorecard: [
      {
        value: "251+",
        label: "unit tests",
        detail:
          "Pure Vitest coverage across schemas, search normalization, delivery quotes, Dor-Dam, RBAC, API key hashing and catalog data.",
      },
      {
        value: "8/8",
        label: "RLS scorecard",
        detail:
          "Live peer-tenant checks block anon, customer, seller, pending-seller, admin and manager boundary leaks.",
      },
      {
        value: "21/21",
        label: "tables with Force-RLS",
        detail:
          "Every public table has row-level security enabled and forced, backed by security-definer role helpers.",
      },
      {
        value: "0",
        label: "raw hex colors",
        detail:
          "Design tokens are enforced by an automated guard across app/src on every commit.",
      },
    ],
    closing: {
      eyebrow: "Open for review",
      title: "The receipts are part of the product.",
      body: "Prompt logs, session transcripts, architectural decisions, benchmark reports and mistake-memory lessons live in the repository docs so faculty can trace how each feature was specified, delegated, verified and merged.",
      developers: "Open developer portal",
      shop: "Enter the storefront",
      login: "Sign in",
      disclosure:
        "Editorial imagery is used for presentation; handmade pieces may vary slightly in weave and finish.",
    },
  },
  bn: {
    hero: {
      eyebrow: "ফ্যাকাল্টি শোকেস · ইঞ্জিনিয়ারিং",
      title: "মাল্টি-এজেন্ট ডিপসিক স্বার্ম ও পোস্টগ্রেস ১৬ ফোর্স-আরএলএস-এ নির্মিত।",
      subtitle:
        "হাট একটি কার্যকর দ্বিভাষিক বাংলাদেশি মার্কেটপ্লেস, যা প্রকাশ্যে তৈরি হয়েছে: লগ করা প্রম্পট, ক্লিন-সেশন কিউএ গেট, টোকেন-লকড ডিজাইন আর ক্রস-টেন্যান্ট লিক প্রতিরোধী ডেটাবেস।",
      primaryCta: "এপিআই পোর্টাল দেখুন",
      secondaryCta: "দোকান ঘুরে দেখুন",
      loginCta: "লগইন",
      pills: [
        "মাল্টি-এজেন্ট ডিপসিক স্বার্ম",
        "নেক্সট.জেএস ১৫ + পোস্টগ্রেস ১৬ ফোর্স-আরএলএস",
        "251+ ইউনিট টেস্ট · 8/8 আরএলএস স্কোরকার্ড",
      ],
    },
    swarmSection: {
      eyebrow: "স್ವার্ম",
      title: "পাঁচ স্তরের রাউটিং। ক্লিন-সেশন রিভিউয়ার। এক অডিটযোগ্য ট্রেইল।",
      subtitle:
        "বিল্ডার কাজ প্রথমে ফ্রি ওপেনকোড ডিপসিক ওয়ার্কারে, তারপর ক্লাইন ও কোলাব কোয়েন ফলব্যাকে চলে; চূড়ান্ত যাচাই নতুন সেশনের শক্তিশালী রিভিউয়ার মডেলে হয়।",
    },
    swarm: {
      deepseek: {
        tag: "টিয়ার ০ · বিল্ডার",
        title: "ডিপসিক স্বার্ম",
        body: "ওপেনকোড ডিপসিক ফ্ল্যাশ ওয়ার্কার প্রথম পাসে পেজ, এপিআই, i18n, স্কিমা ও টেস্ট লেখে। প্রতিটি ডেলিগেটেড প্রম্পট সাব-এজেন্ট লগে হুবহু সংরক্ষিত হয়।",
      },
      routing: {
        tag: "অর্কেস্ট্রেশন",
        title: "অর্কেস্ট্রেটর ও রাউটিং",
        body: "অর্কেস্ট্রেটর কাজ ভাগ করে সমান্তরাল ব্র্যাঞ্চে চালায়, প্রধান কনটেক্সট সংক্ষিপ্ত রাখে আর কোটা শেষ হলে ফেলওভার করে — এক বিশাল কনটেক্সটে অনুমান করে না।",
      },
      qa: {
        tag: "ক্লিন-সেশন কিউএ",
        title: "টেস্টার ও বাগ ফাইন্ডার",
        body: "লিন্ট, টাইপচেক, বিল্ড ও হায়ার-মডেল রিভিউর পর নতুন কনটেক্সটের এজেন্ট প্রতিটি ব্র্যাঞ্চ পুনরায় যাচাই করে — শূন্য P0/P1 মার্জ গেটসহ।",
      },
      prompts: {
        tag: "স্বচ্ছতা",
        title: "হুবহু প্রম্পট ট্রেইল",
        body: "মানুষের প্রম্পট, ডেলিগেটেড প্রম্পট ও সেশন ট্রান্সক্রিপ্ট ফ্যাকাল্টি পর্যালোচনার জন্য সংরক্ষিত থাকে, সঙ্গে প্রতিটি ব্যর্থতার শিক্ষা।",
      },
      council: {
        tag: "গার্ডরেল",
        title: "প্রতিদ্বন্দ্বী পর্যালোচনা",
        body: "অস্পষ্টতা এলে মানুষের সিদ্ধান্ত বা নথিভুক্ত অ্যাডভার্সারিয়াল কাউন্সিল ভের্ডিক্টের জন্য থামে। নিরাপত্তা ও আরএলএস সীমানা প্রতিবার পুনঃপরীক্ষিত।",
      },
      branches: {
        tag: "ব্র্যাঞ্চ শৃঙ্খলা",
        title: "সমান্তরাল ব্র্যাঞ্চ, গেটেড মার্জ",
        body: "আলাদা কাজ আলাদা ওয়ার্কট্রি ও ব্র্যাঞ্চে চলে; ক্লিন-সেশন গেট পেরোলেই কেবল যাচাইকৃত পরিবর্তন main-এ মেশে।",
      },
    },
    stackSection: {
      eyebrow: "স্ট্যাক",
      title: "নেক্সট.জেএস ১৫ + পোস্টগ্রেস ১৬ ফোর্স-আরএলএস, ডকারে প্রস্তুত।",
      subtitle:
        "দ্বিভাষিক স্টোরফ্রন্টের গতি ও টেন্যান্ট বিচ্ছিন্নতার জন্য প্রতিটি স্তর বাছাই; ফ্রি-টিয়ার ক্লাউড পথ লোকাল ডকারের সমান।",
    },
    stack: {
      next: {
        tag: "ফ্রন্টএন্ড",
        title: "নেক্সট.জেএস ১৫ অ্যাপ রাউটার",
        body: "রিঅ্যাক্ট ১৯ সার্ভার কম্পোনেন্ট, next-intl ইংরেজি/বাংলা রাউটিং, স্ব-হোস্টেড WOFF2 ফন্ট (Fraunces, Inter, Hind Siliguri, Noto Serif Bengali) আর র-হেক্সমুক্ত ডিজাইন টোকেন।",
      },
      postgres: {
        tag: "ডেটাবেস",
        title: "পোস্টগ্রেস ১৬ + ড্রিজল",
        body: "২১টি পাবলিক টেবিলে ENABLE + FORCE ROW LEVEL SECURITY, কলাম গার্ড, security_invoker ভিউ, ট্রানজ্যাকশন-স্কোপড asUser() ও রিড-ওনলি haat_anon ক্যাটালগ পুল।",
      },
      identity: {
        tag: "পরিচয়",
        title: "Auth.js v5 + জড",
        body: "ছয় ভূমিকার আরবিএসি, সার্ভার-ওনলি মডিউল, কনস্ট্যান্ট-টাইম এপিআই কী হ্যাশিং, স্লাইডিং-উইন্ডো রেট লিমিট ও RFC 9457 ত্রুটি।",
      },
      docker: {
        tag: "রানটাইম",
        title: "১০০% ডকার ও ফ্রি-টিয়ার সমতা",
        body: "পুল-অ্যান্ড-রান ডকার ইমেজ, লোকাল পোস্টগ্রেস, আইসোলেটেড ডেমো মোড ও $0 ফ্রি-টিয়ার ক্লাউড পথ — পেইড মিটারিং বা ভেক্টর ডেটাবেস ছাড়াই।",
      },
    },
    scorecardSection: {
      eyebrow: "কোয়ালিটি স্কোরকার্ড",
      title: "প্রতিশ্রুতি নয়, মাপা ফল।",
      subtitle:
        "শিক্ষণ ডেমোতে দৃশ্যমান যাচাই খাতা: ইউনিট স্যুট, পিয়ার-টেন্যান্ট আরএলএস ম্যাট্রিক্স, ডিজাইন গার্ড ও বাগ গেট।",
    },
    scorecard: [
      {
        value: "251+",
        label: "ইউনিট টেস্ট",
        detail:
          "স্কিমা, সার্চ নরমালাইজেশন, ডেলিভারি কোট, দর-দাম, আরবিএসি, এপিআই কী হ্যাশিং ও ক্যাটালগ ডেটায় বিশুদ্ধ Vitest কভারেজ।",
      },
      {
        value: "8/8",
        label: "আরএলএস স্কোরকার্ড",
        detail:
          "লাইভ পিয়ার-টেন্যান্ট পরীক্ষা অ্যানন, ক্রেতা, বিক্রেতা, পেন্ডিং বিক্রেতা, অ্যাডমিন ও ম্যানেজার সীমানার লিক আটকায়।",
      },
      {
        value: "21/21",
        label: "টেবিলে ফোর্স-আরএলএস",
        detail:
          "প্রতিটি পাবলিক টেবিলে রো-লেভেল সিকিউরিটি চালু ও বাধ্যতামূলক, সঙ্গে security-definer ভূমিকা হেল্পার।",
      },
      {
        value: "0",
        label: "র-হেক্স রং",
        detail:
          "প্রতিটি কমিটে স্বয়ংক্রিয় গার্ড app/src জুড়ে ডিজাইন টোকেন প্রয়োগ নিশ্চিত করে।",
      },
    ],
    closing: {
      eyebrow: "পর্যালোচনার জন্য উন্মুক্ত",
      title: "প্রমাণও পণ্যের অংশ।",
      body: "প্রম্পট লগ, সেশন ট্রান্সক্রিপ্ট, স্থাপত্য সিদ্ধান্ত, বেঞ্চমার্ক রিপোর্ট ও ভুল থেকে শেখা নোট রিপোজিটরির ডকুমেন্টেশনে আছে, যাতে ফ্যাকাল্টি প্রতিটি ফিচারের নির্দেশনা, ডেলিগেশন, যাচাই ও মার্জ অনুসরণ করতে পারেন।",
      developers: "ডেভেলপার পোর্টাল খুলুন",
      shop: "স্টোরফ্রন্টে ঢুকুন",
      login: "লগইন",
      disclosure:
        "এই একাডেমিক প্রোটোটাইপের এডিটোরিয়াল ছবি এআই-নির্মিত।",
    },
  },
};

export default async function HowWeBuiltItPage({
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
      <SiteHeader locale={safeLocale} userRole={userRole} />

      <main className="pb-16">
        <section className="border-b border-border bg-surface-warm">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-4xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {t.hero.eyebrow}
              </p>
              <h1 className="mt-3 font-display text-3xl font-medium leading-tight text-ink sm:text-5xl">
                {t.hero.title}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
                {t.hero.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/developers"
                  className="haat-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
                >
                  {t.hero.primaryCta}
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/shop"
                  className="haat-press inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
                >
                  {t.hero.secondaryCta}
                </Link>
                <Link
                  href="/login"
                  className="haat-press inline-flex min-h-[44px] items-center justify-center rounded-md px-3 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t.hero.loginCta}
                </Link>
              </div>
            </div>

            <div className="mt-9 flex flex-wrap gap-2">
              {t.hero.pills.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted"
                >
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-success"
                    aria-hidden="true"
                  />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {t.swarmSection.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {t.swarmSection.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {t.swarmSection.subtitle}
            </p>
          </div>

          <div className="haat-stagger mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SWARM_CARD_IDS.map((id) => {
              const card = t.swarm[id];
              const Icon = SWARM_ICONS[id];
              return (
                <article
                  key={id}
                  className="haat-card-shadow flex flex-col rounded-2xl border border-border bg-surface p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-warm text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="rounded-full border border-border bg-bg px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                      {card.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-xl font-medium leading-snug text-ink">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {card.body}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="border-y border-border bg-surface-warm">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                {t.stackSection.eyebrow}
              </p>
              <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
                {t.stackSection.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {t.stackSection.subtitle}
              </p>
            </div>

            <div className="haat-stagger mt-8 grid gap-5 md:grid-cols-2">
              {STACK_CARD_IDS.map((id) => {
                const card = t.stack[id];
                const Icon = STACK_ICONS[id];
                return (
                  <article
                    key={id}
                    className="haat-card-shadow flex gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6"
                  >
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-warm text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                        {card.tag}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-medium leading-snug text-ink">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {card.body}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {t.scorecardSection.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">
              {t.scorecardSection.title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              {t.scorecardSection.subtitle}
            </p>
          </div>

          <div className="haat-stagger mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.scorecard.map((item) => (
              <article
                key={item.label}
                className="haat-card-shadow flex flex-col rounded-2xl border border-border bg-surface p-5"
              >
                <p className="tabular-price font-display text-4xl font-semibold leading-none text-primary">
                  {item.value}
                </p>
                <p className="mt-2 text-sm font-semibold text-ink">
                  {item.label}
                </p>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-ink-muted">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <Layers className="h-4 w-4" aria-hidden="true" />
              {t.closing.eyebrow}
            </p>
            <h2 className="mt-2 max-w-2xl font-display text-2xl font-medium leading-snug text-ink sm:text-3xl">
              {t.closing.title}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
              {t.closing.body}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/developers"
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

            <p className="mt-6 text-xs leading-relaxed text-ink-muted">
              {t.closing.disclosure}
            </p>
          </div>
        </section>
      </main>

      <Footer locale={safeLocale} />
    </>
  );
}
