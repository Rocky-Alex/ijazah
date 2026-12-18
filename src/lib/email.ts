import nodemailer from "nodemailer";
import { Resend } from "resend";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { getDb } from "@/db";
import { appSettings, emailReportLogs } from "@/db/schema";
import { decryptSecret } from "./crypto";
import {
  buildMonthlyReportCsv,
  buildMonthlyReportHtml,
  formatMonthLabel,
  getMonthlyRegisterData,
  MonthlyRegisterData,
} from "./report-builder";

export function buildMonthlyReportPdfBuffer(data: MonthlyRegisterData): Buffer {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  });

  const monthLabel = formatMonthLabel(data.yearMonth);
  doc.setFontSize(14);
  doc.setTextColor(6, 78, 59);
  doc.text(`Ijazah — Monthly Dikr Register (${monthLabel})`, 28, 32);

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Total Ticks: ${data.totalTicks}  |  Completion: ${data.overallCompletionPct}%  |  Salawat (#18): ${data.salawatGrandTotal.toLocaleString("en-US")}  |  Astaghfirullah (#17): ${data.astaghfirullahGrandTotal.toLocaleString("en-US")}`,
    28,
    48
  );

  const head = [
    ["Date", ...Array.from({ length: 21 }, (_, i) => String(i + 1))],
  ];

  const body = data.rows.map((row) => [
    String(row.day),
    ...Array.from({ length: 21 }, (_, i) => {
      const display = row.cells[i + 1]?.display ?? "";
      return display === "✓" ? "✓" : display;
    }),
  ]);

  const foot = [
    [
      "Total",
      ...Array.from({ length: 21 }, (_, i) => {
        const n = i + 1;
        return n === 18
          ? data.salawatGrandTotal.toLocaleString("en-US")
          : String(data.columnTickTotals[n] ?? 0);
      }),
    ],
  ];

  autoTable(doc, {
    startY: 60,
    head,
    body,
    foot,
    theme: "grid",
    styles: {
      fontSize: 7,
      cellPadding: 2.5,
      halign: "center",
      valign: "middle",
    },
    headStyles: {
      fillColor: [6, 78, 59],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [6, 78, 59],
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: "bold" },
      18: { cellWidth: 46 },
    },
    margin: { left: 20, right: 20 },
  });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}

