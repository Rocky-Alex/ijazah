"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Check,
  Calendar,
  Hash,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { TasbihModal } from "./TasbihModal";
import type { DikrItemRow } from "@/db/schema";
import {
  getLocalDailyLogs,
  getLocalKhatamCarriedState,
  getStaticDikrItems,
  saveLocalDailyLog,
} from "@/lib/local-store";
import { QURAN_SURAHS, getSurahByNumber } from "@/lib/quran-surahs";

interface DailyLogState {
  currentCount: number;
  isCompleted: boolean;
  khatamSurah?: number | null;
  khatamAyah?: number | null;
}

function getLocalToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftDate(dateStr: string, days: number): string {
  const dt = new Date(dateStr + "T12:00:00Z");
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function DailyTracker() {
  const searchParams = useSearchParams();
  const initialDate = searchParams.get("date") || "";
  const { t } = useApp();

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [todayStr, setTodayStr] = useState("");

  useEffect(() => {
    const today = getLocalToday();
    setTodayStr(today);
    if (!selectedDate) {
      setSelectedDate(today);
    }
  }, [selectedDate]);
  const [mainItems, setMainItems] = useState<DikrItemRow[]>([]);
  const [subItems, setSubItems] = useState<DikrItemRow[]>([]);
  const [logs, setLogs] = useState<Record<number, DailyLogState>>({});
  const [loading, setLoading] = useState(true);
  const [localMode, setLocalMode] = useState(false);
  const [fatihaExpanded, setFatihaExpanded] = useState(true);
  const [activeTasbihItem, setActiveTasbihItem] = useState<DikrItemRow | null>(
    null
  );
  const [savingId, setSavingId] = useState<number | null>(null);
  const [khatamCarriedPage, setKhatamCarriedPage] = useState<number | null>(
    null
  );
  const [khatamPageInput, setKhatamPageInput] = useState("");
  const [khatamSurah, setKhatamSurah] = useState<number | "">("");
  const [khatamAyah, setKhatamAyah] = useState<number | "">("");

  const loadDaily = useCallback(async (date: string) => {
    if (!date) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/daily?date=${encodeURIComponent(date)}`);
      const data = await res.json();
      if (!res.ok) {
        const staticData = getStaticDikrItems();
        const localLogs = getLocalDailyLogs(date);
        const carried = getLocalKhatamCarriedState(date);
        setMainItems(staticData.mainItems);
        setSubItems(staticData.subItems);
        setLogs(localLogs);
        setKhatamCarriedPage(carried.page);
        const todayPage = localLogs[19]?.currentCount ?? 0;
        setKhatamPageInput(
          todayPage > 0 ? String(todayPage) : carried.page ? String(carried.page) : ""
        );
        const todaySurah = localLogs[19]?.khatamSurah ?? carried.surah;
        const todayAyah = localLogs[19]?.khatamAyah ?? carried.ayah;
        setKhatamSurah(todaySurah ?? "");
        setKhatamAyah(todayAyah ?? "");
        setLocalMode(true);
        setLoading(false);
        return;
      }
      setLocalMode(false);
      const mItems: DikrItemRow[] = data.mainItems || [];
      const logsMap: Record<number, DailyLogState> = data.logsByItemId || {};
      const carried: number | null = data.khatamCarriedPage ?? null;
      setMainItems(mItems);
      setSubItems(data.subItems || []);
      setLogs(logsMap);
      setKhatamCarriedPage(carried);
      const khatamItem = mItems.find((i) => i.itemNumber === 19);
      const todayLog = khatamItem ? logsMap[khatamItem.id] : undefined;
      const todayPage = todayLog?.currentCount ?? 0;
      setKhatamPageInput(
        todayPage > 0 ? String(todayPage) : carried ? String(carried) : ""
      );
      const todaySurah = todayLog?.khatamSurah ?? data.khatamCarriedSurah ?? null;
      const todayAyah = todayLog?.khatamAyah ?? data.khatamCarriedAyah ?? null;
      setKhatamSurah(todaySurah ?? "");
      setKhatamAyah(todayAyah ?? "");
    } catch {
      const staticData = getStaticDikrItems();
      const localLogs = getLocalDailyLogs(date);
      const carried = getLocalKhatamCarriedState(date);
      setMainItems(staticData.mainItems);
      setSubItems(staticData.subItems);
      setLogs(localLogs);
      setKhatamCarriedPage(carried.page);
      const todayPage = localLogs[19]?.currentCount ?? 0;
      setKhatamPageInput(
        todayPage > 0 ? String(todayPage) : carried.page ? String(carried.page) : ""
      );
      const todaySurah = localLogs[19]?.khatamSurah ?? carried.surah;
      const todayAyah = localLogs[19]?.khatamAyah ?? carried.ayah;
      setKhatamSurah(todaySurah ?? "");
      setKhatamAyah(todayAyah ?? "");
      setLocalMode(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDaily(selectedDate);
  }, [selectedDate, loadDaily]);

  async function saveLog(
    item: DikrItemRow,
    currentCount: number,
    isCompleted: boolean,
    extra?: { khatamSurah?: number | null; khatamAyah?: number | null }
  ) {
    // Optimistic update
    setLogs((prev) => ({
      ...prev,
      [item.id]: {
        currentCount,
        isCompleted,
        khatamSurah:
          extra?.khatamSurah !== undefined
            ? extra.khatamSurah
            : prev[item.id]?.khatamSurah,
        khatamAyah:
          extra?.khatamAyah !== undefined
            ? extra.khatamAyah
            : prev[item.id]?.khatamAyah,
      },
    }));
    setSavingId(item.id);

    if (localMode) {
      const res = saveLocalDailyLog(
        selectedDate,
        item.id,
        currentCount,
        isCompleted,
        extra?.khatamSurah,
        extra?.khatamAyah
      );
      if (typeof res.fatihaCompletedCount === "number" && item.parentId) {
        setLogs((prev) => ({
          ...prev,
          [item.parentId!]: {
            currentCount: res.fatihaCompletedCount!,
            isCompleted: res.fatihaCompletedCount === 21,
          },
        }));
      }
      setSavingId(null);
      return;
    }

    try {
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          dikrItemId: item.id,
          currentCount,
          isCompleted,
          ...(extra?.khatamSurah !== undefined
            ? { khatamSurah: extra.khatamSurah }
            : {}),
          ...(extra?.khatamAyah !== undefined
            ? { khatamAyah: extra.khatamAyah }
            : {}),
        }),
      });
      if (res.ok) {
        const result = await res.json();
        if (typeof result.fatihaCompletedCount === "number" && item.parentId) {
          setLogs((prev) => ({
            ...prev,
            [item.parentId!]: {
              currentCount: result.fatihaCompletedCount,
              isCompleted: result.fatihaCompletedCount === 21,
            },
          }));
        }
      } else {
        saveLocalDailyLog(
          selectedDate,
          item.id,
          currentCount,
          isCompleted,
          extra?.khatamSurah,
          extra?.khatamAyah
        );
        setLocalMode(true);
      }
    } catch {
      saveLocalDailyLog(
        selectedDate,
        item.id,
        currentCount,
        isCompleted,
        extra?.khatamSurah,
        extra?.khatamAyah
      );
      setLocalMode(true);
    } finally {
      setSavingId(null);
    }
  }

  function toggleFatihaSub(sub: DikrItemRow) {
    const current = logs[sub.id]?.isCompleted ?? false;
    const next = !current;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }
    saveLog(sub, next ? 1 : 0, next);
  }

  async function toggleAllFatihaSubs() {
    const next = !fatihaAllDone;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(20);
      } catch {
        // ignore
      }
    }

    // Optimistic update for all 21 sub-items + parent #1
    setLogs((prev) => {
      const updated = { ...prev };
      for (const sub of subItems) {
        updated[sub.id] = {
          currentCount: next ? 1 : 0,
          isCompleted: next,
        };
      }
      const parent1 = mainItems.find((i) => i.itemNumber === 1);
      if (parent1) {
        updated[parent1.id] = {
          currentCount: next ? subItems.length : 0,
          isCompleted: next,
        };
      }
      return updated;
    });

    try {
      const res = await fetch("/api/daily", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_all_fatiha",
          date: selectedDate,
          isCompleted: next,
        }),
      });
      if (!res.ok) {
        for (const sub of subItems) {
          saveLocalDailyLog(selectedDate, sub.id, next ? 1 : 0, next);
        }
        setLocalMode(true);
      }
    } catch {
      for (const sub of subItems) {
        saveLocalDailyLog(selectedDate, sub.id, next ? 1 : 0, next);
      }
      setLocalMode(true);
    }
  }

  function toggleCheckboxItem(item: DikrItemRow) {
    const current = logs[item.id]?.isCompleted ?? false;
    const next = !current;
    const count = next ? Math.max(1, logs[item.id]?.currentCount ?? 1) : 0;
    saveLog(item, count, next);
  }

  const fatihaDoneCount = subItems.filter((s) => logs[s.id]?.isCompleted).length;
  const fatihaAllDone = subItems.length > 0 && fatihaDoneCount === 21;

  const mainCompletedCount = mainItems.filter((item) => {
    if (item.itemNumber === 1) return fatihaAllDone;
    return Boolean(logs[item.id]?.isCompleted);
  }).length;

  return (
    <div className="space-y-5">
      {/* Top Date Bar & Progress */}
      <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
            aria-label={t.previousDay}
            className="p-2 rounded-xl border border-[var(--card-border)] hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#faf8f3] dark:bg-[#071410] border border-[var(--card-border)]">
            <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="bg-transparent text-sm font-semibold focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
            aria-label={t.nextDay}
            className="p-2 rounded-xl border border-[var(--card-border)] hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {todayStr && selectedDate !== todayStr && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className="px-3 py-1.5 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 transition"
            >
              {t.today}
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs font-semibold text-slate-600 dark:text-emerald-200">
            <span className="text-emerald-800 dark:text-emerald-300 text-base font-bold">
              {mainCompletedCount}
            </span>{" "}
            / 21 {t.completedOf}
          </div>
          <div className="w-28 h-2.5 rounded-full bg-slate-200 dark:bg-emerald-950 overflow-hidden">
            <div
              className="h-full bg-emerald-700 dark:bg-emerald-400 transition-all duration-300"
              style={{ width: `${Math.round((mainCompletedCount / 21) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {localMode && (
        <div className="rounded-xl border border-amber-300/70 bg-amber-50/80 dark:bg-amber-950/30 dark:border-amber-700/60 px-3.5 py-2 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Local Browser Storage active (add <code>DATABASE_URL</code> in{" "}
            <code>.env</code> for Neon Cloud Sync).
          </span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-white/60 dark:bg-[#0c211a]/60 border border-[var(--card-border)] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Item #1: ഫാത്തിഹ (Parent Item with 21 Sub-Items) */}
          {mainItems
            .filter((i) => i.itemNumber === 1)
            .map((parent) => (
              <section
                key={parent.id}
                className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setFatihaExpanded((v) => !v)}
                  className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-900/5 via-transparent to-amber-500/5 hover:bg-emerald-900/10 transition text-start"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        fatihaAllDone
                          ? "bg-emerald-700 text-white"
                          : "bg-emerald-900/10 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200"
                      }`}
                    >
                      {fatihaAllDone ? <Check className="w-5 h-5" /> : "1"}
                    </span>
                    <div>
                      <h2 className="font-ml text-lg font-bold text-emerald-950 dark:text-emerald-50">
                        {parent.titleMl}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-emerald-300/70">
                        {t.fatihaTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${
                        fatihaAllDone
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-800/60 dark:text-emerald-200"
                          : fatihaDoneCount > 0
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
                            : "bg-slate-100 text-slate-600 dark:bg-emerald-950 dark:text-slate-300"
                      }`}
                    >
                      {fatihaAllDone ? "✓ 21 / 21" : `${fatihaDoneCount} / 21`}
                    </span>
                    {fatihaExpanded ? (
                      <ChevronUp className="w-5 h-5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                </button>

                {fatihaExpanded && (
                  <div className="divide-y divide-[var(--card-border)] border-t border-[var(--card-border)]">
                    {subItems.map((sub) => {
                      const done = Boolean(logs[sub.id]?.isCompleted);
                      return (
                        <div
                          key={sub.id}
                          className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-3 transition ${
                            done
                              ? "bg-emerald-50/60 dark:bg-emerald-950/30"
                              : "hover:bg-slate-50/60 dark:hover:bg-emerald-950/15"
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="text-xs font-bold text-slate-400 dark:text-emerald-400/70 pt-1 shrink-0 tabular-nums">
                              1.{sub.subOrder}
                            </span>
                            <span className="font-ml text-sm sm:text-base text-slate-800 dark:text-emerald-50 break-words">
                              {sub.titleMl}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleFatihaSub(sub)}
                            className={`shrink-0 px-4 py-1.5 rounded-xl font-ml text-sm font-bold transition active:scale-95 ${
                              done
                                ? "bg-emerald-700 text-white shadow-sm"
                                : "border border-emerald-700/40 text-emerald-800 dark:text-emerald-300 bg-white dark:bg-[#071410] hover:bg-emerald-50 dark:hover:bg-emerald-900/40"
                            }`}
                          >
                            {done ? t.recitedDone : t.recitedBtn}
                          </button>
                        </div>
                      );
                    })}

                    {/* Extra Select-All Button after 1.21 */}
                    <div className="px-4 sm:px-5 py-3.5 bg-[#faf8f3]/80 dark:bg-[#071410]/60 flex justify-end">
                      <button
                        type="button"
                        onClick={toggleAllFatihaSubs}
                        className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition active:scale-[0.99] ${
                          fatihaAllDone
                            ? "bg-emerald-800 text-white shadow-sm hover:bg-emerald-900"
                            : "border-2 border-emerald-700/50 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                        }`}
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {fatihaAllDone ? t.clearAllFatiha : t.markAllFatiha}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            ))}

          {/* Items #2 to #21 */}
          {mainItems
            .filter((i) => (i.itemNumber ?? 0) >= 2)
            .map((item) => {
              const log = logs[item.id] ?? {
                currentCount: 0,
                isCompleted: false,
              };
              const isSaving = savingId === item.id;
              const isKhatam = item.itemNumber === 19;
              const isCounter = item.type === "counter";
              const isNumeric = item.type === "numeric_total";
              const isCheckbox = item.type === "checkbox" && !isKhatam;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                    log.isCompleted
                      ? "border-emerald-600/40 bg-emerald-50/50 dark:bg-emerald-950/35"
                      : "border-[var(--card-border)] bg-white dark:bg-[#0c211a]"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${
                        log.isCompleted
                          ? "bg-emerald-700 text-white"
                          : "bg-slate-100 dark:bg-emerald-950 text-slate-700 dark:text-emerald-200"
                      }`}
                    >
                      {log.isCompleted ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        item.itemNumber
                      )}
                    </span>

                    <div className="space-y-1 min-w-0">
                      {item.titleAr && (
                        <p
                          dir="rtl"
                          className="font-ar text-xl sm:text-2xl font-bold text-emerald-950 dark:text-emerald-100 leading-relaxed"
                        >
                          {item.titleAr}
                        </p>
                      )}
                      {item.titleMl && (
                        <p className="font-ml text-sm sm:text-base font-semibold text-slate-800 dark:text-emerald-50">
                          {item.titleMl}
                        </p>
                      )}
                      {isCounter && item.targetCount && (
                        <p className="text-xs text-slate-500 dark:text-emerald-300/70 tabular-nums">
                          {t.target}: {item.targetCount.toLocaleString("en-US")} •{" "}
                          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                            {log.currentCount.toLocaleString("en-US")} /{" "}
                            {item.targetCount.toLocaleString("en-US")}
                          </span>
                        </p>
                      )}
                      {isNumeric && (
                        <p className="text-xs text-slate-500 dark:text-emerald-300/70">
                          {t.salawatModalHint}
                        </p>
                      )}
                      {isKhatam && (
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {log.khatamSurah && log.khatamAyah ? (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200 font-semibold tabular-nums">
                              {t.surahLabel} {log.khatamSurah}:{log.khatamAyah}
                            </span>
                          ) : log.currentCount > 0 ? (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200 font-semibold tabular-nums">
                              {t.pageNumber}: {log.currentCount}
                            </span>
                          ) : khatamCarriedPage ? (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 dark:bg-emerald-950 dark:text-emerald-300 font-medium tabular-nums">
                              {t.continuedFrom}: {khatamCarriedPage}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {isSaving && (
                      <span className="text-[11px] text-slate-400">
                        {t.saving}
                      </span>
                    )}

                    {(isCounter || item.allowCounter) && (
                      <button
                        type="button"
                        onClick={() => setActiveTasbihItem(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-700/30 bg-emerald-50/70 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {t.openTasbih}
                        {log.currentCount > 0 && (
                          <span className="ms-1 px-1.5 py-0.5 rounded bg-emerald-800 text-white text-[10px] tabular-nums">
                            {log.currentCount}
                          </span>
                        )}
                      </button>
                    )}

                    {isNumeric && (
                      <button
                        type="button"
                        onClick={() => setActiveTasbihItem(item)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold tabular-nums transition ${
                          log.currentCount > 0
                            ? "bg-emerald-700 text-white shadow-sm"
                            : "border border-emerald-700/40 text-emerald-800 dark:text-emerald-200 bg-white dark:bg-[#071410]"
                        }`}
                      >
                        <Hash className="w-4 h-4" />
                        {log.currentCount > 0
                          ? log.currentCount.toLocaleString("en-US")
                          : t.enterTotal}
                      </button>
                    )}

                    {(isCheckbox || isCounter) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isCounter) {
                            const nextDone = !log.isCompleted;
                            const nextCount = nextDone
                              ? Math.max(
                                  log.currentCount,
                                  item.targetCount ?? 1
                                )
                              : 0;
                            saveLog(item, nextCount, nextDone);
                          } else {
                            toggleCheckboxItem(item);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition active:scale-95 ${
                          log.isCompleted
                            ? "bg-emerald-700 text-white shadow-sm"
                            : "border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-slate-700 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                        }`}
                      >
                        <Check className="w-4 h-4" />
                        {log.isCompleted ? t.completed : t.markComplete}
                      </button>
                    )}

                    {isKhatam && (
                      <div className="w-full sm:w-[440px] grid grid-cols-[1fr_112px] gap-2">
                        {/* Row 1: Surah (1-114) + Ayah Dropdowns | Save Ayah Button */}
                        <div className="flex items-center gap-1.5 min-w-0">
                          <select
                            aria-label={t.surahLabel}
                            value={khatamSurah}
                            onChange={(e) => {
                              const sNum = e.target.value
                                ? Number(e.target.value)
                                : null;
                              setKhatamSurah(sNum ?? "");
                              setKhatamAyah(sNum ? 1 : "");
                            }}
                            className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-700"
                          >
                            <option value="">{t.selectSurah}</option>
                            {QURAN_SURAHS.map((s) => (
                              <option key={s.number} value={s.number}>
                                {s.number}. {s.nameAr} — {s.nameEn} ({s.ayahCount})
                              </option>
                            ))}
                          </select>

                          {(() => {
                            const selectedS = getSurahByNumber(
                              typeof khatamSurah === "number" ? khatamSurah : null
                            );
                            return (
                              <select
                                aria-label={t.ayahLabel}
                                disabled={!selectedS}
                                value={khatamAyah}
                                onChange={(e) => {
                                  const aNum = e.target.value
                                    ? Number(e.target.value)
                                    : null;
                                  setKhatamAyah(aNum ?? "");
                                }}
                                className="w-24 shrink-0 px-2 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700 disabled:opacity-50"
                              >
                                {!selectedS ? (
                                  <option value="">{t.ayahLabel}</option>
                                ) : (
                                  Array.from(
                                    { length: selectedS.ayahCount },
                                    (_, idx) => idx + 1
                                  ).map((aNum) => (
                                    <option key={aNum} value={aNum}>
                                      {aNum} / {selectedS.ayahCount}
                                    </option>
                                  ))
                                )}
                              </select>
                            );
                          })()}
                        </div>

                        <button
                          type="button"
                          disabled={!khatamSurah}
                          onClick={() => {
                            const sNum =
                              typeof khatamSurah === "number"
                                ? khatamSurah
                                : null;
                            const aNum =
                              typeof khatamAyah === "number"
                                ? khatamAyah
                                : sNum
                                  ? 1
                                  : null;
                            // Save Ayah only: clear page number so Register shows Ayah
                            setKhatamPageInput("");
                            saveLog(
                              item,
                              0,
                              Boolean(log.isCompleted),
                              {
                                khatamSurah: sNum,
                                khatamAyah: aNum,
                              }
                            );
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition disabled:opacity-45"
                        >
                          {t.saveAyah}
                        </button>

                        {/* Row 2: Page Number Input | Save Page Button */}
                        <input
                          type="number"
                          min={0}
                          value={khatamPageInput}
                          onChange={(e) => setKhatamPageInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const parsed = parseInt(khatamPageInput, 10);
                              if (!Number.isNaN(parsed) && parsed >= 0) {
                                setKhatamSurah("");
                                setKhatamAyah("");
                                saveLog(item, parsed, Boolean(log.isCompleted), {
                                  khatamSurah: null,
                                  khatamAyah: null,
                                });
                              }
                            }
                          }}
                          placeholder={t.pageNumber}
                          className="w-full px-3 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
                        />

                        <button
                          type="button"
                          onClick={() => {
                            const parsed = parseInt(khatamPageInput, 10);
                            if (!Number.isNaN(parsed) && parsed >= 0) {
                              // Save Page only: clear Surah/Ayah so Register shows Page
                              setKhatamSurah("");
                              setKhatamAyah("");
                              saveLog(item, parsed, Boolean(log.isCompleted), {
                                khatamSurah: null,
                                khatamAyah: null,
                              });
                            }
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition"
                        >
                          {t.savePage}
                        </button>

                        {/* Row 3: Khatam Complete | Clear Button */}
                        <button
                          type="button"
                          onClick={() =>
                            saveLog(
                              item,
                              log.currentCount,
                              !log.isCompleted
                            )
                          }
                          className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition active:scale-[0.99] ${
                            log.isCompleted
                              ? "bg-emerald-700 text-white shadow-sm"
                              : "border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-slate-700 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          {log.isCompleted ? t.completed : t.khatamComplete}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setKhatamSurah("");
                            setKhatamAyah("");
                            setKhatamPageInput("");
                            saveLog(item, 0, false, {
                              khatamSurah: null,
                              khatamAyah: null,
                            });
                          }}
                          className="w-full px-3 py-2.5 rounded-xl border border-red-300/70 dark:border-red-800/60 bg-red-50/60 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition"
                        >
                          {t.clear}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      <TasbihModal
        item={activeTasbihItem}
        initialCount={
          activeTasbihItem ? logs[activeTasbihItem.id]?.currentCount ?? 0 : 0
        }
        onClose={() => setActiveTasbihItem(null)}
        onSaveCount={(item, newCount, isCompleted) =>
          saveLog(item, newCount, isCompleted)
        }
      />
    </div>
  );
}
