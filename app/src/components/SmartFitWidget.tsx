"use client";

import { useId, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, Leaf, Ruler } from "lucide-react";
import {
  predictSmartFit,
  smartFitInputSchema,
  type SmartFitFabric,
  type SmartFitPreference,
  type SmartFitResult,
} from "@/lib/smart-fit";

const FIELD_CLASS =
  "haat-field mt-1 min-h-[44px] w-full rounded-md border border-border bg-bg px-3 text-sm text-ink";

const PREFERENCES: readonly {
  value: SmartFitPreference;
  en: string;
  bn: string;
}[] = [
  { value: "slim", en: "Slim", bn: "স্লিম" },
  { value: "regular", en: "Regular", bn: "রেগুলার" },
  { value: "relaxed", en: "Relaxed", bn: "রিল্যাক্সড" },
];

const FABRICS: readonly {
  value: SmartFitFabric;
  en: string;
  bn: string;
}[] = [
  { value: "cotton", en: "Cotton", bn: "কটন (তুলা)" },
  { value: "muslin", en: "Muslin", bn: "মসলিন" },
  { value: "jamdani", en: "Jamdani", bn: "জামদানি" },
  { value: "silk", en: "Silk", bn: "সিল্ক" },
  { value: "linen", en: "Linen", bn: "লিনেন" },
  { value: "jute", en: "Jute", bn: "পাট" },
];

const COPY = {
  en: {
    title: "My Exact Fit",
    subtitle: "South Asian size guide · instant & offline",
    open: "Find my exact fit",
    close: "Hide",
    height: "Height (cm)",
    weight: "Weight (kg)",
    fit: "Fit preference",
    fabric: "Fabric",
    recommended: "Recommended size",
    match: "match",
    alternate: "Alternate size",
    careTitle: "Dhaka-summer care & shrink tip",
    invalid:
      "Enter height 130–220 cm and weight 30–160 kg for an exact fit.",
  },
  bn: {
    title: "আমার একদম ফিট",
    subtitle: "দক্ষিণ এশীয় সাইজ গাইড · সঙ্গে সঙ্গে, অফলাইনে",
    open: "আমার সঠিক সাইজ বের করুন",
    close: "লুকান",
    height: "উচ্চতা (সেমি)",
    weight: "ওজন (কেজি)",
    fit: "ফিট পছন্দ",
    fabric: "কাপড়",
    recommended: "প্রস্তাবিত সাইজ",
    match: "মিল",
    alternate: "বিকল্প সাইজ",
    careTitle: "ঢাকার গরমে যত্ন ও সংকোচনের টিপস",
    invalid: "সঠিক ফিটের জন্য উচ্চতা ১৩০–২২০ সেমি ও ওজন ৩০–১৬০ কেজি দিন।",
  },
} as const;

export function SmartFitWidget({
  locale,
  defaultFabric = "cotton",
  defaultExpanded = false,
}: {
  locale: "en" | "bn";
  defaultFabric?: SmartFitFabric;
  defaultExpanded?: boolean;
}) {
  const uid = useId();
  const panelId = `${uid}-panel`;
  const heightId = `${uid}-height`;
  const weightId = `${uid}-weight`;
  const fabricId = `${uid}-fabric`;
  const c = COPY[locale];

  const [expanded, setExpanded] = useState(defaultExpanded);
  const [heightCm, setHeightCm] = useState("170");
  const [weightKg, setWeightKg] = useState("65");
  const [fitPreference, setFitPreference] =
    useState<SmartFitPreference>("regular");
  const [fabric, setFabric] = useState<SmartFitFabric>(defaultFabric);

  const evaluation = useMemo<{
    result: SmartFitResult | null;
    invalid: boolean;
  }>(() => {
    const trimmedHeight = heightCm.trim();
    const trimmedWeight = weightKg.trim();
    if (!trimmedHeight || !trimmedWeight) {
      return { result: null, invalid: true };
    }

    const parsed = smartFitInputSchema.safeParse({
      heightCm: Number(trimmedHeight),
      weightKg: Number(trimmedWeight),
      fitPreference,
      fabric,
    });
    if (!parsed.success) {
      return { result: null, invalid: true };
    }

    return { result: predictSmartFit(parsed.data), invalid: false };
  }, [heightCm, weightKg, fitPreference, fabric]);

  const result = evaluation.result;

  return (
    <div className="rounded-xl border border-border bg-surface-warm/70">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((value) => !value)}
        className="haat-press flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Ruler className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-medium text-ink">
              {c.title}
            </span>
            <span className="block text-xs text-ink-muted">{c.subtitle}</span>
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
          {expanded ? c.close : c.open}
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {expanded && (
        <div id={panelId} className="border-t border-border px-4 pb-4 pt-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={heightId}
                className="block text-xs font-medium text-ink"
              >
                {c.height}
              </label>
              <input
                id={heightId}
                type="number"
                inputMode="numeric"
                min={130}
                max={220}
                step={1}
                required
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor={weightId}
                className="block text-xs font-medium text-ink"
              >
                {c.weight}
              </label>
              <input
                id={weightId}
                type="number"
                inputMode="numeric"
                min={30}
                max={160}
                step={1}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <div className="mt-3">
            <p className="text-xs font-medium text-ink">{c.fit}</p>
            <div
              className="mt-1.5 grid grid-cols-3 gap-2"
              role="group"
              aria-label={c.fit}
            >
              {PREFERENCES.map((pref) => {
                const active = fitPreference === pref.value;
                return (
                  <button
                    key={pref.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFitPreference(pref.value)}
                    className={`haat-press min-h-[44px] rounded-md border px-2 text-xs font-medium transition-colors ${
                      active
                        ? "border-primary bg-primary/10 text-ink"
                        : "border-border bg-surface text-ink-muted hover:border-primary hover:text-ink"
                    }`}
                  >
                    {locale === "bn" ? pref.bn : pref.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3">
            <label
              htmlFor={fabricId}
              className="block text-xs font-medium text-ink"
            >
              {c.fabric}
            </label>
            <select
              id={fabricId}
              value={fabric}
              onChange={(e) => setFabric(e.target.value as SmartFitFabric)}
              className={FIELD_CLASS}
            >
              {FABRICS.map((item) => (
                <option key={item.value} value={item.value}>
                  {locale === "bn" ? item.bn : item.en}
                </option>
              ))}
            </select>
          </div>

          {result ? (
            <div
              className="mt-4 rounded-lg border border-border bg-surface p-3.5"
              role="status"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    {c.recommended}
                  </p>
                  <p className="mt-0.5 font-display text-3xl font-medium leading-none text-ink">
                    {result.recommendedSize}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[11px] font-medium text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {result.confidence}% {c.match}
                </span>
              </div>

              <p className="mt-3 text-xs text-ink-muted">
                {c.alternate}:{" "}
                <span className="font-medium text-ink">
                  {result.alternateSize}
                </span>
              </p>

              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {locale === "bn" ? result.reasonBn : result.reasonEn}
              </p>

              <div className="mt-3 rounded-md border border-border bg-surface-warm/80 p-3">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink">
                  <Leaf
                    className="h-3.5 w-3.5 text-success"
                    aria-hidden="true"
                  />
                  {c.careTitle}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  {locale === "bn" ? result.shrinkTipBn : result.shrinkTipEn}
                </p>
              </div>
            </div>
          ) : (
            <p
              role="status"
              className="mt-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-ink-muted"
            >
              {c.invalid}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
