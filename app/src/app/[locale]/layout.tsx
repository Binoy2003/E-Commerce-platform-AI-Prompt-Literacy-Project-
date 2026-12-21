import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import dynamic from "next/dynamic";
import localFont from "next/font/local";
import { routing, type AppLocale } from "@/i18n/routing";
import { BagProvider } from "@/components/BagContext";
import { SmoothScroll } from "@/components/SmoothScroll";
import "../globals.css";

const BagDrawer = dynamic(() =>
  import("@/components/BagDrawer").then((m) => m.BagDrawer)
);
const FloatingConcierge = dynamic(() =>
  import("@/components/FloatingConcierge").then((m) => m.FloatingConcierge)
);

// Self-hosted OFL Google Fonts (zero build/runtime dependency on fonts.googleapis.com; L-014)
const fraunces = localFont({
  src: "../fonts/fraunces-latin.woff2",
  weight: "500 600",
  style: "normal",
  variable: "--font-fraunces",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const inter = localFont({
  src: "../fonts/inter-latin.woff2",
  weight: "400 600",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const notoSerifBengali = localFont({
  src: "../fonts/noto-serif-bengali.woff2",
  weight: "500 600",
  style: "normal",
  variable: "--font-noto-serif-bn",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "serif"],
});

const hindSiliguri = localFont({
  src: [
    { path: "../fonts/hind-siliguri-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/hind-siliguri-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/hind-siliguri-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-hind-siliguri",
  display: "swap",
  preload: false,
  fallback: ["system-ui", "sans-serif"],
});

function resolveMetadataBase(): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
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

  const safeLocale = locale === "bn" ? "bn" : "en";

  return (
    <html lang={locale} suppressHydrationWarning className={fontClasses}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-bg text-ink antialiased selection:bg-primary selection:text-primary-fg">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <BagProvider>
            <SmoothScroll />
            {children}
            <BagDrawer locale={safeLocale} />
            <FloatingConcierge locale={safeLocale} />
          </BagProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
