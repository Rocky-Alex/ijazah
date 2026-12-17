import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, inArray, lt } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { dailyLogs, dikrItems } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import {
  getFileDailyData,
  setAllFileFatiha,
  upsertFileDailyLog,
} from "@/lib/server-file-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const date =
    searchParams.get("date") || new Date().toISOString().slice(0, 10);

  if (!isDatabaseConfigured()) {
    return NextResponse.json(getFileDailyData(date));
  }

  try {
    await ensureSeeded();
    const db = getDb();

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

    const logs = await db
      .select()
      .from(dailyLogs)
      .where(eq(dailyLogs.logDate, date));

    const logsByItemId: Record<
      number,
      {
        currentCount: number;
        isCompleted: boolean;
        khatamSurah: number | null;
        khatamAyah: number | null;
        updatedAt: Date;
      }
    > = {};
    for (const log of logs) {
      logsByItemId[log.dikrItemId] = {
        currentCount: log.currentCount,
        isCompleted: log.isCompleted,
        khatamSurah: log.khatamSurah ?? null,
        khatamAyah: log.khatamAyah ?? null,
        updatedAt: log.updatedAt,
      };
    }

    const fatihaCompletedCount = subItems.filter(
      (s) => logsByItemId[s.id]?.isCompleted
    ).length;

    // Carry forward Khatam (#19) last recited page & surah/ayah from the most recent previous day
    let khatamCarriedPage: number | null = null;
    let khatamCarriedSurah: number | null = null;
    let khatamCarriedAyah: number | null = null;
    const khatamItem = mainItems.find((i) => i.itemNumber === 19);
    if (khatamItem) {
      const [prevKhatam] = await db
        .select()
        .from(dailyLogs)
        .where(
          and(
            eq(dailyLogs.dikrItemId, khatamItem.id),
            lt(dailyLogs.logDate, date)
          )
        )
        .orderBy(desc(dailyLogs.logDate))
        .limit(1);

      if (prevKhatam && !prevKhatam.isCompleted) {
        if (prevKhatam.currentCount > 0) {
          khatamCarriedPage = prevKhatam.currentCount;
        }
        if (prevKhatam.khatamSurah) {
          khatamCarriedSurah = prevKhatam.khatamSurah;
          khatamCarriedAyah = prevKhatam.khatamAyah ?? 1;
        }
      }
    }

    return NextResponse.json({
      date,
      mainItems,
      subItems,
      logsByItemId,
      fatihaCompletedCount,
      fatihaTotal: subItems.length,
      khatamCarriedPage,
      khatamCarriedSurah,
      khatamCarriedAyah,
    });
  } catch (err) {
    console.error("GET /api/daily error:", err);
    return NextResponse.json(
      { error: "Failed to load daily logs." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Atomic batch action for marking/unmarking all 21 Fatiha sub-items at once
    if (body.action === "set_all_fatiha") {
      const date: string = body.date;
      const completed = Boolean(body.isCompleted);
      if (!date) {
        return NextResponse.json(
          { error: "Missing required field: date" },
          { status: 400 }
        );
      }

      if (!isDatabaseConfigured()) {
        return NextResponse.json(setAllFileFatiha(date, completed));
      }

      const db = getDb();
      const [parent1] = await db
        .select()
        .from(dikrItems)
        .where(eq(dikrItems.itemNumber, 1))
        .limit(1);

      if (!parent1) {
        return NextResponse.json(
          { error: "Fatiha parent item not found." },
          { status: 404 }
        );
      }

      const subItems = await db
        .select()
        .from(dikrItems)
        .where(eq(dikrItems.parentId, parent1.id));

      const now = new Date();
      for (const sub of subItems) {
        await db
          .insert(dailyLogs)
          .values({
            logDate: date,
            dikrItemId: sub.id,
            currentCount: completed ? 1 : 0,
            isCompleted: completed,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [dailyLogs.logDate, dailyLogs.dikrItemId],
            set: {
              currentCount: completed ? 1 : 0,
              isCompleted: completed,
              updatedAt: now,
            },
          });
      }

      await db
        .insert(dailyLogs)
        .values({
          logDate: date,
          dikrItemId: parent1.id,
          currentCount: completed ? subItems.length : 0,
          isCompleted: completed,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [dailyLogs.logDate, dailyLogs.dikrItemId],
          set: {
            currentCount: completed ? subItems.length : 0,
            isCompleted: completed,
            updatedAt: now,
          },
        });

      return NextResponse.json({
        ok: true,
        fatihaCompletedCount: completed ? subItems.length : 0,
      });
    }

    const {
      date,
      dikrItemId,
      currentCount,
      isCompleted,
      khatamSurah,
      khatamAyah,
    }: {
      date: string;
      dikrItemId: number;
      currentCount?: number;
      isCompleted?: boolean;
      khatamSurah?: number | null;
      khatamAyah?: number | null;
    } = body;

    if (!date || !dikrItemId) {
      return NextResponse.json(
        { error: "Missing required fields: date, dikrItemId" },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured()) {
      const result = upsertFileDailyLog({
        date,
        dikrItemId,
        currentCount,
        isCompleted,
        khatamSurah,
        khatamAyah,
      });
      if (!result) {
        return NextResponse.json(
          { error: "Dikr item not found." },
          { status: 404 }
        );
      }
      return NextResponse.json(result);
    }

    const db = getDb();
    const [item] = await db
      .select()
      .from(dikrItems)
      .where(eq(dikrItems.id, dikrItemId))
      .limit(1);

    if (!item) {
      return NextResponse.json(
        { error: "Dikr item not found." },
        { status: 404 }
      );
    }

    let nextCount = currentCount ?? 0;
    let nextCompleted = Boolean(isCompleted);

    if (item.itemNumber === 19) {
      // Khatam (#19): Only completed when explicitly marked complete, never just by saving page number
      nextCompleted = Boolean(isCompleted);
      if (currentCount === undefined) {
        nextCount = 0;
      }
    } else if (item.type === "counter" && item.targetCount) {
      nextCompleted = nextCount >= item.targetCount || Boolean(isCompleted);
    } else if (item.type === "numeric_total") {
      nextCompleted = nextCount > 0;
    } else if (item.type === "checkbox") {
      if (isCompleted !== undefined) {
        nextCompleted = isCompleted;
        if (currentCount === undefined) {
          nextCount = nextCompleted ? 1 : 0;
        }
      } else {
        nextCompleted = nextCount > 0;
      }
    }

    const now = new Date();
    await db
      .insert(dailyLogs)
      .values({
        logDate: date,
        dikrItemId,
        currentCount: Math.max(0, nextCount),
        isCompleted: nextCompleted,
        khatamSurah: khatamSurah ?? null,
        khatamAyah: khatamAyah ?? null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [dailyLogs.logDate, dailyLogs.dikrItemId],
        set: {
          currentCount: Math.max(0, nextCount),
          isCompleted: nextCompleted,
          ...(khatamSurah !== undefined ? { khatamSurah } : {}),
          ...(khatamAyah !== undefined ? { khatamAyah } : {}),
          updatedAt: now,
        },
      });

    // If this item is a sub-item of #1 (ഫാത്തിഹ), sync parent #1's daily_logs row
    let fatihaCompletedCount: number | undefined;
    if (item.parentId) {
      const siblingSubs = await db
        .select()
        .from(dikrItems)
        .where(eq(dikrItems.parentId, item.parentId));

      const subIds = siblingSubs.map((s) => s.id);
      const subLogs = await db
        .select()
        .from(dailyLogs)
        .where(
          and(
            eq(dailyLogs.logDate, date),
            inArray(dailyLogs.dikrItemId, subIds)
          )
        );

      fatihaCompletedCount = subLogs.filter((l) => l.isCompleted).length;
      const parentCompleted = fatihaCompletedCount === siblingSubs.length;

      await db
        .insert(dailyLogs)
        .values({
          logDate: date,
          dikrItemId: item.parentId,
          currentCount: fatihaCompletedCount,
          isCompleted: parentCompleted,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [dailyLogs.logDate, dailyLogs.dikrItemId],
          set: {
            currentCount: fatihaCompletedCount,
            isCompleted: parentCompleted,
            updatedAt: now,
          },
        });
    }

    return NextResponse.json({
      ok: true,
      dikrItemId,
      currentCount: Math.max(0, nextCount),
      isCompleted: nextCompleted,
      fatihaCompletedCount,
    });
  } catch (err) {
    console.error("POST /api/daily error:", err);
    return NextResponse.json(
      { error: "Failed to save daily log." },
      { status: 500 }
    );
  }
}
