import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { appSettings, emailReportLogs } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { encryptSecret, hashPin } from "@/lib/crypto";
import { getFileSettings, updateFileSettings } from "@/lib/server-file-store";
import { sendEmailOtp } from "@/lib/email";

function maskEmail(email: string): string {
  const first = email.split(",")[0]?.trim() || "";
  const [local, domain] = first.split("@");
  if (!local || !domain) return "";
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export async function GET() {
  if (!isDatabaseConfigured()) {
    const s = getFileSettings();
    return NextResponse.json({
      settings: {
        id: s.id,
        uiLanguage: s.uiLanguage,
        hasPin: Boolean(s.pinHash),
        recipientEmail: s.recipientEmail,
        ccEmails: s.ccEmails,
        emailProvider: s.emailProvider,
        smtpHost: s.smtpHost,
        smtpPort: s.smtpPort,
        smtpUser: s.smtpUser,
        hasSmtpPassword: Boolean(s.smtpPassEncrypted),
        autoSendMonthly: s.autoSendMonthly,
        autoSendDay: s.autoSendDay,
        updatedAt: s.updatedAt,
      },
      emailLogs: [],
    });
  }

  try {
    await ensureSeeded();
    const db = getDb();
    const [settings] = await db.select().from(appSettings).limit(1);
    const logs = await db
      .select()
      .from(emailReportLogs)
      .orderBy(desc(emailReportLogs.sentAt))
      .limit(20);

    const isEmailConfigured = Boolean(
      settings?.recipientEmail &&
        ((settings.emailProvider === "resend" && process.env.RESEND_API_KEY) ||
          (settings.emailProvider === "smtp" &&
            settings.smtpHost &&
            settings.smtpUser &&
            settings.smtpPassEncrypted))
    );

    return NextResponse.json({
      settings: settings
        ? {
            id: settings.id,
            uiLanguage: settings.uiLanguage,
            hasPin: Boolean(settings.pinHash),
            isEmailConfigured,
            maskedRecipientEmail: maskEmail(settings.recipientEmail),
            recipientEmail: settings.recipientEmail,
            ccEmails: settings.ccEmails ?? "",
            emailProvider: settings.emailProvider,
            smtpHost: settings.smtpHost ?? "",
            smtpPort: settings.smtpPort ?? 587,
            smtpUser: settings.smtpUser ?? "",
            hasSmtpPassword: Boolean(settings.smtpPassEncrypted),
            autoSendMonthly: settings.autoSendMonthly,
            autoSendDay: settings.autoSendDay,
            updatedAt: settings.updatedAt,
          }
        : null,
      emailLogs: logs,
    });
  } catch (err) {
    console.error("GET /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to load settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    try {
      const body = await request.json();
      const partial: Record<string, unknown> = {};
      if (body.uiLanguage && ["en", "ml", "ar"].includes(body.uiLanguage)) {
        partial.uiLanguage = body.uiLanguage;
      }
      if (body.recipientEmail !== undefined) {
        partial.recipientEmail = String(body.recipientEmail).trim();
      }
      if (body.ccEmails !== undefined) {
        partial.ccEmails = String(body.ccEmails).trim();
      }
      if (body.emailProvider && ["resend", "smtp"].includes(body.emailProvider)) {
        partial.emailProvider = body.emailProvider;
      }
      if (body.smtpHost !== undefined) {
        partial.smtpHost = String(body.smtpHost).trim();
      }
      if (body.smtpPort !== undefined) {
        partial.smtpPort = Number(body.smtpPort) || 587;
      }
      if (body.smtpUser !== undefined) {
        partial.smtpUser = String(body.smtpUser).trim();
      }
      if (body.smtpPassword) {
        partial.smtpPassEncrypted = encryptSecret(String(body.smtpPassword));
      }
      if (body.autoSendMonthly !== undefined) {
        partial.autoSendMonthly = Boolean(body.autoSendMonthly);
      }
      if (body.autoSendDay !== undefined) {
        partial.autoSendDay = Math.min(
          28,
          Math.max(1, Number(body.autoSendDay) || 1)
        );
      }
      if (body.clearPin) {
        partial.pinHash = null;
      } else if (body.newPin && String(body.newPin).length >= 4) {
        partial.pinHash = hashPin(String(body.newPin));
      }
      updateFileSettings(partial);
      return NextResponse.json({ ok: true });
    } catch {
      return NextResponse.json(
        { error: "Failed to save settings." },
        { status: 500 }
      );
    }
  }

  try {
    await ensureSeeded();
    const db = getDb();
    const [existing] = await db.select().from(appSettings).limit(1);
    const body = await request.json();

    const updates: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (body.uiLanguage && ["en", "ml", "ar"].includes(body.uiLanguage)) {
      updates.uiLanguage = body.uiLanguage;
    }
    if (body.recipientEmail !== undefined) {
      updates.recipientEmail = String(body.recipientEmail).trim();
    }
    if (body.ccEmails !== undefined) {
      updates.ccEmails = String(body.ccEmails).trim() || null;
    }
    if (body.emailProvider && ["resend", "smtp"].includes(body.emailProvider)) {
      updates.emailProvider = body.emailProvider;
    }
    if (body.smtpHost !== undefined) {
      updates.smtpHost = String(body.smtpHost).trim() || null;
    }
    if (body.smtpPort !== undefined) {
      updates.smtpPort = Number(body.smtpPort) || 587;
    }
    if (body.smtpUser !== undefined) {
      updates.smtpUser = String(body.smtpUser).trim() || null;
    }
    if (body.smtpPassword) {
      updates.smtpPassEncrypted = encryptSecret(String(body.smtpPassword));
    }
    if (body.autoSendMonthly !== undefined) {
      updates.autoSendMonthly = Boolean(body.autoSendMonthly);
    }
    if (body.autoSendDay !== undefined) {
      const day = Math.min(28, Math.max(1, Number(body.autoSendDay) || 1));
      updates.autoSendDay = day;
    }
    if (body.clearPin) {
      updates.pinHash = null;
    } else if (body.newPin && String(body.newPin).length >= 4) {
      updates.pinHash = hashPin(String(body.newPin));
    }

    if (existing) {
      await db
        .update(appSettings)
        .set(updates)
        .where(eq(appSettings.id, existing.id));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    const body = await request.json();
    if (body.action === "verify_pin") {
      const s = getFileSettings();
      if (!s.pinHash) return NextResponse.json({ valid: true });
      return NextResponse.json({
        valid: hashPin(String(body.pin ?? "")) === s.pinHash,
      });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  try {
    const body = await request.json();
    if (body.action === "verify_pin") {
      const db = getDb();
      const [settings] = await db.select().from(appSettings).limit(1);
      if (!settings?.pinHash) {
        return NextResponse.json({ valid: true });
      }
      const valid = hashPin(String(body.pin ?? "")) === settings.pinHash;
      return NextResponse.json({ valid });
    }

    if (body.action === "request_email_otp") {
      const db = getDb();
      const [settings] = await db.select().from(appSettings).limit(1);
      if (!settings?.recipientEmail) {
        return NextResponse.json(
          { ok: false, error: "Recipient email is not configured." },
          { status: 400 }
        );
      }
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await db
        .update(appSettings)
        .set({
          emailOtpHash: hashPin(otp),
          emailOtpExpiresAt: expiresAt,
        })
        .where(eq(appSettings.id, settings.id));

      const sent = await sendEmailOtp(otp);
      if (!sent.ok) {
        return NextResponse.json(
          { ok: false, error: sent.error || "Failed to send OTP." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        sentToMasked: maskEmail(settings.recipientEmail),
      });
    }

    if (body.action === "verify_email_otp") {
      const db = getDb();
      const [settings] = await db.select().from(appSettings).limit(1);
      if (!settings?.emailOtpHash || !settings?.emailOtpExpiresAt) {
        return NextResponse.json(
          { valid: false, error: "No active OTP. Please request a new one." },
          { status: 400 }
        );
      }
      if (new Date() > new Date(settings.emailOtpExpiresAt)) {
        return NextResponse.json(
          { valid: false, error: "OTP expired. Please request a new one." },
          { status: 400 }
        );
      }
      const valid = hashPin(String(body.otp ?? "").trim()) === settings.emailOtpHash;
      if (!valid) {
        return NextResponse.json(
          { valid: false, error: "Invalid OTP code." },
          { status: 400 }
        );
      }
      await db
        .update(appSettings)
        .set({ emailOtpHash: null, emailOtpExpiresAt: null })
        .where(eq(appSettings.id, settings.id));

      return NextResponse.json({ valid: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to process settings request." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }

  try {
    const { searchParams } = new URL(request.url);
    const logId = searchParams.get("logId");
    const clearLogs = searchParams.get("clearLogs");
    const db = getDb();

    if (clearLogs === "all") {
      await db.delete(emailReportLogs);
      return NextResponse.json({ ok: true });
    }

    if (logId) {
      const idNum = Number(logId);
      if (!Number.isNaN(idNum)) {
        await db.delete(emailReportLogs).where(eq(emailReportLogs.id, idNum));
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { error: "Missing logId or clearLogs=all" },
      { status: 400 }
    );
  } catch (err) {
    console.error("DELETE /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to delete email log." },
      { status: 500 }
    );
  }
}
