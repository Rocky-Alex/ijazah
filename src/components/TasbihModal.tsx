"use client";

import React, { useEffect, useState } from "react";
import { X, RotateCcw, Minus, Check, Sparkles } from "lucide-react";
import { useApp } from "./AppProvider";
import type { DikrItemRow } from "@/db/schema";

interface TasbihModalProps {
  item: DikrItemRow | null;
  initialCount: number;
  onClose: () => void;
  onSaveCount: (item: DikrItemRow, newCount: number, isCompleted: boolean) => void;
}

export function TasbihModal({
  item,
  initialCount,
  onClose,
  onSaveCount,
}: TasbihModalProps) {
  const { t } = useApp();
  const [count, setCount] = useState(initialCount);
  const [manualInput, setManualInput] = useState(String(initialCount || ""));

  useEffect(() => {
    setCount(initialCount);
    setManualInput(initialCount > 0 ? String(initialCount) : "");
  }, [initialCount, item?.id]);

  if (!item) return null;

  const target = item.targetCount ?? null;
  const isNumericOpen = item.type === "numeric_total";
  const pct =
    target && target > 0 ? Math.min(100, Math.round((count / target) * 100)) : 0;
  const isCompleted = isNumericOpen
    ? count > 0
    : target
      ? count >= target
      : count > 0;

  function vibrate(ms = 15) {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore
      }
    }
  }

  function updateCount(next: number) {
    const clamped = Math.max(0, next);
    setCount(clamped);
    setManualInput(clamped > 0 ? String(clamped) : "");
    const done = isNumericOpen
      ? clamped > 0
      : target
        ? clamped >= target
        : clamped > 0;
    onSaveCount(item!, clamped, done);
  }

  function handleTap(delta: number) {
    vibrate(delta >= 100 ? 25 : 15);
    updateCount(count + delta);
  }

  function handleManualApply(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseInt(manualInput.replace(/,/g, ""), 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      vibrate(20);
      updateCount(parsed);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--card-border)] bg-emerald-900 text-white">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/15 text-xs font-bold">
              {item.itemNumber}
            </span>
            <span className="text-sm font-semibold">{t.openTasbih}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dikr Content (100% Unaltered) */}
        <div className="p-5 sm:p-6 space-y-5 text-center">
          <div className="space-y-2">
            {item.titleAr && (
              <p
                dir="rtl"
                className="font-ar text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-emerald-100 leading-relaxed"
              >
                {item.titleAr}
              </p>
            )}
            {item.titleMl && (
              <p className="font-ml text-base sm:text-lg font-semibold text-slate-800 dark:text-emerald-200">
                {item.titleMl}
              </p>
            )}
          </div>

          {/* Count Display */}
          <div className="py-3 px-4 rounded-2xl bg-[#faf8f3] dark:bg-[#071410] border border-[var(--card-border)]">
            <div className="text-4xl sm:text-5xl font-extrabold tabular-nums text-emerald-900 dark:text-emerald-300">
              {count.toLocaleString("en-US")}
            </div>
            {target && target > 1 && (
              <div className="mt-2 space-y-1.5">
                <div className="text-xs font-medium text-slate-500 dark:text-emerald-300/70">
                  {t.target}: {target.toLocaleString("en-US")} ({pct}%)
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-emerald-950 overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 dark:bg-emerald-400 transition-all duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )}
            {isCompleted && (
              <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
                <Check className="w-3.5 h-3.5" />
                {t.completed}
              </div>
            )}
          </div>

          {/* Main Tap Button */}
          <button
            type="button"
            onClick={() => handleTap(1)}
            className="w-36 h-36 sm:w-40 sm:h-40 mx-auto rounded-full bg-gradient-to-br from-emerald-800 to-emerald-950 hover:from-emerald-700 hover:to-emerald-900 active:scale-95 text-white shadow-xl border-4 border-[#d4af37]/50 flex flex-col items-center justify-center gap-1.5 transition select-none"
          >
            <Sparkles className="w-6 h-6 text-[#f5e6b3]" />
            <span className="text-sm font-semibold">{t.tapToCount}</span>
            <span className="text-xs text-emerald-200">+1</span>
          </button>

          {/* Quick Increments */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {[10, 100, 1000].map((inc) => (
              <button
                key={inc}
                type="button"
                onClick={() => handleTap(inc)}
                className="px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] hover:bg-emerald-50 dark:hover:bg-emerald-900/30 text-sm font-semibold text-emerald-900 dark:text-emerald-200 transition active:scale-95"
              >
                +{inc.toLocaleString("en-US")}
              </button>
            ))}
          </div>

          {/* Manual Input (especially for #18 Salawat) */}
          <form onSubmit={handleManualApply} className="flex gap-2">
            <input
              type="number"
              min={0}
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder={t.enterTotal}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition"
            >
              {t.save}
            </button>
          </form>

          {/* Undo / Reset / Close */}
          <div className="flex items-center justify-between pt-2 border-t border-[var(--card-border)]">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateCount(count - 1)}
                disabled={count === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--card-border)] text-slate-600 dark:text-slate-300 disabled:opacity-40"
              >
                <Minus className="w-3.5 h-3.5" />
                {t.undo}
              </button>
              <button
                type="button"
                onClick={() => updateCount(0)}
                disabled={count === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--card-border)] text-red-600 dark:text-red-400 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.reset}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-100 dark:bg-emerald-900/40 text-xs font-semibold text-slate-700 dark:text-emerald-200"
            >
              {t.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
