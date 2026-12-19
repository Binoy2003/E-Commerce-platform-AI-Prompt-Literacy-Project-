"use client";

import { useEffect, useId, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HandCoins,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { formatPaisaToBdt, toBengaliDigits } from "@/lib/format";

interface BargainResponse {
  status: "accepted" | "counter" | "declined";
  counterOfferPaisa: number | null;
  discountPaisa: number;
  message: string;
  finalRound: boolean;
}

interface TranscriptTurn {
  role: "buyer" | "maker";
  text: string;
}

const COPY = {
  en: {
    badge: "AI Dor-Dam",
    title: "Bargain like a Haat regular",
    subtitle: "Three rounds. Fair offers only — the maker's floor stays secret.",
    close: "Close Dor-Dam modal",
    askingPrice: "Asking price",
    yourOffer: "Your offer (৳)",
    offerPlaceholder: "e.g. 1800",
    offerHint: "Enter a whole Taka amount. Offers below ৳1 are not allowed.",
    round: "Round {round} of 3",
    quickOffers: "Quick offers",
    send: "Send offer",
    sending: "Negotiating…",
    matchCounter: "Accept counter at {price}",
    accepted: "Deal agreed at {price}",
    discount: "You saved {amount}",
    finalDeclined: "No deal this time",
    finalDeclinedBody:
      "You have used all 3 rounds. Raise your offer later and try again.",
    counterLabel: "Maker's counter",
    invalidOffer:
      "Enter a valid Taka offer of at least ৳1 and at most ৳50,00,000.",
    rateLimit: "Too many bargain attempts. Wait a minute and try again.",
    notFound: "This piece is no longer available for bargaining.",
    error: "Dor-Dam could not respond right now. Please try again.",
    network: "Network error while bargaining. Check your connection.",
    youOffered: "You offered {price}",
    roundClosed: "Bargaining closed",
    startOver: "Try again",
  },
  bn: {
    badge: "এআই দরদাম",
    title: "হাটের মতো দরদাম করুন",
    subtitle: "মাত্র তিন রাউন্ড। ন্যায্য দাম দিন — কারিগরের সর্বনিম্ন দাম গোপন থাকে।",
    close: "দরদাম উইন্ডো বন্ধ করুন",
    askingPrice: "চাওয়া দাম",
    yourOffer: "আপনার প্রস্তাব (৳)",
    offerPlaceholder: "যেমন: ১৮০০",
    offerHint: "পূর্ণ টাকায় দাম দিন। ৳১ এর কম প্রস্তাব নেওয়া হয় না।",
    round: "রাউন্ড {round}/৩",
    quickOffers: "দ্রুত প্রস্তাব",
    send: "প্রস্তাব পাঠান",
    sending: "দরদাম চলছে…",
    matchCounter: "{price}-এ রাজি হোন",
    accepted: "{price}-এ চুক্তি হলো",
    discount: "আপনি সাশ্রয় করেছেন {amount}",
    finalDeclined: "এবার দর হলো না",
    finalDeclinedBody:
      "তিন রাউন্ড শেষ হয়ে গেছে। পরে একটু বেশি দাম দিয়ে আবার চেষ্টা করুন।",
    counterLabel: "কারিগরের পাল্টা দাম",
    invalidOffer:
      "৳১ থেকে ৳৫০,০০,০০০ এর মধ্যে সঠিক টাকার অঙ্ক দিন।",
    rateLimit: "অনেকবার দরদামের চেষ্টা হয়েছে। এক মিনিট পর আবার চেষ্টা করুন।",
    notFound: "এই পণ্যটি এখন দরদামের জন্য পাওয়া যাচ্ছে না।",
    error: "এখন দরদামের উত্তর দেওয়া যাচ্ছে না। আবার চেষ্টা করুন।",
    network: "নেটওয়ার্ক সমস্যা। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
    youOffered: "আপনি প্রস্তাব দিলেন {price}",
    roundClosed: "দরদাম শেষ",
    startOver: "আবার চেষ্টা করুন",
  },
} as const;

function formatRound(
  template: string,
  round: number,
  locale: "en" | "bn"
): string {
  return template.replace(
    "{round}",
    locale === "bn" ? toBengaliDigits(String(round)) : String(round)
  );
}

export function DorDamModal({
  open,
  onClose,
  locale,
  productId,
  productName,
  askingPricePaisa,
}: {
  open: boolean;
  onClose: () => void;
  locale: "en" | "bn";
  productId: string;
  productName: string;
  askingPricePaisa: number;
}) {
  const c = COPY[locale];
  const titleId = `dor-dam-title-${useId()}`;
  const inputId = `dor-dam-offer-${useId()}`;

  const [round, setRound] = useState(1);
  const [offerBdt, setOfferBdt] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BargainResponse | null>(null);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [error, setError] = useState<string | null>(null);

  function resetState() {
    setRound(1);
    setResult(null);
    setTurns([]);
    setError(null);
    setBusy(false);
    const suggestedTaka = Math.max(
      1,
      Math.floor((askingPricePaisa * 0.9) / 100)
    );
    setOfferBdt(String(suggestedTaka));
  }

  useEffect(() => {
    if (!open) return;
    resetState();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the modal opens or product changes
  }, [open, productId, askingPricePaisa]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const isClosed = result?.status === "accepted" || Boolean(result?.finalRound);
  const acceptedPricePaisa =
    result?.status === "accepted"
      ? Math.max(0, askingPricePaisa - result.discountPaisa)
      : null;

  async function submitOffer(overridePaisa?: number) {
    if (busy || isClosed) return;

    const cleaned = offerBdt.replace(/[,\s৳]/g, "").replace(/[০-৯]/g, (d) => {
      const bengali = "০১২৩৪৫৬৭৮৯";
      return String(bengali.indexOf(d));
    });
    const parsedBdt = overridePaisa ? overridePaisa / 100 : Number(cleaned);
    const offerPaisa = Math.round(parsedBdt * 100);

    if (
      !Number.isFinite(offerPaisa) ||
      offerPaisa < 100 ||
      offerPaisa > 500_000_000
    ) {
      setError(c.invalidOffer);
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/bargain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          offerPaisa,
          round,
          locale,
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | BargainResponse
        | { error?: string }
        | null;

      if (res.status === 429) {
        setError(c.rateLimit);
        return;
      }
      if (res.status === 404) {
        setError(c.notFound);
        return;
      }
      if (
        !res.ok ||
        !data ||
        !("status" in data) ||
        (data.status !== "accepted" &&
          data.status !== "counter" &&
          data.status !== "declined")
      ) {
        setError(c.error);
        return;
      }

      setResult(data);
      setTurns((prev) => [
        ...prev,
        {
          role: "buyer",
          text: c.youOffered.replace(
            "{price}",
            formatPaisaToBdt(offerPaisa, locale)
          ),
        },
        { role: "maker", text: data.message },
      ]);

      if (data.status === "accepted" || data.finalRound) {
        return;
      }

      setRound((current) => Math.min(3, current + 1));
      if (data.status === "counter" && data.counterOfferPaisa) {
        setOfferBdt(String(Math.floor(data.counterOfferPaisa / 100)));
      }
    } catch {
      setError(c.network);
    } finally {
      setBusy(false);
    }
  }

  function handleStartOver() {
    resetState();
  }

  const quickOffers = [0.88, 0.92, 0.96].map((ratio) =>
    Math.max(1, Math.floor((askingPricePaisa * ratio) / 100))
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="haat-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "var(--overlay-scrim)" }}
      onClick={onClose}
    >
      <div
        className="haat-modal relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={c.close}
          className="haat-icon-btn absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-surface-warm"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="p-5 sm:p-6">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {c.badge}
          </p>
          <h2
            id={titleId}
            className="mt-1.5 pr-12 font-display text-2xl font-medium text-ink"
          >
            {c.title}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{c.subtitle}</p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-warm/70 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">
                {productName}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {c.askingPrice}:{" "}
                <span className="tabular-price font-medium text-ink">
                  {formatPaisaToBdt(askingPricePaisa, locale)}
                </span>
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatRound(c.round, round, locale)}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((step) => {
              const active = step <= round || result?.finalRound;
              return (
                <span
                  key={step}
                  className={`h-1.5 flex-1 rounded-full ${
                    active ? "bg-accent" : "bg-border"
                  }`}
                />
              );
            })}
          </div>

          {turns.length > 0 && (
            <div className="mt-4 max-h-56 space-y-2.5 overflow-y-auto rounded-xl border border-border bg-bg p-3">
              {turns.map((turn, index) => (
                <div
                  key={`${turn.role}-${index}`}
                  className={`flex ${turn.role === "buyer" ? "justify-end" : "justify-start"}`}
                >
                  <p
                    className={`max-w-[88%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      turn.role === "buyer"
                        ? "bg-primary text-primary-fg"
                        : "border border-border bg-surface text-ink"
                    }`}
                  >
                    {turn.text}
                  </p>
                </div>
              ))}
            </div>
          )}

          {result?.status === "accepted" && acceptedPricePaisa !== null && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-success/40 bg-success/10 p-4 text-success"
            >
              <p className="inline-flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {c.accepted.replace(
                  "{price}",
                  formatPaisaToBdt(acceptedPricePaisa, locale)
                )}
              </p>
              {result.discountPaisa > 0 && (
                <p className="mt-1 text-xs">
                  {c.discount.replace(
                    "{amount}",
                    formatPaisaToBdt(result.discountPaisa, locale)
                  )}
                </p>
              )}
            </div>
          )}

          {result?.status === "declined" && result.finalRound && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-4 text-danger"
            >
              <p className="inline-flex items-center gap-2 text-sm font-semibold">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                {c.finalDeclined}
              </p>
              <p className="mt-1 text-xs">{c.finalDeclinedBody}</p>
            </div>
          )}

          {result?.status === "counter" && result.counterOfferPaisa && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/5 p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {c.counterLabel}
                </p>
                <p className="tabular-price mt-0.5 font-display text-2xl font-medium text-ink">
                  {formatPaisaToBdt(result.counterOfferPaisa, locale)}
                </p>
              </div>
              {!busy && (
                <button
                  type="button"
                  onClick={() => void submitOffer(result.counterOfferPaisa ?? undefined)}
                  className="haat-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-accent/40 bg-surface px-4 text-xs font-medium text-accent hover:bg-surface-warm"
                >
                  <HandCoins className="h-4 w-4" aria-hidden="true" />
                  {c.matchCounter.replace(
                    "{price}",
                    formatPaisaToBdt(result.counterOfferPaisa, locale)
                  )}
                </button>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="haat-toast mt-4 flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          {!isClosed ? (
            <form
              className="mt-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submitOffer();
              }}
            >
              <label
                htmlFor={inputId}
                className="block text-xs font-medium text-ink"
              >
                {c.yourOffer}
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id={inputId}
                  type="text"
                  inputMode="decimal"
                  value={offerBdt}
                  onChange={(event) => setOfferBdt(event.target.value)}
                  placeholder={c.offerPlaceholder}
                  className="haat-field min-h-[44px] min-w-0 flex-1 rounded-md border border-border bg-bg px-3 text-sm text-ink"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="haat-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {busy ? c.sending : c.send}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">{c.offerHint}</p>

              <div className="mt-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  {c.quickOffers}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {quickOffers.map((taka) => (
                    <button
                      key={taka}
                      type="button"
                      disabled={busy}
                      onClick={() => setOfferBdt(String(taka))}
                      className="haat-press inline-flex min-h-[40px] items-center rounded-full border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm disabled:opacity-50"
                    >
                      {formatPaisaToBdt(taka * 100, locale)}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={handleStartOver}
              className="haat-press mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink hover:border-primary hover:bg-surface-warm"
            >
              <HandCoins className="h-4 w-4 text-primary" aria-hidden="true" />
              {c.startOver}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
