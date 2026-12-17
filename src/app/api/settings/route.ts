import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { appSettings, emailReportLogs } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { encryptSecret, hashPin } from "@/lib/crypto";
import { getFileSettings, updateFileSettings } from "@/lib/server-file-store";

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

    return NextResponse.json({
      settings: settings
        ? {
            id: settings.id,
            uiLanguage: settings.uiLanguage,
            hasPin: Boolean(settings.pinHash),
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
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to process settings request." },
      { status: 500 }
    );
  }
}
