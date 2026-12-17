import { NextRequest, NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import {
  buildMonthlyReportCsv,
  buildMonthlyReportHtml,
  getMonthlyRegisterData,
} from "@/lib/report-builder";
import { buildMonthlyReportPdfBuffer } from "@/lib/email";
import { getFileMonthlyRegisterData } from "@/lib/server-file-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const month =
    searchParams.get("month") || new Date().toISOString().slice(0, 7);
  const format = searchParams.get("format") || "csv";

  if (!/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json(
      { error: "Invalid month format. Expected YYYY-MM." },
      { status: 400 }
    );
  }

  try {
    const data = isDatabaseConfigured()
      ? await getMonthlyRegisterData(month)
      : getFileMonthlyRegisterData(month);

    if (format === "html") {
      const html = buildMonthlyReportHtml(data);
      return new NextResponse(html, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
        },
      });
    }

    if (format === "pdf") {
      const pdf = buildMonthlyReportPdfBuffer(data);
      return new NextResponse(new Uint8Array(pdf), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="ijazah-register-${month}.pdf"`,
        },
      });
    }

    const csv = buildMonthlyReportCsv(data);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ijazah-register-${month}.csv"`,
      },
    });
  } catch (err) {
    console.error("GET /api/reports/export error:", err);
    return NextResponse.json(
      { error: "Failed to export monthly report." },
      { status: 500 }
    );
  }
}