export async function sendMonthlyReportEmail(options: {
  yearMonth: string;
  isTest?: boolean;
  overrideTo?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const db = getDb();
  const [settings] = await db.select().from(appSettings).limit(1);

  const toRaw = (options.overrideTo ?? settings?.recipientEmail ?? "").trim();
  if (!toRaw) {
    return {
      ok: false,
      error: "Recipient email address is not configured.",
    };
  }

  const toList = toRaw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  const ccList = (settings?.ccEmails ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  const provider = settings?.emailProvider ?? "resend";
  const fromAddress =
    process.env.EMAIL_FROM ||
    (settings?.smtpUser ? `Ijazah <${settings.smtpUser}>` : "Ijazah <onboarding@resend.dev>");

  let subject = "";
  let html = "";
  let attachments: Array<{ filename: string; content: Buffer; contentType: string }> = [];

  if (options.isTest) {
    subject = "Ijazah — Test Email Configuration";
    html = `<div style="font-family:system-ui,sans-serif;padding:24px;max-width:560px;margin:0 auto;border:1px solid #d1fae5;border-radius:12px;">
      <h2 style="color:#064e3b;margin-top:0;">Ijazah Email Test Successful</h2>
      <p style="color:#334155;">Your email delivery settings (<strong>${provider.toUpperCase()}</strong>) are working properly.</p>
      <p style="color:#64748b;font-size:12px;">Sent at ${new Date().toISOString()}</p>
    </div>`;
  } else {
    const data = await getMonthlyRegisterData(options.yearMonth);
    const monthLabel = formatMonthLabel(options.yearMonth);
    subject = `Ijazah Monthly Dikr Report — ${monthLabel}`;
    html = buildMonthlyReportHtml(data);
    const csv = buildMonthlyReportCsv(data);
    const pdfBuffer = buildMonthlyReportPdfBuffer(data);

    attachments = [
      {
        filename: `ijazah-register-${options.yearMonth}.csv`,
        content: Buffer.from(csv, "utf8"),
        contentType: "text/csv",
      },
      {
        filename: `ijazah-register-${options.yearMonth}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ];
  }

  try {
    if (provider === "resend") {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        throw new Error("RESEND_API_KEY environment variable is not set.");
      }
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: fromAddress,
        to: toList,
        cc: ccList.length > 0 ? ccList : undefined,
        subject,
        html,
        attachments: attachments.map((a) => ({
          filename: a.filename,
          content: a.content,
        })),
      });
      if (error) {
        throw new Error(error.message);
      }
    } else {
      if (!settings?.smtpHost || !settings?.smtpUser) {
        throw new Error("SMTP host and user must be configured in Settings.");
      }
      const pass = decryptSecret(settings.smtpPassEncrypted);
      if (!pass) {
        throw new Error(
          "SMTP Password is missing. Enter your Gmail App Password in Settings and click Save first."
        );
      }
      const transporter = nodemailer.createTransport({
        host: settings.smtpHost,
        port: settings.smtpPort ?? 587,
        secure: (settings.smtpPort ?? 587) === 465,
        auth: {
          user: settings.smtpUser,
          pass,
        },
      });
      await transporter.sendMail({
        from: fromAddress,
        to: toList.join(", "),
        cc: ccList.length > 0 ? ccList.join(", ") : undefined,
        subject,
        html,
        attachments: attachments.map((a) => ({
          filename: a.filename,
          content: a.content,
          contentType: a.contentType,
        })),
      });
    }

    await db.insert(emailReportLogs).values({
      reportMonth: options.isTest ? `test:${options.yearMonth}` : options.yearMonth,
      sentTo: toList.join(", "),
      status: "sent",
    });

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    await db.insert(emailReportLogs).values({
      reportMonth: options.isTest ? `test:${options.yearMonth}` : options.yearMonth,
      sentTo: toList.join(", "),
      status: "failed",
      errorMessage: message,
    });
    return { ok: false, error: message };
  }
}

export async function sendEmailOtp(otp: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const db = getDb();
  const [settings] = await db.select().from(appSettings).limit(1);

  const toRaw = (settings?.recipientEmail ?? "").trim();
  if (!toRaw) {
    return { ok: false, error: "Recipient email is not configured." };
  }

  const toList = toRaw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  const provider = settings?.emailProvider ?? "resend";
  const fromAddress =
    process.env.EMAIL_FROM ||
    (settings?.smtpUser
      ? `Ijazah <${settings.smtpUser}>`
      : "Ijazah <onboarding@resend.dev>");

  const subject = "Ijazah — Your Email Configuration OTP";
  const html = `<div style="font-family:system-ui,sans-serif;padding:24px;max-width:480px;margin:0 auto;border:1px solid #d1fae5;border-radius:14px;background:#ffffff;">
    <h2 style="color:#064e3b;margin-top:0;">Ijazah Security Verification</h2>
    <p style="color:#334155;font-size:14px;">Use the following 6-digit OTP to view or edit your Email Report Configuration:</p>
    <div style="margin:20px 0;padding:16px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;text-align:center;font-size:28px;font-weight:800;letter-spacing:6px;color:#064e3b;">
      ${otp}
    </div>
    <p style="color:#64748b;font-size:12px;margin-bottom:0;">This code expires in 10 minutes.</p>
  </div>`;

  try {
    if (provider === "resend") {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        throw new Error("RESEND_API_KEY environment variable is not set.");
      }
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: fromAddress,
        to: toList,
        subject,
        html,
      });
      if (error) throw new Error(error.message);
    } else {
      if (!settings?.smtpHost || !settings?.smtpUser) {
        throw new Error("SMTP host and user are not configured.");
      }
      const pass = decryptSecret(settings.smtpPassEncrypted);
      if (!pass) {
        throw new Error("SMTP password is not saved in database.");
      }
      const transporter = nodemailer.createTransport({
        host: settings.smtpHost,
        port: settings.smtpPort ?? 587,
        secure: (settings.smtpPort ?? 587) === 465,
        auth: {
          user: settings.smtpUser,
          pass,
        },
      });
      await transporter.sendMail({
        from: fromAddress,
        to: toList.join(", "),
        subject,
        html,
      });
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send OTP.";
    return { ok: false, error: message };
  }
}
