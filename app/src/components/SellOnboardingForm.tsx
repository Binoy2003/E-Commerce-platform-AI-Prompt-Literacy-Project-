"use client";

import { useMemo, useState } from "react";
import { Link } from "@/i18n/routing";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
} from "lucide-react";
import {
  SELLER_PAYOUT_METHODS,
  sellApplySchema,
  slugifyStoreName,
  type SellerPayoutMethod,
} from "@/lib/sell-apply-schema";

interface ExistingApplication {
  name: string;
  nameBn: string;
  slug: string;
  status: string;
}

const FIELD_CLASS =
  "haat-field mt-1 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink";

const COPY = {
  en: {
    badge: "Maker Onboarding",
    stepsTitle: "How becoming a Haat maker works",
    step1Title: "Share your craft story",
    step1Body:
      "Tell buyers your workshop name, district and the hands behind your pieces in both English and Bangla.",
    step2Title: "Dhaka team reviews",
    step2Body:
      "Our operations team verifies every workshop before it goes live, usually within one working day.",
    step3Title: "Open your Seller Studio",
    step3Body:
      "Once approved, publish bilingual pieces, manage stock and receive COD or MFS settlements.",
    formTitle: "Apply to sell on Haat",
    formSubtitle:
      "Your application is saved as pending. Pending workshops cannot publish products until an admin approves them.",
    identityTitle: "Workshop identity",
    identityHint: "Store name, public slug and home district.",
    storeNameEn: "Store name (English)",
    storeNameEnPlaceholder: "e.g. Tangail Loom House",
    storeNameBn: "Store name (Bangla)",
    storeNameBnPlaceholder: "যেমন: টাঙ্গাইল তাঁতঘর",
    slug: "Store slug",
    slugHint: "Lowercase letters, numbers and hyphens. Must be unique on Haat.",
    regionEn: "District / craft region (English)",
    regionEnPlaceholder: "e.g. Delduar, Tangail",
    regionBn: "District / craft region (Bangla)",
    regionBnPlaceholder: "যেমন: দেলদুয়ার, টাঙ্গাইল",
    logoUrl: "Logo URL (optional)",
    logoUrlPlaceholder: "https://… or /assets/brand/logo-en.svg",
    logoHint: "Use a credential-free HTTPS image URL or a verified /assets/ path.",
    storyTitle: "Your workshop story",
    storyHint: "Buyers read this on your public maker profile and product pages.",
    bioEn: "Workshop story (English)",
    bioEnPlaceholder:
      "Share your craft tradition, materials, techniques and family or guild history.",
    bioBn: "Workshop story (Bangla)",
    bioBnPlaceholder: "আপনার কারুকাজের ঐতিহ্য, উপকরণ ও কর্মশালার গল্প লিখুন।",
    payoutTitle: "Payout details",
    payoutHint:
      "Private settlement coordinates for COD and online order payouts. Never shown publicly.",
    payoutMethod: "Payout method",
    payoutAccountName: "Account holder name",
    payoutAccountNamePlaceholder: "e.g. Karim Mia",
    payoutAccountNumber: "Mobile or bank account number",
    payoutAccountNumberPlaceholder: "01XXXXXXXXX or bank account number",
    payoutPrivate: "Stored privately and visible only to you and Haat admin.",
    submit: "Submit maker application",
    submitting: "Submitting application…",
    requiredNote:
      "All fields except the logo are required. Your seller account stays pending until approval.",
    signInTitle: "Sign in to apply as a maker",
    signInBody:
      "Use your Haat buyer account to submit a workshop application. It takes about two minutes.",
    signInCta: "Sign in or create an account",
    pendingTitle: "Your application is in review",
    pendingBody:
      "The Dhaka team will review your workshop details. Once approved, an admin promotes your account to Seller and your workshop goes live.",
    pendingBadge: "Pending review",
    approvedTitle: "Your workshop is approved",
    approvedBody:
      "Welcome to Haat. Open your Seller Studio to publish pieces and manage inventory.",
    approvedBadge: "Approved seller",
    approvedCta: "Open Seller Studio",
    approvedNewProduct: "Add your first product",
    suspendedTitle: "Your workshop is currently suspended",
    suspendedBody:
      "Contact Haat support or the operations team to restore your workshop access.",
    suspendedBadge: "Suspended",
    statusSlugLabel: "Workshop slug",
    statusNameLabel: "Workshop",
    successTitle: "Application received!",
    successBody:
      "Your workshop has been created with pending status. You cannot publish products until an admin approves it.",
    errorValidation: "Please check the highlighted fields and try again.",
    errorUnauthorized: "Your session has expired. Please sign in again.",
    errorConflict:
      "That store slug is already taken. Pick a unique slug and resubmit.",
    errorAlreadyApplied: "You already have a workshop application on file.",
    errorRateLimit: "Too many attempts. Please wait a while and try again.",
    errorNetwork: "Network error. Check your connection and try again.",
    errorGeneric: "Could not submit your application. Please try again.",
  },
  bn: {
    badge: "কারিগর নিবন্ধন",
    stepsTitle: "হাটে বিক্রেতা হওয়ার ধাপগুলো",
    step1Title: "আপনার কারুকথা জানান",
    step1Body:
      "ইংরেজি ও বাংলা দুই ভাষায় কর্মশালার নাম, জেলা এবং আপনার কারুকাজের গল্প জানান ক্রেতাদের।",
    step2Title: "ঢাকা দলের যাচাই",
    step2Body:
      "প্রকাশের আগে অপারেশনস দল প্রতিটি কর্মশালা যাচাই করে—সাধারণত এক কর্মদিবসের মধ্যেই।",
    step3Title: "সেলার স্টুডিও চালু করুন",
    step3Body:
      "অনুমোদনের পর দুই ভাষায় পণ্য প্রকাশ করুন, স্টক দেখুন এবং ক্যাশ অন ডেলিভারি বা মোবাইল ব্যাংকিংয়ে পেমেন্ট নিন।",
    formTitle: "হাটে বিক্রির আবেদন করুন",
    formSubtitle:
      "আপনার আবেদন অপেক্ষমাণ অবস্থায় সংরক্ষিত হবে। অ্যাডমিন অনুমোদন না দেওয়া পর্যন্ত পণ্য প্রকাশ করা যাবে না।",
    identityTitle: "কর্মশালার পরিচয়",
    identityHint: "দোকানের নাম, প্রকাশ্য স্লাগ ও নিজ জেলা।",
    storeNameEn: "দোকানের নাম (ইংরেজি)",
    storeNameEnPlaceholder: "যেমন: Tangail Loom House",
    storeNameBn: "দোকানের নাম (বাংলা)",
    storeNameBnPlaceholder: "যেমন: টাঙ্গাইল তাঁতঘর",
    slug: "দোকানের স্লাগ",
    slugHint: "ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও হাইফেন। হাটে অনন্য হতে হবে।",
    regionEn: "জেলা / কারু অঞ্চল (ইংরেজি)",
    regionEnPlaceholder: "যেমন: Delduar, Tangail",
    regionBn: "জেলা / কারু অঞ্চল (বাংলা)",
    regionBnPlaceholder: "যেমন: দেলদুয়ার, টাঙ্গাইল",
    logoUrl: "লোগো URL (ঐচ্ছিক)",
    logoUrlPlaceholder: "https://… অথবা /assets/brand/logo-en.svg",
    logoHint: "নিরাপদ HTTPS ছবির লিংক অথবা যাচাইকৃত /assets/ পথ দিন।",
    storyTitle: "আপনার কর্মশালার গল্প",
    storyHint: "ক্রেতারা আপনার প্রকাশ্য কারিগর প্রোফাইল ও পণ্যের পাতায় এটি পড়বেন।",
    bioEn: "কর্মশালার গল্প (ইংরেজি)",
    bioEnPlaceholder:
      "আপনার কারু ঐতিহ্য, উপকরণ, কৌশল এবং পারিবারিক বা গিল্ডের ইতিহাস লিখুন।",
    bioBn: "কর্মশালার গল্প (বাংলা)",
    bioBnPlaceholder: "আপনার কারুকাজের ঐতিহ্য, উপকরণ ও কর্মশালার গল্প লিখুন।",
    payoutTitle: "পেমেন্টের তথ্য",
    payoutHint:
      "ক্যাশ অন ডেলিভারি ও অনলাইন অর্ডারের পেমেন্ট নেওয়ার ব্যক্তিগত তথ্য। কখনো প্রকাশ্যে দেখানো হয় না।",
    payoutMethod: "পেমেন্টের মাধ্যম",
    payoutAccountName: "অ্যাকাউন্টের নাম",
    payoutAccountNamePlaceholder: "যেমন: করিম মিয়া",
    payoutAccountNumber: "মোবাইল বা ব্যাংক অ্যাকাউন্ট নম্বর",
    payoutAccountNumberPlaceholder: "01XXXXXXXXX অথবা ব্যাংক অ্যাকাউন্ট নম্বর",
    payoutPrivate: "ব্যক্তিগতভাবে সংরক্ষিত; শুধু আপনি ও হাট অ্যাডমিন দেখতে পাবেন।",
    submit: "কারিগর আবেদন জমা দিন",
    submitting: "আবেদন জমা হচ্ছে…",
    requiredNote:
      "লোগো ছাড়া সব ঘর পূরণ করতে হবে। অনুমোদনের আগে আপনার সেলার অ্যাকাউন্ট অপেক্ষমাণ থাকবে।",
    signInTitle: "কারিগর হিসেবে আবেদন করতে সাইন ইন করুন",
    signInBody:
      "আপনার হাট ক্রেতা অ্যাকাউন্ট দিয়ে কর্মশালার আবেদন জমা দিন। প্রায় দুই মিনিট লাগবে।",
    signInCta: "সাইন ইন করুন বা অ্যাকাউন্ট খুলুন",
    pendingTitle: "আপনার আবেদন পর্যালোচনায় আছে",
    pendingBody:
      "ঢাকা দল আপনার কর্মশালার তথ্য যাচাই করবে। অনুমোদনের পর অ্যাডমিন আপনার অ্যাকাউন্টকে বিক্রেতে উন্নীত করবে এবং কর্মশালা প্রকাশ্যে আসবে।",
    pendingBadge: "পর্যালোচনায়",
    approvedTitle: "আপনার কর্মশালা অনুমোদিত",
    approvedBody:
      "হাটে স্বাগতম। পণ্য প্রকাশ ও স্টক ব্যবস্থাপনার জন্য আপনার সেলার স্টুডিও খুলুন।",
    approvedBadge: "অনুমোদিত বিক্রেতা",
    approvedCta: "সেলার স্টুডিও খুলুন",
    approvedNewProduct: "প্রথম পণ্য যোগ করুন",
    suspendedTitle: "আপনার কর্মশালা বর্তমানে স্থগিত",
    suspendedBody:
      "কর্মশালার প্রবেশাধিকার ফিরে পেতে হাট সহায়তা বা অপারেশনস দলের সঙ্গে যোগাযোগ করুন।",
    suspendedBadge: "স্থগিত",
    statusSlugLabel: "কর্মশালার স্লাগ",
    statusNameLabel: "কর্মশালা",
    successTitle: "আবেদন গৃহীত হয়েছে!",
    successBody:
      "আপনার কর্মশালা অপেক্ষমাণ অবস্থায় তৈরি হয়েছে। অ্যাডমিন অনুমোদন না দেওয়া পর্যন্ত পণ্য প্রকাশ করা যাবে না।",
    errorValidation: "চিহ্নিত ঘরগুলো ঠিক করে আবার চেষ্টা করুন।",
    errorUnauthorized: "আপনার সেশনের সময় শেষ হয়েছে। আবার সাইন ইন করুন।",
    errorConflict:
      "এই দোকানের স্লাগটি ইতিমধ্যে নেওয়া হয়েছে। অন্য স্লাগ দিয়ে আবার জমা দিন।",
    errorAlreadyApplied: "আপনার একটি কর্মশালার আবেদন ইতিমধ্যে জমা আছে।",
    errorRateLimit: "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    errorNetwork: "নেটওয়ার্ক সমস্যা। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
    errorGeneric: "আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।",
  },
} as const;

