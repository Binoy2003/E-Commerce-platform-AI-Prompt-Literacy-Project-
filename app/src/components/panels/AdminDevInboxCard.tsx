"use client";

import { useState } from "react";
import { Inbox, Loader2, RefreshCw } from "lucide-react";

interface DevEmailItem {
  id: string;
  recipient: string;
  subject: string;
  kind?: string | null;
  createdAt?: string | null;
}

export function AdminDevInboxCard({ locale }: { locale: "en" | "bn" }) {
  const [emails, setEmails] = useState<DevEmailItem[] | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadInbox() {
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/dev-inbox", { cache: "no-store" });
      if (res.status === 404) {
        setEmails([]);
        setStatusMsg(
          locale === "bn"
            ? "স্ট্যান্ডার্ড মোডে ডেভ ইনবক্স নিষ্ক্রিয় (SMTP ইমেইল ব্যবহার হচ্ছে)।"
            : "Dev inbox is disabled in standard mode (real SMTP email active)."
        );
        return;
      }
      if (!res.ok) {
        setStatusMsg(
          locale === "bn"
            ? "ইনবক্স লোড করা যায়নি।"
            : "Unable to load dev inbox right now."
        );
        return;
      }
      const data = (await res.json()) as { emails?: DevEmailItem[] };
      setEmails(Array.isArray(data.emails) ? data.emails : []);
    } catch {
      setStatusMsg(
        locale === "bn" ? "নেটওয়ার্ক ত্রুটি হয়েছে।" : "Network error loading inbox."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="dev-inbox"
      className="haat-section-band mt-8 scroll-mt-24 rounded-2xl border border-border-strong p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-ink">
            <Inbox className="h-5 w-5 text-primary" aria-hidden="true" />
            {locale === "bn" ? "সিস্টেম ইমেইল ইনবক্স" : "System Email Inbox"}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {locale === "bn"
              ? "লোকাল ডেমো মোডে পাঠানো ইমেইলগুলো লাইভ দেখুন।"
              : "Inspect emails captured by /api/admin/dev-inbox in local demo mode."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadInbox()}
          disabled={loading}
          className="haat-press inline-flex min-h-[40px] items-center gap-2 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-ink hover:border-primary/40 hover:bg-surface-warm disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {locale === "bn" ? "ইনবক্স রিফ্রেশ করুন" : "Load Inbox"}
        </button>
      </div>

      {statusMsg && (
        <p className="mt-4 rounded-xl border border-border bg-surface p-4 text-xs text-ink-muted">
          {statusMsg}
        </p>
      )}

      {emails && emails.length === 0 && !statusMsg && (
        <p className="mt-4 rounded-xl border border-border bg-surface p-4 text-xs text-ink-muted">
          {locale === "bn" ? "কোনো ইমেইল পাওয়া যায়নি।" : "No emails captured yet."}
        </p>
      )}

      {emails && emails.length > 0 && (
        <ul className="mt-4 space-y-2.5">
          {emails.map((email) => (
            <li
              key={email.id}
              className="haat-card-elevated rounded-xl p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-ink">{email.subject}</p>
                <span className="text-ink-muted">
                  {email.createdAt
                    ? new Date(email.createdAt).toLocaleString(
                        locale === "bn" ? "bn-BD" : "en-BD",
                        { timeZone: "Asia/Dhaka" }
                      )
                    : ""}
                </span>
              </div>
              <p className="mt-1 text-ink-muted">
                {email.recipient}
                {email.kind ? ` · ${email.kind}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
