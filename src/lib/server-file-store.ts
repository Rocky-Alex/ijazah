import fs from "fs";
import os from "os";
import path from "path";
import type { DikrItemRow } from "@/db/schema";
import { FATIHA_SUB_ITEMS, MAIN_DIKR_ITEMS } from "./dikr-data";
import type {
  ItemBreakdownStat,
  MonthlyRegisterData,
  RegisterCell,
  RegisterDayRow,
} from "./report-builder";

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "ijazah-data")
  : path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "ijazah-store.json");

export interface FileDailyLogEntry {
  currentCount: number;
  isCompleted: boolean;
  khatamSurah?: number | null;
  khatamAyah?: number | null;
  updatedAt: string;
}

export interface FileSettings {
  id: number;
  uiLanguage: "en" | "ml" | "ar";
  pinHash: string | null;
  recipientEmail: string;
  ccEmails: string;
  emailProvider: "resend" | "smtp";
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassEncrypted: string | null;
  autoSendMonthly: boolean;
  autoSendDay: number;
  updatedAt: string;
}

interface StoreData {
  logs: Record<string, Record<number, FileDailyLogEntry>>;
  settings: FileSettings;
}

const DEFAULT_SETTINGS: FileSettings = {
  id: 1,
  uiLanguage: "en",
  pinHash: null,
  recipientEmail: "",
  ccEmails: "",
  emailProvider: "resend",
  smtpHost: "",
  smtpPort: 587,
  smtpUser: "",
  smtpPassEncrypted: null,
  autoSendMonthly: false,
  autoSendDay: 1,
  updatedAt: new Date().toISOString(),
};

function readStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { logs: {}, settings: { ...DEFAULT_SETTINGS } };
    }
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      logs: parsed.logs ?? {},
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return { logs: {}, settings: { ...DEFAULT_SETTINGS } };
  }
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export function getStaticItems(): {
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

export function getFileDailyData(date: string) {
  const store = readStore();
  const { mainItems, subItems } = getStaticItems();
  const logsByItemId = store.logs[date] ?? {};

  const fatihaCompletedCount = subItems.filter(
    (s) => logsByItemId[s.id]?.isCompleted
  ).length;

  let khatamCarriedPage: number | null = null;
  let khatamCarriedSurah: number | null = null;
  let khatamCarriedAyah: number | null = null;

  const prevDates = Object.keys(store.logs)
    .filter((d) => d < date)
    .sort()
    .reverse();

  for (const d of prevDates) {
    const entry = store.logs[d]?.[19];
    if (entry) {
      if (!entry.isCompleted) {
        if (entry.currentCount > 0) khatamCarriedPage = entry.currentCount;
        if (entry.khatamSurah) {
          khatamCarriedSurah = entry.khatamSurah;
          khatamCarriedAyah = entry.khatamAyah ?? 1;
        }
      }
      break;
    }
  }

  return {
    date,
    mainItems,
    subItems,
    logsByItemId,
    fatihaCompletedCount,
    fatihaTotal: subItems.length,
    khatamCarriedPage,
    khatamCarriedSurah,
    khatamCarriedAyah,
  };
}

export function upsertFileDailyLog(params: {
  date: string;
  dikrItemId: number;
  currentCount?: number;
  isCompleted?: boolean;
  khatamSurah?: number | null;
  khatamAyah?: number | null;
}) {
  const { mainItems, subItems } = getStaticItems();
  const item =
    mainItems.find((i) => i.id === params.dikrItemId) ||
    subItems.find((s) => s.id === params.dikrItemId);

  if (!item) return null;

  const store = readStore();
  const dayLogs = { ...(store.logs[params.date] ?? {}) };
  const prev = dayLogs[params.dikrItemId];
  const now = new Date().toISOString();

  let nextCount = params.currentCount ?? prev?.currentCount ?? 0;
  let nextCompleted = Boolean(params.isCompleted);

  if (item.itemNumber === 19) {
    nextCompleted = Boolean(params.isCompleted);
    if (params.currentCount === undefined) {
      nextCount = prev?.currentCount ?? 0;
    }
  } else if (item.type === "counter" && item.targetCount) {
    nextCompleted = nextCount >= item.targetCount || Boolean(params.isCompleted);
  } else if (item.type === "numeric_total") {
    nextCompleted = nextCount > 0;
  } else if (item.type === "checkbox") {
    if (params.isCompleted !== undefined) {
      nextCompleted = params.isCompleted;
      if (params.currentCount === undefined) {
        nextCount = nextCompleted ? 1 : 0;
      }
    } else {
      nextCompleted = nextCount > 0;
    }
  }

  dayLogs[params.dikrItemId] = {
    currentCount: Math.max(0, nextCount),
    isCompleted: nextCompleted,
    khatamSurah:
      params.khatamSurah !== undefined
        ? params.khatamSurah
        : prev?.khatamSurah ?? null,
    khatamAyah:
      params.khatamAyah !== undefined
        ? params.khatamAyah
        : prev?.khatamAyah ?? null,
    updatedAt: now,
  };

  let fatihaCompletedCount: number | undefined;
  if (item.parentId === 1) {
    let done = 0;
    for (const sub of subItems) {
      if (dayLogs[sub.id]?.isCompleted) done++;
    }
    fatihaCompletedCount = done;
    dayLogs[1] = {
      currentCount: done,
      isCompleted: done === subItems.length,
      updatedAt: now,
    };
  }

  store.logs[params.date] = dayLogs;
  writeStore(store);

  return {
    ok: true,
    dikrItemId: params.dikrItemId,
    currentCount: Math.max(0, nextCount),
    isCompleted: nextCompleted,
    fatihaCompletedCount,
  };
}

export function setAllFileFatiha(date: string, isCompleted: boolean) {
  const { subItems } = getStaticItems();
  const store = readStore();
  const dayLogs = { ...(store.logs[date] ?? {}) };
  const now = new Date().toISOString();

  for (const sub of subItems) {
    dayLogs[sub.id] = {
      currentCount: isCompleted ? 1 : 0,
      isCompleted,
      updatedAt: now,
    };
  }

  dayLogs[1] = {
    currentCount: isCompleted ? subItems.length : 0,
    isCompleted,
    updatedAt: now,
  };

  store.logs[date] = dayLogs;
  writeStore(store);

  return {
    ok: true,
    fatihaCompletedCount: isCompleted ? subItems.length : 0,
  };
}

export function getFileMonthlyRegisterData(
  yearMonth: string
): MonthlyRegisterData {
  const store = readStore();
  const { mainItems, subItems } = getStaticItems();
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const daysInMonth = new Date(year, month, 0).getDate();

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
    const dayLogs = store.logs[date] ?? {};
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

  const activeDates = Object.keys(store.logs)
    .filter((d) =>
      Object.values(store.logs[d]).some(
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

export function getFileSettings(): FileSettings {
  return readStore().settings;
}

export function updateFileSettings(partial: Partial<FileSettings>): FileSettings {
  const store = readStore();
  store.settings = {
    ...store.settings,
    ...partial,
    updatedAt: new Date().toISOString(),
  };
  writeStore(store);
  return store.settings;
}
