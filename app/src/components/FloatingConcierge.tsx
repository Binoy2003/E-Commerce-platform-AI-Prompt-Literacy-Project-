"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Send, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import type { ConciergeMatch } from "@/lib/concierge-engine";
import { formatPaisaToBdt } from "@/lib/format";

interface ConciergeMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  matches?: ConciergeMatch[];
}

interface ConciergeApiResponse {
  reply: string;
  matches: ConciergeMatch[];
}

const HIDDEN_PATH_PREFIXES = [
  "/admin",
  "/manager",
  "/support",
  "/seller",
  "/vendor-staff",
  "/ads",
  "/login",
  "/portals",
] as const;

function isConciergeMatch(value: unknown): value is ConciergeMatch {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.slug === "string" &&
    typeof r.titleEn === "string" &&
    typeof r.titleBn === "string" &&
    typeof r.pricePaisa === "number"
  );
}

function parseConciergeResponse(data: unknown): ConciergeApiResponse | null {
  if (typeof data !== "object" || data === null) return null;
  const r = data as Record<string, unknown>;
  if (typeof r.reply !== "string" || !Array.isArray(r.matches)) return null;
  return { reply: r.reply, matches: r.matches.filter(isConciergeMatch) };
}

const QUICK_PROMPTS_EN = [
  "Jamdani saree gift",
  "Sylhet tea set",
  "Delivery to Chattogram",
  "Brass home decor",
] as const;

const QUICK_PROMPTS_BN = [
  "জামদানি শাড়ি গিফট",
  "নকশী কাঁথা",
  "সিলেট চা",
  "চট্টগ্রাম ডেলিভারি",
] as const;

export function FloatingConcierge({ locale }: { locale: "en" | "bn" }) {
  const pathname = usePathname();
  const tNav = useTranslations("nav");
  const tCon = useTranslations("concierge");

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ConciergeMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text:
        locale === "bn"
          ? "আসসালামু আলাইকুম! আমি হাট কনসিয়ার্জ। বাংলা, ইংরেজি বা Banglish-এ আপনার পছন্দের পণ্য, গিফট বা ডেলিভারি সময় জানতে চান।"
          : "Assalamu Alaikum! I am Haat Store Concierge. Ask me in English, বাংলা, or Banglish for Eid gifts, Tangail weaves, or district delivery times.",
    },
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const hidden = HIDDEN_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (hidden) return null;

  async function handleAsk(rawQuery: string) {
    const query = rawQuery.trim();
    if (!query || inFlightRef.current) return;

    inFlightRef.current = true;
    setLoading(true);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: query },
    ]);
    setInput("");

    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, locale }),
      });
      if (!response.ok) throw new Error("Concierge unavailable");
      const parsed = parseConciergeResponse(await response.json());
      if (!parsed) throw new Error("Invalid Concierge response");

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: parsed.reply,
          matches: parsed.matches,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text:
            locale === "bn"
              ? "এই মুহূর্তে কনসিয়ার্জ সেবায় সংযোগ করা যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন।"
              : "I couldn't reach the Concierge service just now. Please try again in a moment.",
        },
      ]);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={tNav("openConcierge")}
        className="haat-press fixed right-4 bottom-24 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-primary/30 bg-primary px-4 text-xs font-semibold text-primary-fg shadow-lg hover:bg-primary-hover md:right-6 md:bottom-6"
      >
        <span className="h-2 w-2 rounded-full bg-marigold haat-badge-float" />
        <span>{tNav("openConcierge")}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={tNav("openConcierge")}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-marigold" />
                <div>
                  <h2 className="font-display text-base font-medium text-ink">
                    {tNav("openConcierge")}
                  </h2>
                  <p className="text-[11px] text-ink-muted">
                    {locale === "bn"
                      ? "লাইভ বাংলা ও ইংরেজি সহায়ক"
                      : "Live EN / বাংলা / Banglish assistant"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={locale === "bn" ? "বন্ধ করুন" : "Close"}
                className="haat-press inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-bg text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "ml-8 bg-primary text-primary-fg"
                      : "mr-4 border border-border bg-surface-warm text-ink"
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.matches && msg.matches.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-border pt-2.5">
                      {msg.matches.slice(0, 3).map((match) => (
                        <Link
                          key={match.id}
                          href={`/products/${match.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-surface p-2 text-xs hover:border-primary/40"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {typeof match.imageUrl === "string" &&
                              match.imageUrl.length > 0 && (
                                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-surface-warm">
                                  <Image
                                    src={match.imageUrl}
                                    alt={
                                      locale === "bn"
                                        ? match.titleBn
                                        : match.titleEn
                                    }
                                    fill
                                    sizes="40px"
                                    className="object-cover"
                                  />
                                </div>
                              )}
                            <span className="truncate font-medium text-ink">
                              {locale === "bn" ? match.titleBn : match.titleEn}
                            </span>
                          </div>
                          <span className="tabular-price shrink-0 font-semibold text-primary">
                            {formatPaisaToBdt(match.pricePaisa, locale)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {messages.length === 1 && !loading && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(locale === "bn" ? QUICK_PROMPTS_BN : QUICK_PROMPTS_EN).map(
                    (prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void handleAsk(prompt)}
                        className="haat-press rounded-full border border-border bg-bg px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-primary/40 hover:bg-surface-warm hover:text-ink"
                      >
                        {prompt}
                      </button>
                    )
                  )}
                </div>
              )}
              {loading && (
                <p className="text-xs text-ink-muted">
                  {locale === "bn" ? "খুঁজছি…" : "Thinking…"}
                </p>
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAsk(input);
              }}
              className="flex items-center gap-2 border-t border-border p-4"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={tCon("placeholder")}
                aria-label={tCon("placeholder")}
                className="haat-field min-h-[44px] flex-1 rounded-md border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-ink-muted"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label={locale === "bn" ? "পাঠান" : "Send"}
                className="haat-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary text-primary-fg hover:bg-primary-hover disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
