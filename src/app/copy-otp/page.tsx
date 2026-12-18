"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";
import Link from "next/link";

function CopyOtpContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code") || "";
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!code) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(() => setCopied(true))
        .catch(() => {});
    }
  }, [code]);

  async function handleCopy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-6 shadow-md text-center space-y-4">
        <h1 className="text-lg font-bold text-emerald-950 dark:text-emerald-50">
          Ijazah OTP
        </h1>
        {code ? (
          <>
            <div className="py-3 px-4 rounded-xl bg-emerald-50 dark:bg-[#071410] border border-emerald-200 dark:border-emerald-800 font-mono text-3xl font-extrabold tracking-[0.25em] text-emerald-900 dark:text-emerald-200 select-all">
              {code}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied to Clipboard
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy OTP
                </>
              )}
            </button>
          </>
        ) : (
          <p className="text-sm text-slate-500">No OTP code provided.</p>
        )}

        <Link
          href={code ? `/settings?otp=${encodeURIComponent(code)}` : "/settings"}
          className="inline-block text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
        >
          Open Settings &rarr;
        </Link>
      </div>
    </div>
  );
}

export default function CopyOtpPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">Loading...</div>
      }
    >
      <CopyOtpContent />
    </Suspense>
  );
}
