"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Printer,
  ChevronDown,
  ChevronUp,
  X,
  AlertCircle,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { TasbihModal } from "./TasbihModal";
import type { MonthlyRegisterData } from "@/lib/report-builder";
import type { DikrItemRow } from "@/db/schema";
import { QURAN_SURAHS, getSurahByNumber } from "@/lib/quran-surahs";
import {
  buildLocalMonthlyRegisterData,
  getLocalDailyLogs,
  saveLocalDailyLog,
} from "@/lib/local-store";

function getCurrentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonthDisplay(ym: string): string {
  if (!ym) return "...";
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1)
    .toLocaleDateString("en-US", { month: "long", year: "numeric" })
    .toUpperCase();
}

export function MonthlyRegister() {
  const { t } = useApp();
  const [yearMonth, setYearMonth] = useState("");
  const [data, setData] = useState<MonthlyRegisterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [localMode, setLocalMode] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);

  useEffect(() => {
    setYearMonth(getCurrentYearMonth());
  }, []);

  // Interactive cell modals
  const [tasbihTarget, setTasbihTarget] = useState<{
    date: string;
    item: DikrItemRow;
    count: number;
  } | null>(null);

  const [fatihaModal, setFatihaModal] = useState<{
    date: string;
    subLogs: Record<number, boolean>;
  } | null>(null);

  const [khatamModal, setKhatamModal] = useState<{
    date: string;
    item: DikrItemRow;
    surah: number | "";
    ayah: number | "";
    pageInput: string;
    isCompleted: boolean;
  } | null>(null);

  const loadRegister = useCallback(async (ym: string) => {
    if (!ym) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/register?month=${encodeURIComponent(ym)}`);
      const json = await res.json();
      if (!res.ok) {
        setData(buildLocalMonthlyRegisterData(ym));
        setLocalMode(true);
        setLoading(false);
        return;
      }
      setLocalMode(false);
      setData(json);
    } catch {
      setData(buildLocalMonthlyRegisterData(ym));
      setLocalMode(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegister(yearMonth);
  }, [yearMonth, loadRegister]);

  async function saveCell(
    date: string,
    item: DikrItemRow,
    currentCount: number,
    isCompleted: boolean,
    extra?: { khatamSurah?: number | null; khatamAyah?: number | null }
  ) {
    if (localMode) {
      saveLocalDailyLog(
        date,
        item.id,
        currentCount,
        isCompleted,
        extra?.khatamSurah,
        extra?.khatamAyah
      );
      await loadRegister(yearMonth);
      return;
    }
    await fetch("/api/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date,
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
    await loadRegister(yearMonth);
  }

  async function openFatihaForDate(date: string) {
    if (localMode) {
      const localLogs = getLocalDailyLogs(date);
      const subLogs: Record<number, boolean> = {};
      for (const sub of data?.subItems || []) {
        subLogs[sub.id] = Boolean(localLogs[sub.id]?.isCompleted);
      }
      setFatihaModal({ date, subLogs });
      return;
    }
    const res = await fetch(`/api/daily?date=${encodeURIComponent(date)}`);
    if (!res.ok) return;
    const json = await res.json();
    const subLogs: Record<number, boolean> = {};
    for (const sub of json.subItems || []) {
      subLogs[sub.id] = Boolean(json.logsByItemId?.[sub.id]?.isCompleted);
    }
    setFatihaModal({ date, subLogs });
  }

  async function toggleFatihaSubInModal(sub: DikrItemRow) {
    if (!fatihaModal) return;
    const next = !fatihaModal.subLogs[sub.id];
    setFatihaModal((prev) =>
      prev
        ? { ...prev, subLogs: { ...prev.subLogs, [sub.id]: next } }
        : null
    );
    if (localMode) {
      saveLocalDailyLog(fatihaModal.date, sub.id, next ? 1 : 0, next);
      loadRegister(yearMonth);
      return;
    }
    await fetch("/api/daily", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: fatihaModal.date,
        dikrItemId: sub.id,
        currentCount: next ? 1 : 0,
        isCompleted: next,
      }),
    });
    loadRegister(yearMonth);
  }

  function handleCellClick(date: string, itemNum: number) {
    if (!data) return;
    const item = data.mainItems.find((i) => i.itemNumber === itemNum);
    if (!item) return;
    const dayRow = data.rows.find((r) => r.date === date);
    const cell = dayRow?.cells[itemNum];

    if (itemNum === 1) {
      openFatihaForDate(date);
      return;
    }

    if (itemNum === 19) {
      setKhatamModal({
        date,
        item,
        surah: cell?.khatamSurah ?? "",
        ayah: cell?.khatamAyah ?? "",
        pageInput: cell?.currentCount ? String(cell.currentCount) : "",
        isCompleted: Boolean(cell?.isCompleted),
      });
      return;
    }

    if (item.type === "checkbox" && !item.allowCounter) {
      const nextDone = !(cell?.isCompleted ?? false);
      saveCell(date, item, nextDone ? 1 : 0, nextDone);
      return;
    }

    setTasbihTarget({
      date,
      item,
      count: cell?.currentCount ?? 0,
    });
  }

  const cols = Array.from({ length: 21 }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-bold text-emerald-950 dark:text-emerald-50 me-2">
            {t.monthlyRegister}
          </h1>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setYearMonth(shiftMonth(yearMonth, -1))}
              className="p-2 rounded-xl border border-[var(--card-border)] hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1.5 rounded-xl bg-[#faf8f3] dark:bg-[#071410] border border-[var(--card-border)] text-xs sm:text-sm font-bold tracking-wide text-emerald-900 dark:text-emerald-200">
              {formatMonthDisplay(yearMonth)}
            </span>

            <button
              type="button"
              onClick={() => setYearMonth(shiftMonth(yearMonth, 1))}
              className="p-2 rounded-xl border border-[var(--card-border)] hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <input
              type="month"
              value={yearMonth}
              onChange={(e) => e.target.value && setYearMonth(e.target.value)}
              className="px-2 py-1.5 rounded-xl border border-[var(--card-border)] bg-transparent text-xs font-medium"
            />
          </div>
        </div>

        {/* Export Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/reports/export?month=${yearMonth}&format=csv`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <Download className="w-3.5 h-3.5" />
            {t.exportCsv}
          </a>
          <a
            href={`/api/reports/export?month=${yearMonth}&format=pdf`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <FileText className="w-3.5 h-3.5" />
            {t.exportPdf}
          </a>
          <a
            href={`/api/reports/export?month=${yearMonth}&format=html`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition"
          >
            <Printer className="w-3.5 h-3.5" />
            {t.printReport}
          </a>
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

      {/* Register Data Table */}
      <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading register...
          </div>
        ) : data ? (
          <div className="overflow-x-auto">
            <table className="w-max min-w-full table-fixed border-collapse text-xs">
              <colgroup>
                <col className="w-[52px]" />
                {cols.map((n) => (
                  <col
                    key={n}
                    className={n === 18 ? "w-[96px]" : "w-[52px]"}
                  />
                ))}
              </colgroup>
              <thead>
                <tr className="bg-emerald-900 text-white">
                  <th
                    rowSpan={2}
                    className="sticky start-0 z-20 bg-emerald-950 px-2 py-2.5 text-center font-bold border-e border-emerald-800 align-middle"
                  >
                    {t.dateCol}
                  </th>
                  {cols.map((n) => {
                    const item = data.mainItems.find((i) => i.itemNumber === n);
                    const tooltip = [item?.titleAr, item?.titleMl]
                      .filter(Boolean)
                      .join(" — ");
                    return (
                      <th
                        key={n}
                        title={tooltip}
                        className="px-1 py-2 text-center font-bold border-e border-b border-emerald-800/70 select-none"
                      >
                        {n}
                      </th>
                    );
                  })}
                </tr>
                <tr className="bg-emerald-950/95 text-emerald-50">
                  {cols.map((n) => {
                    const item = data.mainItems.find((i) => i.itemNumber === n);
                    const label = item?.titleMl || item?.titleAr || "";
                    const isArOnly = !item?.titleMl && Boolean(item?.titleAr);
                    return (
                      <th
                        key={n}
                        title={label}
                        className="p-1.5 border-e border-b border-emerald-800/70 align-bottom text-center font-medium h-36 overflow-hidden"
                      >
                        <div className="h-32 flex items-center justify-center overflow-hidden">
                          <span
                            dir={isArOnly ? "rtl" : undefined}
                            style={{
                              writingMode: "vertical-rl",
                              transform: "rotate(180deg)",
                            }}
                            className={`text-[10px] leading-tight line-clamp-2 max-h-32 overflow-hidden text-ellipsis ${
                              isArOnly ? "font-ar text-[11px]" : "font-ml"
                            }`}
                          >
                            {label}
                          </span>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--card-border)]">
                {data.rows.map((row) => (
                  <tr
                    key={row.date}
                    className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20"
                  >
                    <td className="sticky start-0 z-10 bg-[#faf8f3] dark:bg-[#091a14] px-3 py-2 text-center font-bold text-slate-700 dark:text-emerald-200 border-e border-[var(--card-border)] tabular-nums">
                      {row.day}
                    </td>

                    {cols.map((n) => {
                      const cell = row.cells[n];
                      const display = cell?.display || "";
                      const done = cell?.isCompleted;
                      return (
                        <td
                          key={n}
                          onClick={() => handleCellClick(row.date, n)}
                          className={`px-1 py-1.5 text-center border-e border-[var(--card-border)] cursor-pointer transition select-none tabular-nums ${
                            done
                              ? "bg-emerald-50/80 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 font-bold"
                              : display
                                ? "bg-amber-50/80 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 font-semibold text-[11px]"
                                : "hover:bg-slate-100/70 dark:hover:bg-emerald-950/40 text-slate-400"
                          }`}
                        >
                          {display}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>

              <tfoot>
                <tr className="bg-slate-100 dark:bg-[#071410] font-bold border-t-2 border-emerald-800/30">
                  <td className="sticky start-0 z-10 bg-slate-200 dark:bg-[#091a14] px-3 py-2.5 text-center text-emerald-950 dark:text-emerald-100 border-e border-[var(--card-border)]">
                    {t.totalRow}
                  </td>
                  {cols.map((n) => (
                    <td
                      key={n}
                      className="px-1.5 py-2.5 text-center text-emerald-900 dark:text-emerald-300 border-e border-[var(--card-border)] tabular-nums"
                    >
                      {n === 18
                        ? data.salawatGrandTotal.toLocaleString("en-US")
                        : data.columnTickTotals[n] ?? 0}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        ) : null}
      </div>

      {/* Collapsible Legend (1-21) */}
      {data && (
        <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] overflow-hidden">
          <button
            type="button"
            onClick={() => setLegendOpen((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between text-sm font-semibold text-emerald-950 dark:text-emerald-100 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20"
          >
            <span>{t.legendToggle}</span>
            {legendOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {legendOpen && (
            <div className="p-4 border-t border-[var(--card-border)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {data.mainItems.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[#faf8f3] dark:bg-[#071410] border border-[var(--card-border)] flex items-start gap-2"
                >
                  <span className="w-6 h-6 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                    {item.itemNumber}
                  </span>
                  <div className="min-w-0">
                    {item.titleAr && (
                      <div dir="rtl" className="font-ar text-sm font-bold">
                        {item.titleAr}
                      </div>
                    )}
                    {item.titleMl && (
                      <div className="font-ml text-xs font-medium">
                        {item.titleMl}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tasbih Modal for Counter / #18 Cells */}
      <TasbihModal
        item={tasbihTarget?.item ?? null}
        initialCount={tasbihTarget?.count ?? 0}
        onClose={() => setTasbihTarget(null)}
        onSaveCount={(item, newCount, isCompleted) => {
          if (tasbihTarget) {
            saveCell(tasbihTarget.date, item, newCount, isCompleted);
          }
        }}
      />

      {/* Khatam (#19) Surah/Ayah, Page & Completion Modal */}
      {khatamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-emerald-900 text-white flex items-center justify-between">
              <div>
                <div className="font-ml font-bold text-base">
                  19. {khatamModal.item.titleMl}
                </div>
                <div className="text-xs text-emerald-200">
                  {khatamModal.date}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setKhatamModal(null)}
                className="p-1.5 rounded-full hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="grid grid-cols-[1fr_112px] gap-2">
                {/* Row 1: Surah + Ayah | Save Ayah */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <select
                    value={khatamModal.surah}
                    onChange={(e) => {
                      const sNum = e.target.value ? Number(e.target.value) : "";
                      setKhatamModal((prev) =>
                        prev
                          ? { ...prev, surah: sNum, ayah: sNum ? 1 : "" }
                          : null
                      );
                    }}
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-xs font-semibold"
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
                      typeof khatamModal.surah === "number"
                        ? khatamModal.surah
                        : null
                    );
                    return (
                      <select
                        disabled={!selectedS}
                        value={khatamModal.ayah}
                        onChange={(e) => {
                          const aNum = e.target.value
                            ? Number(e.target.value)
                            : "";
                          setKhatamModal((prev) =>
                            prev ? { ...prev, ayah: aNum } : null
                          );
                        }}
                        className="w-24 shrink-0 px-2 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-xs font-semibold tabular-nums disabled:opacity-50"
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
                  disabled={!khatamModal.surah}
                  onClick={async () => {
                    const sNum =
                      typeof khatamModal.surah === "number"
                        ? khatamModal.surah
                        : null;
                    const aNum =
                      typeof khatamModal.ayah === "number"
                        ? khatamModal.ayah
                        : sNum
                          ? 1
                          : null;
                    await saveCell(
                      khatamModal.date,
                      khatamModal.item,
                      0,
                      khatamModal.isCompleted,
                      { khatamSurah: sNum, khatamAyah: aNum }
                    );
                    setKhatamModal(null);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold disabled:opacity-45"
                >
                  {t.saveAyah}
                </button>

                {/* Row 2: Page Number | Save Page */}
                <input
                  type="number"
                  min={0}
                  value={khatamModal.pageInput}
                  onChange={(e) =>
                    setKhatamModal((prev) =>
                      prev ? { ...prev, pageInput: e.target.value } : null
                    )
                  }
                  placeholder={t.pageNumber}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-xs font-semibold tabular-nums"
                />

                <button
                  type="button"
                  onClick={async () => {
                    const parsed = parseInt(khatamModal.pageInput, 10);
                    if (!Number.isNaN(parsed) && parsed >= 0) {
                      await saveCell(
                        khatamModal.date,
                        khatamModal.item,
                        parsed,
                        khatamModal.isCompleted,
                        { khatamSurah: null, khatamAyah: null }
                      );
                      setKhatamModal(null);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200 text-xs font-semibold"
                >
                  {t.savePage}
                </button>

                {/* Row 3: Khatam Complete | Clear */}
                <button
                  type="button"
                  onClick={async () => {
                    const parsed = parseInt(khatamModal.pageInput, 10) || 0;
                    await saveCell(
                      khatamModal.date,
                      khatamModal.item,
                      parsed,
                      !khatamModal.isCompleted
                    );
                    setKhatamModal(null);
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition ${
                    khatamModal.isCompleted
                      ? "bg-emerald-700 text-white"
                      : "border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-emerald-800 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
                  }`}
                >
                  {khatamModal.isCompleted ? `${t.completed} ✓` : t.khatamComplete}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await saveCell(
                      khatamModal.date,
                      khatamModal.item,
                      0,
                      false,
                      { khatamSurah: null, khatamAyah: null }
                    );
                    setKhatamModal(null);
                  }}
                  className="w-full py-2.5 rounded-xl border border-red-300/70 dark:border-red-800/60 bg-red-50/60 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition"
                >
                  {t.clear}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline 21-Fatiha Checklist Modal for Column #1 */}
      {fatihaModal && data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-emerald-900 text-white flex items-center justify-between">
              <div>
                <div className="font-ml font-bold text-base">
                  1. ഫാത്തിഹ ({fatihaModal.date})
                </div>
                <div className="text-xs text-emerald-200">
                  {
                    Object.values(fatihaModal.subLogs).filter(Boolean).length
                  }{" "}
                  / 21
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFatihaModal(null)}
                className="p-1.5 rounded-full hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto divide-y divide-[var(--card-border)]">
              {data.subItems.map((sub) => {
                const done = Boolean(fatihaModal.subLogs[sub.id]);
                return (
                  <div
                    key={sub.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="text-xs font-bold text-slate-400 pt-0.5 shrink-0">
                        1.{sub.subOrder}
                      </span>
                      <span className="font-ml text-sm">{sub.titleMl}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFatihaSubInModal(sub)}
                      className={`shrink-0 px-3.5 py-1 rounded-xl font-ml text-xs font-bold transition ${
                        done
                          ? "bg-emerald-700 text-white"
                          : "border border-emerald-700/40 text-emerald-800 dark:text-emerald-300"
                      }`}
                    >
                      {done ? t.recitedDone : t.recitedBtn}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
