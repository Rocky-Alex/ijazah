"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  CheckCircle2,
  Flame,
  Trophy,
  Sparkles,
  Download,
  FileText,
  Printer,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { useApp } from "./AppProvider";
import type { MonthlyRegisterData } from "@/lib/report-builder";
import { buildLocalMonthlyRegisterData } from "@/lib/local-store";

function getCurrentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function AnalyticsDashboard() {
  const { t } = useApp();
  const [yearMonth, setYearMonth] = useState("");
  const [data, setData] = useState<MonthlyRegisterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [localMode, setLocalMode] = useState(false);

  useEffect(() => {
    setYearMonth(getCurrentYearMonth());
  }, []);

  const loadAnalytics = useCallback(async (ym: string) => {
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
    loadAnalytics(yearMonth);
  }, [yearMonth, loadAnalytics]);

  const chartData =
    data?.itemBreakdown.map((item) => ({
      name: `#${item.itemNumber}`,
      days: item.completedDays,
      rate: item.completionRate,
    })) ?? [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-bold text-emerald-950 dark:text-emerald-50 me-2">
            {t.analyticsTitle}
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setYearMonth(shiftMonth(yearMonth, -1))}
              className="p-2 rounded-xl border border-[var(--card-border)] hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={yearMonth}
              onChange={(e) => e.target.value && setYearMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-semibold"
            />
            <button
              type="button"
              onClick={() => setYearMonth(shiftMonth(yearMonth, 1))}
              className="p-2 rounded-xl border border-[var(--card-border)] hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/reports/export?month=${yearMonth}&format=csv`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            {t.exportCsv}
          </a>
          <a
            href={`/api/reports/export?month=${yearMonth}&format=pdf`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold"
          >
            <FileText className="w-3.5 h-3.5" />
            {t.exportPdf}
          </a>
          <a
            href={`/api/reports/export?month=${yearMonth}&format=html`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold"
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

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-white/60 dark:bg-[#0c211a]/60 animate-pulse"
            />
          ))}
        </div>
      ) : data ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-300/70">
                <span>{t.totalTicks}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-950 dark:text-emerald-50 tabular-nums">
                {data.totalTicks.toLocaleString("en-US")}
              </div>
              <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {t.monthlyCompletion}: {data.overallCompletionPct}%
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-300/70">
                <span>{t.currentStreak}</span>
                <Flame className="w-4 h-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-950 dark:text-emerald-50 tabular-nums">
                {data.currentStreak} {t.days}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-emerald-300/70 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                {t.bestStreak}: {data.bestStreak} {t.days}
              </div>
            </div>

            <div className="col-span-2 lg:col-span-1 rounded-2xl border border-[var(--card-border)] bg-gradient-to-br from-emerald-900 to-emerald-950 text-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs text-emerald-200">
                <span>{t.salawatTotal}</span>
                <Sparkles className="w-4 h-4 text-[#f5e6b3]" />
              </div>
              <div className="mt-2 text-2xl font-extrabold tabular-nums">
                {data.salawatGrandTotal.toLocaleString("en-US")}
              </div>
              <div className="mt-1 text-xs text-emerald-200/90 tabular-nums">
                {t.astaghfirullahTotal}:{" "}
                {data.astaghfirullahGrandTotal.toLocaleString("en-US")}
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-4 sm:p-5 shadow-sm">
            <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-50 mb-4">
              {t.completionChart} ({data.daysInMonth} {t.days})
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, data.daysInMonth]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="days" fill="#047857" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Item-by-Item Breakdown */}
          <div className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] shadow-sm overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--card-border)] font-bold text-sm text-emerald-950 dark:text-emerald-50">
              {t.itemBreakdown}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#071410] text-xs text-slate-500 dark:text-emerald-300/70">
                    <th className="px-4 py-2.5 text-start">#</th>
                    <th className="px-4 py-2.5 text-start">Dikr / Salawat</th>
                    <th className="px-4 py-2.5 text-center">{t.completed}</th>
                    <th className="px-4 py-2.5 text-end">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--card-border)]">
                  {data.itemBreakdown.map((item) => (
                    <tr key={item.dikrItemId}>
                      <td className="px-4 py-2.5 font-bold text-emerald-800 dark:text-emerald-300">
                        {item.itemNumber}
                      </td>
                      <td className="px-4 py-2.5">
                        {item.titleAr && (
                          <div dir="rtl" className="font-ar text-base font-bold">
                            {item.titleAr}
                          </div>
                        )}
                        {item.titleMl && (
                          <div className="font-ml text-xs sm:text-sm">
                            {item.titleMl}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-center font-semibold tabular-nums">
                        {item.completedDays} / {item.totalDays}
                        {item.itemNumber === 18 && item.totalCount > 0 && (
                          <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                            ({item.totalCount.toLocaleString("en-US")})
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-end font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                        {item.completionRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
