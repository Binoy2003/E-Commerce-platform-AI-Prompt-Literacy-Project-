import Image from "next/image";
import { Link } from "@/i18n/routing";

export function BrandWordmark({ locale }: { locale: "en" | "bn" }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 focus-visible:outline-primary"
      aria-label="Haat Home"
    >
      <Image
        src="/assets/brand/logo-ai.webp"
        alt=""
        width={40}
        height={40}
        priority
        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-border/70 transition-transform duration-200 group-hover:scale-[1.03]"
      />
      <span className="inline-flex flex-col items-start">
        <span className="font-display text-2xl font-semibold leading-none tracking-tight text-ink">
          {locale === "bn" ? "হাট" : "haat"}
        </span>
        <svg
          width="44"
          height="5"
          viewBox="0 0 44 5"
          fill="none"
          aria-hidden="true"
          className="mt-1 text-accent transition-opacity group-hover:opacity-100 opacity-80"
        >
          <path
            d="M1 2.5h7M12 2.5h7M23 2.5h7M34 2.5h9"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </Link>
  );
}
