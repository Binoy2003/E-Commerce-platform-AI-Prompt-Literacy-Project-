"use client";

import "./globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-ink flex flex-col items-center justify-center p-6 text-center font-sans">
        <h1 className="font-display text-3xl font-medium">
          Haat encountered an unexpected error
        </h1>
        <p className="mt-3 text-sm text-ink-muted">
          Please try reloading the page. Your data remains protected.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 min-h-[44px] rounded-md bg-primary px-6 text-sm font-medium text-primary-fg"
        >
          Reload Haat
        </button>
      </body>
    </html>
  );
}
