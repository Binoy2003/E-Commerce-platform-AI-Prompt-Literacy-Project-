import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import {
  Fraunces,
  Inter,
  Noto_Serif_Bengali,
  Hind_Siliguri,
} from "next/font/google";
import { routing, type AppLocale } from "@/i18n/routing";
import "../globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali"],
  weight: ["500", "600"],
  variable: "--font-noto-serif-bn",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "500", "600"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Haat (হাট) — Handpicked from Bangladesh's finest makers",
    template: "%s · Haat (হাট)",
  },
  description:
    "Bangladesh multi-vendor marketplace connecting Dhaka & nationwide buyers directly with Tangail weavers, Jessore kantha artisans, Dhamrai brasswork, and Sylhet tea makers.",
  openGraph: {
    title: "Haat (হাট) — Handpicked from Bangladesh's finest makers",
    description:
      "Direct from Tangail handlooms, Jessore kantha guilds, Dhamrai brass workshops, and Sylhet tea gardens.",
    images: [
      {
        url: "/assets/brand/og-image.webp",
        width: 1200,
        height: 630,
        alt: "Haat Bangladesh artisan marketplace editorial hero",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/assets/brand/og-image.webp"],
  },
  icons: {
    icon: "/assets/brand/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('haat-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as AppLocale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  // Locale-conditional Bengali font class per docs/plan/26 (saves ~85 KB on English routes)
  const fontClasses =
    locale === "bn"
      ? `${fraunces.variable} ${inter.variable} ${notoSerifBengali.variable} ${hindSiliguri.variable}`
      : `${fraunces.variable} ${inter.variable}`;

  return (
    <html lang={locale} suppressHydrationWarning className={fontClasses}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-bg text-ink antialiased selection:bg-primary selection:text-primary-fg">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
