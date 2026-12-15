/**
 * Bangladesh-first formatting & validation helpers (docs/plan/21-bangladesh-market-spec.md)
 * - Monetary amounts are stored strictly as integer `*_paisa` (1 BDT = 100 paisa).
 * - Timezone is Asia/Dhaka (+06:00).
 * - Phone validation enforces Bangladeshi mobile format +8801[3-9]XXXXXXXX (or 01[3-9]XXXXXXXX).
 */

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

export function toBengaliDigits(input: string): string {
  return input.replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

/**
 * Formats integer paisa to clean Taka string.
 * Whole Taka omits `.00` per BRAND_ASSETS.md (`৳2,900` / `৳২,৯০০`).
 */
export function formatPaisaToBdt(
  paisa: number,
  locale: "en" | "bn" = "en"
): string {
  if (!Number.isFinite(paisa)) {
    throw new RangeError("Monetary amount in paisa must be finite");
  }
  const isNeg = paisa < 0;
  const absPaisa = Math.round(Math.abs(paisa));
  const taka = Math.floor(absPaisa / 100);
  const remPaisa = absPaisa % 100;

  // South Asian / Indian numbering grouping (e.g., 1,25,000)
  const formattedTaka = new Intl.NumberFormat("en-IN").format(taka);
  const base =
    remPaisa === 0
      ? `৳${formattedTaka}`
      : `৳${formattedTaka}.${String(remPaisa).padStart(2, "0")}`;

  const signed = isNeg ? `-${base}` : base;
  return locale === "bn" ? toBengaliDigits(signed) : signed;
}

export function formatDhakaDateTime(
  date: Date | string,
  locale: "en" | "bn" = "en"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

const BD_PHONE_REGEX = /^(?:\+?88)?(01[3-9]\d{8})$/;

/**
 * Normalizes Bangladeshi mobile numbers to E.164 `+8801XXXXXXXXX`, or returns null if invalid.
 */
export function normalizeBdPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  const match = BD_PHONE_REGEX.exec(cleaned);
  if (!match?.[1]) return null;
  return `+88${match[1]}`;
}

export function isValidBdPhone(raw: string): boolean {
  return normalizeBdPhone(raw) !== null;
}

export const BD_FREE_SHIPPING_THRESHOLD_PAISA = 250_000; // ৳2,500 per seller

export function estimateBdShippingPaisa(
  division: string,
  district: string,
  upazila?: string
): {
  feePaisa: number;
  etaDays: string;
  zone: "dhaka_metro" | "dhaka_suburb" | "outside_dhaka";
} {
  const d = district.trim().toLowerCase();
  const div = division.trim().toLowerCase();
  const u = (upazila ?? "").trim().toLowerCase();

  if (d === "dhaka") {
    if (["savar", "keraniganj", "dhamrai", "dohar", "nawabganj"].includes(u)) {
      return { feePaisa: 9_000, etaDays: "2–3", zone: "dhaka_suburb" };
    }
    return { feePaisa: 6_000, etaDays: "1–2", zone: "dhaka_metro" };
  }
  if (
    div === "dhaka" &&
    ["gazipur", "narayanganj", "munshiganj", "savar", "keraniganj"].includes(d)
  ) {
    return { feePaisa: 9_000, etaDays: "2–3", zone: "dhaka_suburb" };
  }
  return { feePaisa: 12_000, etaDays: "3–5", zone: "outside_dhaka" };
}
