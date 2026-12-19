import { setRequestLocale } from "next-intl/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { asUser } from "@/db";
import { sellers } from "@/db/schema";
import { isHaatRole } from "@/lib/rbac";
import { SiteHeader } from "@/components/SiteHeader";
import { SellOnboardingForm } from "@/components/SellOnboardingForm";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

const COPY = {
  en: {
    eyebrow: "Become a BD Maker / Seller",
    title: "Sell your handcrafted pieces to buyers across Bangladesh",
    subtitle:
      "Join verified Tangail weavers, Jessore kantha guilds, Dhamrai brass workshops and Sylhet tea makers on Haat. Apply once, get approved by our Dhaka team, then publish in English and Bangla with COD and MFS payouts.",
    trustCod: "Open-box COD nationwide",
    trustPayout: "bKash, Nagad, Rocket or bank payouts",
    trustBilingual: "English + বাংলা catalog",
  },
  bn: {
    eyebrow: "বাংলাদেশি কারিগর / বিক্রেতা হোন",
    title: "আপনার হাতে তৈরি পণ্য সারা দেশের ক্রেতাদের কাছে পৌঁছান",
    subtitle:
      "টাঙ্গাইলের তাঁতী, যশোরের কাঁথা গিল্ড, ধামরাইয়ের কাঁসা কর্মশালা ও সিলেটের চা উৎপাদকদের সঙ্গে হাটে যোগ দিন। একবার আবেদন করুন, ঢাকা দলের অনুমোদনের পর দুই ভাষায় পণ্য প্রকাশ করুন এবং ক্যাশ অন ডেলিভারি বা মোবাইল ব্যাংকিংয়ে পেমেন্ট নিন।",
    trustCod: "সারা দেশে ওপেন-বক্স ক্যাশ অন ডেলিভারি",
    trustPayout: "বিকাশ, নগদ, রকেট বা ব্যাংক পেমেন্ট",
    trustBilingual: "ইংরেজি + বাংলা ক্যাটালগ",
  },
} as const;

interface ExistingApplication {
  name: string;
  nameBn: string;
  slug: string;
  status: string;
}

export default async function SellPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const safeLocale = locale === "bn" ? "bn" : "en";
  const c = COPY[safeLocale];

  const session = await auth();
  const role = isHaatRole(session?.user?.role) ? session.user.role : null;
  const userId = session?.user?.id ?? null;

  let existingApplication: ExistingApplication | null = null;
  if (userId && role) {
    existingApplication = await asUser(
      { userId, role },
      async (tx): Promise<ExistingApplication | null> => {
        const [seller] = await tx
          .select({
            name: sellers.name,
            nameBn: sellers.nameBn,
            slug: sellers.slug,
            status: sellers.status,
          })
          .from(sellers)
          .where(eq(sellers.ownerId, userId))
          .limit(1);
        return seller ?? null;
      }
    );
  }

  return (
    <>
      <SiteHeader locale={safeLocale} userRole={role} active="none" />
      <main className="pb-16">
        <section className="border-b border-border bg-surface-warm">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rounded-full bg-accent"
              />
              {c.eyebrow}
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-3xl font-medium leading-tight text-ink sm:text-5xl">
              {c.title}
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
              {c.subtitle}
            </p>
            <ul className="mt-6 flex flex-wrap gap-2.5 text-xs text-ink-muted">
              {[c.trustCod, c.trustPayout, c.trustBilingual].map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <SellOnboardingForm
            locale={safeLocale}
            signedIn={Boolean(userId)}
            existingApplication={existingApplication}
          />
        </section>
      </main>
      <Footer locale={safeLocale} />
    </>
  );
}
