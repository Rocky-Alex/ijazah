import fs from "fs";
import path from "path";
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

const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://ijazahth.vercel.app";
const APP_LOGO_URL = `${APP_BASE_URL.replace(/\/$/, "")}/icons/logo.png`;

function getInlineLogoAttachment(): {
  filename: string;
  content: Buffer;
  contentType: string;
  cid: string;
} | null {
  try {
    const logoPath = path.join(process.cwd(), "public", "icons", "logo.png");
    if (fs.existsSync(logoPath)) {
      return {
        filename: "logo.png",
        content: fs.readFileSync(logoPath),
        contentType: "image/png",
        cid: "ijazah-logo",
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function wrapBrandedEmail(
  title: string,
  subtitle: string,
  bodyHtml: string,
  logoSrc = APP_LOGO_URL
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px 12px;background-color:#faf8f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14221d;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e5e0d4;border-radius:18px;overflow:hidden;box-shadow:0 8px 24px rgba(6,78,59,0.08);">
    <tr>
      <td style="background:#064e3b;background-image:linear-gradient(135deg,#064e3b 0%,#022c22 100%);padding:22px 26px;border-bottom:3px solid #d4af37;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td width="52" valign="middle">
              <img src="${logoSrc}" alt="Ijazah" width="44" height="44" style="display:block;border-radius:12px;border:2px solid rgba(212,175,55,0.65);background:#022c22;" />
            </td>
            <td style="padding-left:14px;" valign="middle">
              <div style="font-size:19px;font-weight:700;color:#ffffff;letter-spacing:0.2px;margin:0;">${title}</div>
              <div style="font-size:12px;color:#a7f3d0;margin-top:3px;">${subtitle}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:26px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 26px;background:#faf8f3;border-top:1px solid #e5e0d4;text-align:center;">
        <div style="font-size:11px;color:#64748b;">
          <strong style="color:#064e3b;">Ijazah</strong> &bull; Personal Dikr, Fatiha &amp; Salawat Logbook
        </div>
        <div style="margin-top:6px;">
          <a href="${APP_BASE_URL}/settings" style="font-size:11px;color:#047857;text-decoration:none;font-weight:600;">Open Ijazah Settings &rarr;</a>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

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

  const inlineLogo = provider === "smtp" ? getInlineLogoAttachment() : null;
  const logoSrc = inlineLogo ? "cid:ijazah-logo" : APP_LOGO_URL;

  let subject = "";
  let html = "";
  let attachments: Array<{
    filename: string;
    content: Buffer;
    contentType: string;
    cid?: string;
  }> = [];

  if (options.isTest) {
    subject = "Ijazah — Test Email Configuration";
    html = wrapBrandedEmail(
      "Ijazah",
      "Email Delivery Verification",
      `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
        Assalamu Alaikum, your email delivery configuration is verified and working properly.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;margin:16px 0;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;color:#064e3b;">
            <div><strong>Provider:</strong> ${provider.toUpperCase()}</div>
            <div style="margin-top:4px;"><strong>Sent at:</strong> ${new Date().toUTCString()}</div>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:12px;color:#64748b;">
        You are ready to send and schedule your monthly Dikr &amp; Salawat reports.
      </p>`,
      logoSrc
    );
  } else {
    const data = await getMonthlyRegisterData(options.yearMonth);
    const monthLabel = formatMonthLabel(options.yearMonth);
    subject = `Ijazah Monthly Dikr Report — ${monthLabel}`;
    html = buildMonthlyReportHtml(data);
    if (inlineLogo) {
      html = html.replace(
        `${APP_BASE_URL.replace(/\/$/, "")}/icons/logo.png`,
        "cid:ijazah-logo"
      );
    }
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

  if (inlineLogo) {
    attachments.push(inlineLogo);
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
          ...(a.cid ? { cid: a.cid } : {}),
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

  const inlineLogo = provider === "smtp" ? getInlineLogoAttachment() : null;
  const logoSrc = inlineLogo ? "cid:ijazah-logo" : APP_LOGO_URL;

  const subject = "Ijazah — Security Verification Code";
  const html = wrapBrandedEmail(
    "Ijazah Security",
    "One-Time Verification Code",
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
      Use the 6-digit verification code below to unlock <strong>Email Report Configuration</strong> in Ijazah Settings.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background:#ecfdf5;border:1.5px solid #a7f3d0;border-radius:14px;">
      <tr>
        <td style="padding:20px 16px;text-align:center;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.2px;color:#047857;margin-bottom:8px;">
            Tap or Click Code to Select &amp; Copy
          </div>
          <div style="display:inline-block;padding:10px 24px;background:#ffffff;border:1px solid #6ee7b7;border-radius:10px;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#064e3b;user-select:all;-webkit-user-select:all;">
            ${otp}
          </div>
          <div style="margin-top:14px;">
            <a href="${APP_BASE_URL}/copy-otp?code=${otp}" style="display:inline-block;margin:4px;padding:10px 18px;background:#ffffff;color:#064e3b;text-decoration:none;font-size:13px;font-weight:700;border-radius:10px;border:1.5px solid #064e3b;">
              Copy OTP
            </a>
            <a href="${APP_BASE_URL}/settings?otp=${otp}" style="display:inline-block;margin:4px;padding:10px 20px;background:#064e3b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;border-radius:10px;border:1.5px solid #d4af37;">
              Verify &amp; Unlock in Ijazah &rarr;
            </a>
          </div>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:12px;color:#64748b;line-height:1.5;">
      This code expires in <strong>10 minutes</strong>. If you did not request this code, you can safely ignore this email.
    </p>`,
    logoSrc
  );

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
        ...(inlineLogo ? { attachments: [inlineLogo] } : {}),
      });
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send OTP.";
    return { ok: false, error: message };
  }
}
