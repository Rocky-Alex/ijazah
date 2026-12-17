import type { DikrItemRow } from "@/db/schema";
import { FATIHA_SUB_ITEMS, MAIN_DIKR_ITEMS } from "./dikr-data";
import type {
  ItemBreakdownStat,
  MonthlyRegisterData,
  RegisterCell,
  RegisterDayRow,
} from "./report-builder";

const STORAGE_KEY = "ijazah-local-daily-logs-v1";

export interface LocalLogEntry {
  currentCount: number;
  isCompleted: boolean;
  khatamSurah?: number | null;
  khatamAyah?: number | null;
  updatedAt: string;
}

// Deterministic items matching dikr_items schema
export function getStaticDikrItems(): {
  mainItems: DikrItemRow[];
  subItems: DikrItemRow[];
} {
  const mainItems: DikrItemRow[] = MAIN_DIKR_ITEMS.map((item) => ({
    id: item.itemNumber,
    itemNumber: item.itemNumber,
    parentId: null,
    subOrder: null,
    titleMl: item.titleMl,
    titleAr: item.titleAr,
    type: item.type,
    targetCount: item.targetCount,
    allowCounter: Boolean(item.allowCounter),
  }));

  const subItems: DikrItemRow[] = FATIHA_SUB_ITEMS.map((sub) => ({
    id: 100 + sub.subOrder,
    itemNumber: null,
    parentId: 1,
    subOrder: sub.subOrder,
    titleMl: sub.titleMl,
    titleAr: null,
    type: "checkbox",
    targetCount: 1,
    allowCounter: false,
  }));

  return { mainItems, subItems };
}

function readAllLocalLogs(): Record<string, Record<number, LocalLogEntry>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAllLocalLogs(
  all: Record<string, Record<number, LocalLogEntry>>
): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalDailyLogs(
  date: string
): Record<number, LocalLogEntry> {
  const all = readAllLocalLogs();
  return all[date] ?? {};
}

export function getLocalKhatamCarriedState(date: string): {
  page: number | null;
  surah: number | null;
  ayah: number | null;
} {
  const all = readAllLocalLogs();
  const prevDates = Object.keys(all)
    .filter((d) => d < date)
    .sort()
    .reverse();

  for (const d of prevDates) {
    const entry = all[d]?.[19];
    if (entry) {
      if (entry.isCompleted) return { page: null, surah: null, ayah: null };
      if (entry.currentCount > 0 || entry.khatamSurah) {
        return {
          page: entry.currentCount > 0 ? entry.currentCount : null,
          surah: entry.khatamSurah ?? null,
          ayah: entry.khatamAyah ?? null,
        };
      }
    }
  }
  return { page: null, surah: null, ayah: null };
}

export function saveLocalDailyLog(
  date: string,
  dikrItemId: number,
  currentCount: number,
  isCompleted: boolean,
  khatamSurah?: number | null,
  khatamAyah?: number | null
): { fatihaCompletedCount?: number } {
  const all = readAllLocalLogs();
  const dayLogs = { ...(all[date] ?? {}) };
  const now = new Date().toISOString();
  const prevEntry = dayLogs[dikrItemId];

  dayLogs[dikrItemId] = {
    currentCount: Math.max(0, currentCount),
    isCompleted,
    khatamSurah:
      khatamSurah !== undefined ? khatamSurah : prevEntry?.khatamSurah ?? null,
    khatamAyah:
      khatamAyah !== undefined ? khatamAyah : prevEntry?.khatamAyah ?? null,
    updatedAt: now,
  };

  let fatihaCompletedCount: number | undefined;
  if (dikrItemId >= 101 && dikrItemId <= 121) {
    let done = 0;
    for (let id = 101; id <= 121; id++) {
      if (dayLogs[id]?.isCompleted) done++;
    }
    fatihaCompletedCount = done;
    dayLogs[1] = {
      currentCount: done,
      isCompleted: done === 21,
      updatedAt: now,
    };
  }

  all[date] = dayLogs;
  writeAllLocalLogs(all);
  return { fatihaCompletedCount };
}

export function buildLocalMonthlyRegisterData(
  yearMonth: string
): MonthlyRegisterData {
  const { mainItems, subItems } = getStaticDikrItems();
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const daysInMonth = new Date(year, month, 0).getDate();

  const allLogs = readAllLocalLogs();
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
    const dayLogs = allLogs[date] ?? {};
    const cells: Record<number, RegisterCell> = {};
    let dayCompletedCount = 0;

    for (const item of mainItems) {
      const num = item.itemNumber!;
      if (num === 1) {
        let subDone = 0;
        for (const sub of subItems) {
          if (dayLogs[sub.id]?.isCompleted) subDone++;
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
        const log = dayLogs[item.id];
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
        const log = dayLogs[item.id];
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

  // Compute streaks from local logs
  const activeDates = Object.keys(allLogs)
    .filter((d) =>
      Object.values(allLogs[d]).some(
        (l) => l.isCompleted || l.currentCount > 0
      )
    )
    .sort();

  let bestStreak = activeDates.length > 0 ? 1 : 0;
  let running = 1;
  for (let i = 1; i < activeDates.length; i++) {
    const prev = new Date(activeDates[i - 1] + "T00:00:00Z");
    const curr = new Date(activeDates[i] + "T00:00:00Z");
    const diff = Math.round(
      (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff === 1) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  const activeSet = new Set(activeDates);
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const yesterdayStr = new Date(today.getTime() - 86400000)
    .toISOString()
    .slice(0, 10);
  let currentStreak = 0;
  let cursor: Date | null = activeSet.has(todayStr)
    ? new Date(todayStr + "T00:00:00Z")
    : activeSet.has(yesterdayStr)
      ? new Date(yesterdayStr + "T00:00:00Z")
      : null;

  while (cursor) {
    const key = cursor.toISOString().slice(0, 10);
    if (activeSet.has(key)) {
      currentStreak++;
      cursor = new Date(cursor.getTime() - 86400000);
    } else {
      break;
    }
  }

  const possibleTicks = daysInMonth * 21;
  const overallCompletionPct =
    possibleTicks > 0
      ? Math.round((totalTicks / possibleTicks) * 1000) / 10
      : 0;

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
    currentStreak,
    bestStreak,
    itemBreakdown,
  };
}
