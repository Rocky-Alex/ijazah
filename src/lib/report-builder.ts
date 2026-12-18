import { and, asc, gte, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { dailyLogs, dikrItems, DikrItemRow } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";

export interface RegisterCell {
  itemNumber: number;
  dikrItemId: number;
  currentCount: number;
  isCompleted: boolean;
  khatamSurah?: number | null;
  khatamAyah?: number | null;
  /** For #1: "X/21" when partial, "✓" when 21/21. For #18: formatted number. For #19: "S:A", "P.X", or "✓" */
  display: string;
}

export interface RegisterDayRow {
  day: number;
  date: string; // YYYY-MM-DD
  cells: Record<number, RegisterCell>; // keyed by itemNumber 1..21
  completedCount: number; // how many of 1..21 are completed on this day
}

export interface ItemBreakdownStat {
  itemNumber: number;
  dikrItemId: number;
  titleMl: string;
  titleAr: string | null;
  type: string;
  targetCount: number | null;
  completedDays: number;
  totalDays: number;
  totalCount: number;
  completionRate: number;
}

export interface MonthlyRegisterData {
  yearMonth: string; // YYYY-MM
  year: number;
  month: number; // 1..12
  daysInMonth: number;
  mainItems: DikrItemRow[];
  subItems: DikrItemRow[];
  rows: RegisterDayRow[];
  columnTickTotals: Record<number, number>; // 1..21 -> number of days completed
  salawatGrandTotal: number;
  astaghfirullahGrandTotal: number;
  totalTicks: number;
  overallCompletionPct: number;
  currentStreak: number;
  bestStreak: number;
  itemBreakdown: ItemBreakdownStat[];
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const date = new Date(y, m - 1, 1);
  return date
    .toLocaleDateString("en-US", { month: "long", year: "numeric" })
    .toUpperCase();
}

export async function getMonthlyRegisterData(
  yearMonth: string
): Promise<MonthlyRegisterData> {
  await ensureSeeded();
  const db = getDb();

  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const daysInMonth = getDaysInMonth(year, month);

  const startDate = `${yearMonth}-01`;
  const endDate = `${yearMonth}-${String(daysInMonth).padStart(2, "0")}`;

  const allItems = await db
    .select()
    .from(dikrItems)
    .orderBy(asc(dikrItems.itemNumber), asc(dikrItems.subOrder));

  const mainItems = allItems
    .filter((i) => i.itemNumber !== null && i.parentId === null)
    .sort((a, b) => (a.itemNumber ?? 0) - (b.itemNumber ?? 0));

  const parent1 = mainItems.find((i) => i.itemNumber === 1);
  const subItems = allItems
    .filter((i) => i.parentId === parent1?.id)
    .sort((a, b) => (a.subOrder ?? 0) - (b.subOrder ?? 0));

  const monthLogs = await db
    .select()
    .from(dailyLogs)
    .where(and(gte(dailyLogs.logDate, startDate), lte(dailyLogs.logDate, endDate)));

  // Index logs by `${logDate}:${dikrItemId}`
  const logMap = new Map<string, (typeof monthLogs)[number]>();
  for (const log of monthLogs) {
    logMap.set(`${log.logDate}:${log.dikrItemId}`, log);
  }

  const columnTickTotals: Record<number, number> = {};
  const columnCountTotals: Record<number, number> = {};
  for (let n = 1; n <= 21; n++) {
    columnTickTotals[n] = 0;
    columnCountTotals[n] = 0;
  }

  let salawatGrandTotal = 0;
  let astaghfirullahGrandTotal = 0;
  let totalTicks = 0;

  const rows: RegisterDayRow[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${yearMonth}-${String(day).padStart(2, "0")}`;
    const cells: Record<number, RegisterCell> = {};
    let dayCompletedCount = 0;

    for (const item of mainItems) {
      const num = item.itemNumber!;
      if (num === 1) {
        // Count how many of the 21 sub-items are completed on this date
        let subDone = 0;
        for (const sub of subItems) {
          const sLog = logMap.get(`${date}:${sub.id}`);
          if (sLog?.isCompleted) subDone++;
        }
        const isCompleted = subDone === 21;
        if (isCompleted) {
          columnTickTotals[1]++;
          totalTicks++;
          dayCompletedCount++;
        }
        columnCountTotals[1] += subDone;

        cells[1] = {
          itemNumber: 1,
          dikrItemId: item.id,
          currentCount: subDone,
          isCompleted,
          display: isCompleted ? "✓" : subDone > 0 ? `${subDone}/21` : "",
        };
      } else if (num === 18) {
        const log = logMap.get(`${date}:${item.id}`);
        const count = log?.currentCount ?? 0;
        const isCompleted = count > 0 || Boolean(log?.isCompleted);
        if (isCompleted) {
          columnTickTotals[18]++;
          totalTicks++;
          dayCompletedCount++;
        }
        salawatGrandTotal += count;
        columnCountTotals[18] += count;

        cells[18] = {
          itemNumber: 18,
          dikrItemId: item.id,
          currentCount: count,
          isCompleted,
          display: count > 0 ? count.toLocaleString("en-US") : "",
        };
      } else {
        const log = logMap.get(`${date}:${item.id}`);
        const count = log?.currentCount ?? 0;
        const isCompleted = Boolean(log?.isCompleted);
        if (isCompleted) {
          columnTickTotals[num]++;
          totalTicks++;
          dayCompletedCount++;
        }
        if (num === 17) {
          astaghfirullahGrandTotal += count;
        }
        columnCountTotals[num] += count;

        let display = "";
        const kSurah = num === 19 ? (log?.khatamSurah ?? null) : null;
        const kAyah = num === 19 ? (log?.khatamAyah ?? null) : null;

        if (isCompleted) {
          display = "✓";
        } else if (num === 19) {
          const parts: string[] = [];
          if (kSurah && kAyah) parts.push(`${kSurah}:${kAyah}`);
          if (count > 0) parts.push(`P.${count}`);
          display = parts.join(" ");
        } else if (count > 0) {
          display = item.targetCount
            ? `${count}/${item.targetCount}`
            : `${count}`;
        }

        cells[num] = {
          itemNumber: num,
          dikrItemId: item.id,
          currentCount: count,
          isCompleted,
          ...(num === 19 ? { khatamSurah: kSurah, khatamAyah: kAyah } : {}),
          display,
        };
      }
    }

    rows.push({
      day,
      date,
      cells,
      completedCount: dayCompletedCount,
    });
  }

  // Compute streaks across all logs up to today
  const allCompletedDates = await computeDailyStreaks(mainItems, subItems);

  const possibleTicks = daysInMonth * 21;
  const overallCompletionPct =
    possibleTicks > 0 ? Math.round((totalTicks / possibleTicks) * 1000) / 10 : 0;

  const itemBreakdown: ItemBreakdownStat[] = mainItems.map((item) => {
    const num = item.itemNumber!;
    const completedDays = columnTickTotals[num] ?? 0;
    return {
      itemNumber: num,
      dikrItemId: item.id,
      titleMl: item.titleMl,
      titleAr: item.titleAr,
      type: item.type,
      targetCount: item.targetCount,
      completedDays,
      totalDays: daysInMonth,
      totalCount: columnCountTotals[num] ?? 0,
      completionRate: Math.round((completedDays / daysInMonth) * 100),
    };
  });

  return {
    yearMonth,
    year,
    month,
    daysInMonth,
    mainItems,
    subItems,
    rows,
    columnTickTotals,
    salawatGrandTotal,
    astaghfirullahGrandTotal,
    totalTicks,
    overallCompletionPct,
    currentStreak: allCompletedDates.currentStreak,
    bestStreak: allCompletedDates.bestStreak,
    itemBreakdown,
  };
}

async function computeDailyStreaks(
  mainItems: DikrItemRow[],
  subItems: DikrItemRow[]
): Promise<{ currentStreak: number; bestStreak: number }> {
  const db = getDb();
  const logs = await db.select().from(dailyLogs);

  const subIds = new Set(subItems.map((s) => s.id));
  const mainIds = new Set(mainItems.map((m) => m.id));

  // A day counts toward the streak if at least 1 main item (or all 21 Fatihas) was completed
  const activeDates = new Set<string>();
  const fatihaCountByDate = new Map<string, number>();

  for (const log of logs) {
    if (!log.isCompleted && log.currentCount <= 0) continue;
    if (subIds.has(log.dikrItemId) && log.isCompleted) {
      fatihaCountByDate.set(
        log.logDate,
        (fatihaCountByDate.get(log.logDate) ?? 0) + 1
      );
      activeDates.add(log.logDate);
    } else if (mainIds.has(log.dikrItemId)) {
      if (log.isCompleted || log.currentCount > 0) {
        activeDates.add(log.logDate);
      }
    }
  }

  if (activeDates.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const sorted = Array.from(activeDates).sort();
  let bestStreak = 1;
  let running = 1;

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + "T00:00:00Z");
    const curr = new Date(sorted[i] + "T00:00:00Z");
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  // Current streak: check backwards from today (or yesterday)
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const yesterday = new Date(today.getTime() - 86400000);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  let currentStreak = 0;
  let cursor: Date | null = null;
  if (activeDates.has(todayStr)) {
    cursor = new Date(todayStr + "T00:00:00Z");
  } else if (activeDates.has(yesterdayStr)) {
    cursor = new Date(yesterdayStr + "T00:00:00Z");
  }

  while (cursor) {
    const key = cursor.toISOString().slice(0, 10);
    if (activeDates.has(key)) {
      currentStreak++;
      cursor = new Date(cursor.getTime() - 86400000);
    } else {
      break;
    }
  }

  return { currentStreak, bestStreak };
}

export function buildMonthlyReportCsv(data: MonthlyRegisterData): string {
  const header = [
    "Date",
    ...Array.from({ length: 21 }, (_, i) => `#${i + 1}`),
  ];
  const lines: string[] = [header.join(",")];

  for (const row of data.rows) {
    const cols: string[] = [row.date];
    for (let n = 1; n <= 21; n++) {
      const val = row.cells[n]?.display ?? "";
      cols.push(val.includes(",") ? `"${val}"` : val);
    }
    lines.push(cols.join(","));
  }

  // Totals row
  const totals: string[] = ["TOTAL"];
  for (let n = 1; n <= 21; n++) {
    if (n === 18) {
      totals.push(`"${data.salawatGrandTotal.toLocaleString("en-US")}"`);
    } else {
      totals.push(String(data.columnTickTotals[n] ?? 0));
    }
  }
  lines.push(totals.join(","));

  return "\uFEFF" + lines.join("\n");
}

export function buildMonthlyReportHtml(data: MonthlyRegisterData): string {
  const monthLabel = formatMonthLabel(data.yearMonth);
  const cols = Array.from({ length: 21 }, (_, i) => i + 1);

  const headerCells = cols
    .map(
      (n) =>
        `<th style="border:1px solid #cbd5e1;padding:5px 2px;font-size:10px;background:#064e3b;color:#fff;width:${
          n === 18 ? "68px" : "34px"
        };">${n}</th>`
    )
    .join("");

  const subHeaderCells = cols
    .map((n) => {
      const item = data.mainItems.find((i) => i.itemNumber === n);
      const label = item?.titleMl || item?.titleAr || "";
      return `<th style="border:1px solid #cbd5e1;padding:4px 2px;font-size:9px;background:#022c22;color:#ecfdf5;height:110px;vertical-align:bottom;overflow:hidden;"><div style="writing-mode:vertical-rl;transform:rotate(180deg);max-height:104px;overflow:hidden;margin:0 auto;">${label}</div></th>`;
    })
    .join("");

  const bodyRows = data.rows
    .map((row) => {
      const tds = cols
        .map((n) => {
          const cell = row.cells[n];
          const val = cell?.display || "";
          const bg = cell?.isCompleted
            ? "#ecfdf5"
            : val
              ? "#fefce8"
              : "#ffffff";
          const color = cell?.isCompleted ? "#065f46" : "#92400e";
          return `<td style="border:1px solid #e2e8f0;padding:4px 3px;text-align:center;font-size:11px;background:${bg};color:${color};font-weight:${
            cell?.isCompleted ? "700" : "500"
          };">${val}</td>`;
        })
        .join("");

      return `<tr>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;font-weight:700;font-size:11px;background:#f8fafc;color:#0f172a;text-align:center;">${row.day}</td>
        ${tds}
      </tr>`;
    })
    .join("");

  const footerCells = cols
    .map((n) => {
      const val =
        n === 18
          ? data.salawatGrandTotal.toLocaleString("en-US")
          : String(data.columnTickTotals[n] ?? 0);
      return `<td style="border:1px solid #cbd5e1;padding:6px 4px;text-align:center;font-size:11px;font-weight:700;background:#f1f5f9;color:#064e3b;">${val}</td>`;
    })
    .join("");

  const legendRows = data.mainItems
    .map(
      (item) => `<tr>
        <td style="border:1px solid #e2e8f0;padding:4px 8px;font-weight:600;width:40px;text-align:center;">${item.itemNumber}</td>
        <td style="border:1px solid #e2e8f0;padding:4px 8px;">${
          item.titleAr ? `<div dir="rtl" style="font-size:14px;">${item.titleAr}</div>` : ""
        }${item.titleMl ? `<div style="font-size:12px;">${item.titleMl}</div>` : ""}</td>
        <td style="border:1px solid #e2e8f0;padding:4px 8px;text-align:center;">${
          data.columnTickTotals[item.itemNumber!] ?? 0
        } / ${data.daysInMonth}</td>
      </tr>`
    )
    .join("");

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://ijazah-eight.vercel.app"
  ).replace(/\/$/, "");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Ijazah Monthly Report - ${monthLabel}</title>
</head>
<body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#14221d;background:#faf8f3;margin:0;padding:24px;">
  <div style="max-width:1180px;margin:0 auto;background:#ffffff;border:1px solid #e5e0d4;border-radius:16px;box-shadow:0 8px 24px rgba(6,78,59,0.08);">
    <div style="background:#064e3b;background-image:linear-gradient(135deg,#064e3b 0%,#022c22 100%);padding:18px 24px;border-bottom:3px solid #d4af37;border-radius:15px 15px 0 0;display:flex;align-items:center;gap:14px;">
      <img src="${appUrl}/icons/logo.png" alt="Ijazah" width="44" height="44" style="border-radius:10px;border:2px solid rgba(212,175,55,0.65);display:block;" />
      <div>
        <h1 style="margin:0;color:#ffffff;font-size:20px;">Ijazah — Monthly Dikr Register</h1>
        <p style="margin:3px 0 0;color:#a7f3d0;font-size:13px;">Period: <strong style="color:#ffffff;">${monthLabel}</strong></p>
      </div>
    </div>
    <div style="padding:20px 24px;">

    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <tr>
        <td style="padding:10px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:6px;text-align:center;">
          <div style="font-size:11px;color:#047857;text-transform:uppercase;">Total Ticks (✓)</div>
          <div style="font-size:20px;font-weight:700;color:#064e3b;">${data.totalTicks}</div>
        </td>
        <td style="padding:10px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:6px;text-align:center;">
          <div style="font-size:11px;color:#047857;text-transform:uppercase;">Completion</div>
          <div style="font-size:20px;font-weight:700;color:#064e3b;">${data.overallCompletionPct}%</div>
        </td>
        <td style="padding:10px;background:#fffbeb;border:1px solid #fde68a;border-radius:6px;text-align:center;">
          <div style="font-size:11px;color:#b45309;text-transform:uppercase;">Salawat (#18) Total</div>
          <div style="font-size:20px;font-weight:700;color:#92400e;">${data.salawatGrandTotal.toLocaleString("en-US")}</div>
        </td>
        <td style="padding:10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;text-align:center;">
          <div style="font-size:11px;color:#475569;text-transform:uppercase;">Astaghfirullah (#17)</div>
          <div style="font-size:20px;font-weight:700;color:#0f172a;">${data.astaghfirullahGrandTotal.toLocaleString("en-US")}</div>
        </td>
      </tr>
    </table>

    <div style="width:100%;overflow-x:auto;margin-bottom:24px;">
    <table style="width:100%;min-width:780px;table-layout:fixed;border-collapse:collapse;">
      <thead>
        <tr>
          <th rowspan="2" style="border:1px solid #cbd5e1;padding:5px 2px;font-size:10px;background:#064e3b;color:#fff;width:36px;">Date</th>
          ${headerCells}
        </tr>
        <tr>
          ${subHeaderCells}
        </tr>
      </thead>
      <tbody>
        ${bodyRows}
      </tbody>
      <tfoot>
        <tr>
          <td style="border:1px solid #cbd5e1;padding:5px 2px;font-weight:700;font-size:10px;background:#f1f5f9;color:#064e3b;text-align:center;">Total</td>
          ${footerCells}
        </tr>
      </tfoot>
    </table>
    </div>

    <h3 style="color:#064e3b;font-size:15px;margin-bottom:8px;">Item-by-Item Summary (1–21)</h3>
    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <thead>
        <tr>
          <th style="border:1px solid #cbd5e1;padding:6px 8px;background:#f8fafc;">#</th>
          <th style="border:1px solid #cbd5e1;padding:6px 8px;background:#f8fafc;text-align:left;">Dikr / Salawat / Surah</th>
          <th style="border:1px solid #cbd5e1;padding:6px 8px;background:#f8fafc;">Completed Days</th>
        </tr>
      </thead>
      <tbody>
        ${legendRows}
      </tbody>
    </table>
    </div>
  </div>
</body>
</html>`;
}
