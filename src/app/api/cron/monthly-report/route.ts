import { NextRequest, NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { appSettings } from "@/db/schema";
import { sendMonthlyReportEmail } from "@/lib/email";

function getPreviousYearMonth(): string {
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const y = prev.getUTCFullYear();
  const m = String(prev.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

async function handleCron(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 503 }
    );
  }

  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    const headerSecret = request.headers.get("x-cron-secret");
    if (
      authHeader !== `Bearer ${cronSecret}` &&
      headerSecret !== cronSecret
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const db = getDb();
    const [settings] = await db.select().from(appSettings).limit(1);

    if (!settings?.autoSendMonthly) {
      return NextResponse.json({
        skipped: true,
        reason: "autoSendMonthly is disabled in settings.",
      });
    }

    const { searchParams } = new URL(request.url);
    const force = searchParams.get("force") === "true";
    const todayDay = new Date().getUTCDate();

    if (!force && todayDay !== settings.autoSendDay) {
      return NextResponse.json({
        skipped: true,
        reason: `Today is day ${todayDay}, configured autoSendDay is ${settings.autoSendDay}.`,
      });
    }

    const targetMonth =
      searchParams.get("month") || getPreviousYearMonth();
    const result = await sendMonthlyReportEmail({
      yearMonth: targetMonth,
      isTest: false,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, reportMonth: targetMonth });
  } catch (err) {
    console.error("Cron /api/cron/monthly-report error:", err);
    return NextResponse.json(
      { error: "Cron execution failed." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}