function fieldErrorClass(hasError: boolean): string {
  return hasError ? `${FIELD_CLASS} border-danger` : FIELD_CLASS;
}

export function SellOnboardingForm({
  locale,
  signedIn,
  existingApplication = null,
}: {
  locale: "en" | "bn";
  signedIn: boolean;
  existingApplication?: ExistingApplication | null;
}) {
  const c = COPY[locale];
  const [application, setApplication] = useState<ExistingApplication | null>(
    existingApplication
  );

  const [storeNameEn, setStoreNameEn] = useState("");
  const [storeNameBn, setStoreNameBn] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [regionEn, setRegionEn] = useState("");
  const [regionBn, setRegionBn] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [bioEn, setBioEn] = useState("");
  const [bioBn, setBioBn] = useState("");
  const [payoutMethod, setPayoutMethod] = useState<SellerPayoutMethod>("bkash");
  const [payoutAccountName, setPayoutAccountName] = useState("");
  const [payoutAccountNumber, setPayoutAccountNumber] = useState("");

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const steps = useMemo(
    () => [
      {
        title: c.step1Title,
        body: c.step1Body,
        icon: Store,
      },
      {
        title: c.step2Title,
        body: c.step2Body,
        icon: ShieldCheck,
      },
      {
        title: c.step3Title,
        body: c.step3Body,
        icon: BadgeCheck,
      },
    ],
    [c]
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setErrorMsg(null);
    setFieldErrors({});

    const parsed = sellApplySchema.safeParse({
      storeNameEn,
      storeNameBn,
      slug,
      regionEn,
      regionBn,
      logoUrl,
      bioEn,
      bioBn,
      payoutMethod,
      payoutAccountName,
      payoutAccountNumber,
    });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      const errors: Record<string, string[]> = {};
      for (const [field, messages] of Object.entries(flat)) {
        if (messages && messages.length > 0) errors[field] = messages;
      }
      setFieldErrors(errors);
      setErrorMsg(c.errorValidation);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/sell/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await res.json().catch(() => null)) as {
        error?: string;
        fields?: Record<string, string[]>;
        application?: ExistingApplication;
      } | null;

      if (!res.ok) {
        if (data?.fields) setFieldErrors(data.fields);
        if (res.status === 401) {
          setErrorMsg(c.errorUnauthorized);
        } else if (res.status === 409) {
          setErrorMsg(
            data?.error === "already_applied"
              ? c.errorAlreadyApplied
              : c.errorConflict
          );
        } else if (res.status === 429) {
          setErrorMsg(c.errorRateLimit);
        } else if (res.status === 400) {
          setErrorMsg(c.errorValidation);
        } else {
          setErrorMsg(c.errorGeneric);
        }
        return;
      }

      if (!data?.application) {
        setErrorMsg(c.errorGeneric);
        return;
      }

      setApplication(data.application);
    } catch {
      setErrorMsg(c.errorNetwork);
    } finally {
      setBusy(false);
    }
  }

  const statusCard = application ? (
    (() => {
      const isApproved = application.status === "approved";
      const isPending = application.status === "pending";
      const tone = isApproved
        ? "border-success/40 bg-success/10 text-success"
        : isPending
          ? "border-warning/40 bg-warning/10 text-warning"
          : "border-danger/40 bg-danger/10 text-danger";
      const Icon = isApproved ? CheckCircle2 : isPending ? Clock : AlertCircle;
      const title = isApproved
        ? c.approvedTitle
        : isPending
          ? c.pendingTitle
          : c.suspendedTitle;
      const body = isApproved
        ? c.approvedBody
        : isPending
          ? c.pendingBody
          : c.suspendedBody;
      const badge = isApproved
        ? c.approvedBadge
        : isPending
          ? c.pendingBadge
          : c.suspendedBadge;
      return (
        <article className="haat-card-shadow rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <span
                className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border ${tone}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-medium text-ink">
                  {title}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
                  {body}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${tone}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {badge}
            </span>
          </div>

          <dl className="mt-6 grid gap-4 rounded-xl border border-border bg-surface-warm/60 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {c.statusNameLabel}
              </dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                {locale === "bn" ? application.nameBn : application.name}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {c.statusSlugLabel}
              </dt>
              <dd className="mt-1 font-mono text-sm text-ink">
                /{application.slug}
              </dd>
            </div>
          </dl>

          {isApproved && (
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/seller"
                className="haat-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
              >
                {c.approvedCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/seller/products/new"
                className="haat-press inline-flex min-h-[44px] items-center justify-center rounded-md border border-border bg-surface px-5 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
              >
                {c.approvedNewProduct}
              </Link>
            </div>
          )}
        </article>
      );
    })()
  ) : null;

  return (
    <div className="space-y-8">
      <section aria-labelledby="sell-steps-heading">
        <h2
          id="sell-steps-heading"
          className="font-display text-2xl font-medium text-ink sm:text-3xl"
        >
          {c.stepsTitle}
        </h2>
        <ol className="haat-stagger mt-5 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="haat-card-shadow rounded-2xl border border-border bg-surface p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-2xl font-medium text-accent">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {step.body}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      {statusCard}

      {!application && !signedIn && (
        <section className="haat-glass rounded-2xl border p-6 sm:p-8">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-medium text-ink">
            {c.signInTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
            {c.signInBody}
          </p>
          <Link
            href="/account"
            className="haat-press mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover"
          >
            {c.signInCta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      )}

      {!application && signedIn && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="haat-card-shadow rounded-2xl border border-border bg-surface p-6 sm:p-8"
          noValidate
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {c.badge}
              </p>
              <h2 className="mt-2 font-display text-2xl font-medium text-ink sm:text-3xl">
                {c.formTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
                {c.formSubtitle}
              </p>
            </div>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="haat-toast mt-5 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {errorMsg}
            </p>
          )}

          <div className="mt-7 space-y-8">
            <section aria-labelledby="sell-identity-heading">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3
                  id="sell-identity-heading"
                  className="font-display text-lg font-medium text-ink"
                >
                  {c.identityTitle}
                </h3>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{c.identityHint}</p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sell-store-name-en"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.storeNameEn}
                  </label>
                  <input
                    id="sell-store-name-en"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={storeNameEn}
                    onChange={(e) => {
                      const value = e.target.value;
                      setStoreNameEn(value);
                      if (!slugTouched) setSlug(slugifyStoreName(value));
                    }}
                    placeholder={c.storeNameEnPlaceholder}
                    className={fieldErrorClass(Boolean(fieldErrors.storeNameEn))}
                  />
                  {fieldErrors.storeNameEn?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.storeNameEn[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-store-name-bn"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.storeNameBn}
                  </label>
                  <input
                    id="sell-store-name-bn"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={storeNameBn}
                    onChange={(e) => setStoreNameBn(e.target.value)}
                    placeholder={c.storeNameBnPlaceholder}
                    className={fieldErrorClass(Boolean(fieldErrors.storeNameBn))}
                  />
                  {fieldErrors.storeNameBn?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.storeNameBn[0]}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="sell-slug"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.slug}
                  </label>
                  <input
                    id="sell-slug"
                    type="text"
                    required
                    minLength={3}
                    maxLength={60}
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value.toLowerCase());
                    }}
                    placeholder="tangail-loom-house"
                    className={fieldErrorClass(Boolean(fieldErrors.slug))}
                  />
                  <p className="mt-1 text-xs text-ink-muted">{c.slugHint}</p>
                  {fieldErrors.slug?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.slug[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-region-en"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.regionEn}
                  </label>
                  <input
                    id="sell-region-en"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={regionEn}
                    onChange={(e) => setRegionEn(e.target.value)}
                    placeholder={c.regionEnPlaceholder}
                    className={fieldErrorClass(Boolean(fieldErrors.regionEn))}
                  />
                  {fieldErrors.regionEn?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.regionEn[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-region-bn"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.regionBn}
                  </label>
                  <input
                    id="sell-region-bn"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={regionBn}
                    onChange={(e) => setRegionBn(e.target.value)}
                    placeholder={c.regionBnPlaceholder}
                    className={fieldErrorClass(Boolean(fieldErrors.regionBn))}
                  />
                  {fieldErrors.regionBn?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.regionBn[0]}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="sell-logo-url"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.logoUrl}
                  </label>
                  <input
                    id="sell-logo-url"
                    type="text"
                    maxLength={500}
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder={c.logoUrlPlaceholder}
                    className={fieldErrorClass(Boolean(fieldErrors.logoUrl))}
                  />
                  <p className="mt-1 text-xs text-ink-muted">{c.logoHint}</p>
                  {fieldErrors.logoUrl?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.logoUrl[0]}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section
              aria-labelledby="sell-story-heading"
              className="border-t border-border pt-6"
            >
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                <h3
                  id="sell-story-heading"
                  className="font-display text-lg font-medium text-ink"
                >
                  {c.storyTitle}
                </h3>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{c.storyHint}</p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sell-bio-en"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.bioEn}
                  </label>
                  <textarea
                    id="sell-bio-en"
                    required
                    minLength={20}
                    maxLength={1200}
                    rows={4}
                    value={bioEn}
                    onChange={(e) => setBioEn(e.target.value)}
                    placeholder={c.bioEnPlaceholder}
                    className={`${fieldErrorClass(Boolean(fieldErrors.bioEn))} py-2`}
                  />
                  {fieldErrors.bioEn?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.bioEn[0]}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="sell-bio-bn"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.bioBn}
                  </label>
                  <textarea
                    id="sell-bio-bn"
                    required
                    minLength={20}
                    maxLength={1200}
                    rows={4}
                    value={bioBn}
                    onChange={(e) => setBioBn(e.target.value)}
                    placeholder={c.bioBnPlaceholder}
                    className={`${fieldErrorClass(Boolean(fieldErrors.bioBn))} py-2`}
                  />
                  {fieldErrors.bioBn?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.bioBn[0]}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section
              aria-labelledby="sell-payout-heading"
              className="border-t border-border pt-6"
            >
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-success" aria-hidden="true" />
                <h3
                  id="sell-payout-heading"
                  className="font-display text-lg font-medium text-ink"
                >
                  {c.payoutTitle}
                </h3>
              </div>
              <p className="mt-1 text-xs text-ink-muted">{c.payoutHint}</p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sell-payout-method"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.payoutMethod}
                  </label>
                  <select
                    id="sell-payout-method"
                    value={payoutMethod}
                    onChange={(e) =>
                      setPayoutMethod(e.target.value as SellerPayoutMethod)
                    }
                    className="haat-field mt-1 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink"
                  >
                    {SELLER_PAYOUT_METHODS.map((method) => (
                      <option key={method.value} value={method.value}>
                        {locale === "bn" ? method.nameBn : method.nameEn}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.payoutMethod?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.payoutMethod[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="sell-payout-name"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.payoutAccountName}
                  </label>
                  <input
                    id="sell-payout-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={payoutAccountName}
                    onChange={(e) => setPayoutAccountName(e.target.value)}
                    placeholder={c.payoutAccountNamePlaceholder}
                    className={fieldErrorClass(
                      Boolean(fieldErrors.payoutAccountName)
                    )}
                  />
                  {fieldErrors.payoutAccountName?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.payoutAccountName[0]}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="sell-payout-number"
                    className="block text-xs font-medium text-ink"
                  >
                    {c.payoutAccountNumber}
                  </label>
                  <input
                    id="sell-payout-number"
                    type="text"
                    inputMode="tel"
                    required
                    minLength={8}
                    maxLength={40}
                    value={payoutAccountNumber}
                    onChange={(e) => setPayoutAccountNumber(e.target.value)}
                    placeholder={c.payoutAccountNumberPlaceholder}
                    className={fieldErrorClass(
                      Boolean(fieldErrors.payoutAccountNumber)
                    )}
                  />
                  {fieldErrors.payoutAccountNumber?.[0] && (
                    <p className="mt-1 text-xs text-danger">
                      {fieldErrors.payoutAccountNumber[0]}
                    </p>
                  )}
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-success"
                      aria-hidden="true"
                    />
                    {c.payoutPrivate}
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div className="mt-7 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-xs text-ink-muted">{c.requiredNote}</p>
            <button
              type="submit"
              disabled={busy}
              className="haat-press inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? c.submitting : c.submit}
              {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
