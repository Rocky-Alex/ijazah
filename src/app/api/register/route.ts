import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { getMonthlyRegisterData } from "@/lib/report-builder";
import { getFileMonthlyRegisterData } from "@/lib/server-file-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const month =
    searchParams.get("month") || new Date().toISOString().slice(0, 7);

  if (!/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json(
      { error: "Invalid month format. Expected YYYY-MM." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(getFileMonthlyRegisterData(month));
  }

  try {
    const data = await getMonthlyRegisterData(month);
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/register error:", err);
    return NextResponse.json(
      { error: "Failed to load monthly register." },
      { status: 500 }
    );
  }
}
