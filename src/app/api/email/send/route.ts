import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { sendMonthlyReportEmail } from "@/lib/email";

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const type: "test" | "monthly" = body.type === "test" ? "test" : "monthly";
    const yearMonth: string =
      body.yearMonth || new Date().toISOString().slice(0, 7);
    const overrideTo: string | undefined = body.overrideTo;

    const result = await sendMonthlyReportEmail({
      yearMonth,
      isTest: type === "test",
      overrideTo,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/email/send error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to send email." },
      { status: 500 }
    );
  }
}
