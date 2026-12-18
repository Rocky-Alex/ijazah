"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Mail,
  Send,
  Lock,
  Languages,
  CheckCircle2,
  AlertCircle,
  History,
  Save,
  Download,
  RefreshCw,
  Smartphone,
  Monitor,
  Trash2,
} from "lucide-react";
import { useApp } from "./AppProvider";
import type { UiLanguage } from "@/lib/i18n";

interface EmailLog {
  id: number;
  reportMonth: string;
  sentTo: string;
  status: "sent" | "failed";
  sentAt: string;
  errorMessage: string | null;
}

export function SettingsPage() {
  const { language, setLanguage, t } = useApp();

  const [recipientEmail, setRecipientEmail] = useState("");
  const [ccEmails, setCcEmails] = useState("");
  const [emailProvider, setEmailProvider] = useState<"resend" | "smtp">(
    "resend"
  );
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [hasSmtpPassword, setHasSmtpPassword] = useState(false);
  const [autoSendMonthly, setAutoSendMonthly] = useState(false);
  const [autoSendDay, setAutoSendDay] = useState("1");

  const [hasPin, setHasPin] = useState(false);
  const [newPin, setNewPin] = useState("");

  // Email OTP security lock for viewing/editing Email Report Configuration
  const [isEmailConfigured, setIsEmailConfigured] = useState(false);
  const [maskedRecipientEmail, setMaskedRecipientEmail] = useState("");
  const [emailOtpUnlocked, setEmailOtpUnlocked] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpRemainingSec, setOtpRemainingSec] = useState(0);

  const [reportMonth, setReportMonth] = useState("");

  useEffect(() => {
    const now = new Date();
    setReportMonth(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    );
  }, []);

  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Version, PWA Install & GitHub Update state
  const [appVersion, setAppVersion] = useState("1.0.0");
  const [shortVersion, setShortVersion] = useState("v1");
  const [updateInfo, setUpdateInfo] = useState<{
    status: string;
    commit: string;
    branch: string;
    behindCount: number;
    message: string;
  } | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<{
    prompt: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const checkForUpdates = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      const res = await fetch("/api/update");
      if (res.ok) {
        const json = await res.json();
        setAppVersion(json.version || "1.0.0");
        setShortVersion(json.shortVersion || "v1");
        setUpdateInfo({
          status: json.status,
          commit: json.commit,
          branch: json.branch,
          behindCount: json.behindCount ?? 0,
          message: json.message,
        });
      }
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  async function handlePullUpdate() {
    setCheckingUpdate(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/update", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Update failed.",
        });
      } else {
        setAppVersion(json.version || appVersion);
        setShortVersion(json.shortVersion || shortVersion);
        setStatusMsg({
          type: "ok",
          text: `Updated (${json.shortVersion} • ${json.commit}): ${json.output}`,
        });
        await checkForUpdates();
      }
    } finally {
      setCheckingUpdate(false);
    }
  }

  const loadSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || t.dbNotConfigured,
        });
        return;
      }
      const s = json.settings;
      if (s) {
        setRecipientEmail(s.recipientEmail || "");
        setCcEmails(s.ccEmails || "");
        setEmailProvider(s.emailProvider || "resend");
        setSmtpHost(s.smtpHost || "");
        setSmtpPort(String(s.smtpPort || 587));
        setSmtpUser(s.smtpUser || "");
        setHasSmtpPassword(Boolean(s.hasSmtpPassword));
        setAutoSendMonthly(Boolean(s.autoSendMonthly));
        setAutoSendDay(String(s.autoSendDay || 1));
        setHasPin(Boolean(s.hasPin));
        const configured = Boolean(s.isEmailConfigured);
        setIsEmailConfigured(configured);
        setMaskedRecipientEmail(s.maskedRecipientEmail || "");
        if (!configured) {
          setEmailOtpUnlocked(true);
        } else {
          const expiresAt = Number(
            sessionStorage.getItem("ijazah-email-otp-expires-at") || "0"
          );
          const rem = Math.ceil((expiresAt - Date.now()) / 1000);
          if (rem > 0) {
            setEmailOtpUnlocked(true);
            setOtpRemainingSec(rem);
          } else {
            sessionStorage.removeItem("ijazah-email-otp-expires-at");
            setEmailOtpUnlocked(false);
            setOtpRemainingSec(0);
          }
        }
      }
      setEmailLogs(json.emailLogs || []);
    } catch {
      setStatusMsg({ type: "err", text: t.dbNotConfigured });
    }
  }, [t.dbNotConfigured]);

  useEffect(() => {
    loadSettings();
    checkForUpdates();
    const params = new URLSearchParams(window.location.search);
    const urlOtp = params.get("otp");
    if (urlOtp && /^\d{6}$/.test(urlOtp)) {
      setOtpInput(urlOtp);
      setOtpSent(true);
    }
  }, [loadSettings, checkForUpdates]);

  // Auto-lock Email Report Configuration after 45 seconds
  useEffect(() => {
    if (!isEmailConfigured || !emailOtpUnlocked) return;

    const timer = setInterval(() => {
      const expiresAt = Number(
        sessionStorage.getItem("ijazah-email-otp-expires-at") || "0"
      );
      const rem = Math.ceil((expiresAt - Date.now()) / 1000);
      if (rem <= 0) {
        sessionStorage.removeItem("ijazah-email-otp-expires-at");
        setEmailOtpUnlocked(false);
        setOtpRemainingSec(0);
      } else {
        setOtpRemainingSec(rem);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [isEmailConfigured, emailOtpUnlocked]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uiLanguage: language,
          recipientEmail,
          ccEmails,
          emailProvider,
          smtpHost,
          smtpPort: Number(smtpPort) || 587,
          smtpUser,
          ...(smtpPassword ? { smtpPassword } : {}),
          autoSendMonthly,
          autoSendDay: Number(autoSendDay) || 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "err", text: json.error || "Failed to save" });
      } else {
        setStatusMsg({ type: "ok", text: t.saved });
        setSmtpPassword("");
        await loadSettings();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSendEmail(type: "test" | "monthly") {
    setBusy(true);
    setStatusMsg(null);
    try {
      // Auto-save any changed fields first (without overwriting saved SMTP password if input is blank)
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uiLanguage: language,
          recipientEmail,
          ccEmails,
          emailProvider,
          smtpHost,
          smtpPort: Number(smtpPort) || 587,
          smtpUser,
          ...(smtpPassword ? { smtpPassword } : {}),
          autoSendMonthly,
          autoSendDay: Number(autoSendDay) || 1,
        }),
      });
      if (smtpPassword) setSmtpPassword("");

      const res = await fetch("/api/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          yearMonth: reportMonth,
          overrideTo: recipientEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: "err",
          text: json.error || "Email failed to send.",
        });
      } else {
        setStatusMsg({
          type: "ok",
          text:
            type === "test"
              ? "Test email sent successfully."
              : `Monthly report (${reportMonth}) sent successfully.`,
        });
      }
      await loadSettings();
    } finally {
      setBusy(false);
    }
  }

  async function handleSetPin() {
    if (newPin.length < 4) {
      setStatusMsg({ type: "err", text: "PIN must be at least 4 digits." });
      return;
    }
    setBusy(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPin }),
    });
    setNewPin("");
    setStatusMsg({ type: "ok", text: "PIN lock enabled." });
    await loadSettings();
    setBusy(false);
  }

  async function handleRemovePin() {
    setBusy(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clearPin: true }),
    });
    setStatusMsg({ type: "ok", text: "PIN lock removed." });
    await loadSettings();
    setBusy(false);
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <h1 className="text-xl font-bold text-emerald-950 dark:text-emerald-50">
        {t.settingsTitle}
      </h1>

      {statusMsg && (
        <div
          className={`rounded-2xl border p-3.5 flex items-center gap-2.5 text-sm ${
            statusMsg.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-700 dark:text-emerald-200"
              : "border-red-300 bg-red-50 text-red-900 dark:bg-red-950/50 dark:border-red-700 dark:text-red-200"
          }`}
        >
          {statusMsg.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Language Settings + Version Badge (v1, v2, ...) */}
      <section className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm text-emerald-950 dark:text-emerald-50">
            <Languages className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>{t.languageSettings}</span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-900 text-white dark:bg-emerald-700 text-xs font-bold">
            {shortVersion}
            <span className="text-[10px] font-normal text-emerald-200">
              ({appVersion})
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { code: "en", label: "English (Default)" },
              { code: "ml", label: "മലയാളം (Malayalam)" },
              { code: "ar", label: "العربية (Arabic)" },
            ] as { code: UiLanguage; label: string }[]
          ).map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLanguage(opt.code)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                language === opt.code
                  ? "bg-emerald-800 text-white border-emerald-800"
                  : "border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] hover:bg-emerald-50 dark:hover:bg-emerald-900/30"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* App Install (Desktop, Android, iPhone) & GitHub Auto-Update */}
      <section className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm text-emerald-950 dark:text-emerald-50">
            <Smartphone className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>Install App &amp; GitHub Updates ({shortVersion})</span>
          </div>
          {updateInfo && (
            <span className="text-xs text-slate-500 dark:text-emerald-300/70 font-mono">
              {updateInfo.branch} @ {updateInfo.commit}
            </span>
          )}
        </div>

        {/* Install Links */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              if (deferredPrompt) {
                await deferredPrompt.prompt();
                setDeferredPrompt(null);
              } else {
                window.open("/setup/Ijazah-Mobile-PWA-v2.html", "_blank");
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Install App ({shortVersion})
          </button>

          <a
            href="https://github.com/Rocky-Alex/ijazah/releases/download/v2.0.0/Ijazah-Android-v2.apk"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Download Android App (.apk {shortVersion})
          </a>

          <a
            href="https://github.com/Rocky-Alex/ijazah/releases/download/v2.0.0/Ijazah-iOS-v2.ipa"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Download iPhone App (.ipa {shortVersion})
          </a>

          <a
            href="/setup/Ijazah-Setup-v2.exe"
            download="Ijazah-Setup-v2.exe"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
          >
            <Monitor className="w-3.5 h-3.5" />
            Download Windows Installer (.exe {shortVersion})
          </a>

          <a
            href="/setup/Ijazah-Setup-v2.bat"
            download="Ijazah-Setup-v2.bat"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <Monitor className="w-3.5 h-3.5" />
            Windows Shortcut (.bat {shortVersion})
          </a>

          <a
            href="/setup/Ijazah-Desktop-v2.sh"
            download="Ijazah-Desktop-v2.sh"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <Download className="w-3.5 h-3.5" />
            macOS / Linux ({shortVersion})
          </a>

          <a
            href="/setup/Ijazah-Mobile-PWA-v2.html"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            iPhone &amp; Android Guide
          </a>
        </div>

        {/* GitHub Update Checker */}
        <div className="pt-3 border-t border-[var(--card-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-emerald-200/80">
            {updateInfo?.message || "Check GitHub for new updates."}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={checkingUpdate}
              onClick={checkForUpdates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${checkingUpdate ? "animate-spin" : ""}`}
              />
              Check for Updates
            </button>

            {updateInfo?.status === "update_available" && (
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={handlePullUpdate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
              >
                <Download className="w-3.5 h-3.5" />
                Update Now ({updateInfo.behindCount})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* PIN Lock */}
      <section className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-emerald-950 dark:text-emerald-50">
          <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          <span>{t.pinLockTitle}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            inputMode="numeric"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            placeholder="••••"
            className="w-40 px-3.5 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={handleSetPin}
            className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition"
          >
            {t.setPin}
          </button>
          {hasPin && (
            <button
              type="button"
              disabled={busy}
              onClick={handleRemovePin}
              className="px-4 py-2 rounded-xl border border-red-300 text-red-700 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 transition"
            >
              {t.removePin}
            </button>
          )}
        </div>
      </section>

      {/* Email Report Configuration (Protected by Email OTP once configured) */}
      {isEmailConfigured && !emailOtpUnlocked ? (
        <section className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-950 dark:text-emerald-50">
              <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{t.emailSettings}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 text-xs font-semibold">
              Protected by Email OTP
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-emerald-200/80">
            Verify with a 6-digit OTP sent to{" "}
            <strong className="font-mono">
              {maskedRecipientEmail || "your configured email"}
            </strong>{" "}
            to view or edit Email Report Configuration.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={otpBusy}
              onClick={async () => {
                setOtpBusy(true);
                setStatusMsg(null);
                try {
                  const res = await fetch("/api/settings", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "request_email_otp" }),
                  });
                  const json = await res.json();
                  if (!res.ok || !json.ok) {
                    setStatusMsg({
                      type: "err",
                      text: json.error || "Failed to send OTP.",
                    });
                  } else {
                    setOtpSent(true);
                    setStatusMsg({
                      type: "ok",
                      text: `6-digit OTP sent to ${json.sentToMasked || maskedRecipientEmail}.`,
                    });
                  }
                } finally {
                  setOtpBusy(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition"
            >
              <Mail className="w-3.5 h-3.5" />
              {otpSent ? "Resend OTP" : "Send OTP to Email"}
            </button>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!otpInput.trim()) return;
                setOtpBusy(true);
                setStatusMsg(null);
                try {
                  const res = await fetch("/api/settings", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "verify_email_otp",
                      otp: otpInput.trim(),
                    }),
                  });
                  const json = await res.json();
                  if (!res.ok || !json.valid) {
                    setStatusMsg({
                      type: "err",
                      text: json.error || "Invalid OTP code.",
                    });
                  } else {
                    const expiresAt = Date.now() + 45000;
                    sessionStorage.setItem(
                      "ijazah-email-otp-expires-at",
                      String(expiresAt)
                    );
                    setOtpRemainingSec(45);
                    setEmailOtpUnlocked(true);
                    setOtpInput("");
                    setOtpSent(false);
                    setStatusMsg({
                      type: "ok",
                      text: "Email Report Configuration unlocked for 45 seconds.",
                    });
                  }
                } finally {
                  setOtpBusy(false);
                }
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="6-digit OTP"
                className="w-32 px-3 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-mono tracking-widest text-center"
              />
              <button
                type="submit"
                disabled={otpBusy}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
              >
                Verify &amp; Unlock
              </button>
            </form>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-950 dark:text-emerald-50">
              <Mail className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{t.emailSettings}</span>
            </div>
            {isEmailConfigured && (
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 text-[11px] font-semibold tabular-nums">
                  Auto-locks in {otpRemainingSec}s
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem("ijazah-email-otp-expires-at");
                    setEmailOtpUnlocked(false);
                    setOtpRemainingSec(0);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--card-border)] text-xs font-semibold text-slate-600 dark:text-emerald-200 hover:bg-slate-100 dark:hover:bg-emerald-950"
                >
                  <Lock className="w-3 h-3" />
                  Lock
                </button>
              </div>
            )}
          </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs font-semibold">
            <span>{t.recipientEmail}</span>
            <input
              type="text"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
            />
          </label>

          <label className="space-y-1 text-xs font-semibold">
            <span>{t.ccEmails}</span>
            <input
              type="text"
              value={ccEmails}
              onChange={(e) => setCcEmails(e.target.value)}
              placeholder="cc@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
            />
          </label>

          <label className="space-y-1 text-xs font-semibold">
            <span>{t.emailProvider}</span>
            <select
              value={emailProvider}
              onChange={(e) =>
                setEmailProvider(e.target.value as "resend" | "smtp")
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
            >
              <option value="resend">Resend API (RESEND_API_KEY)</option>
              <option value="smtp">Custom SMTP</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold">
            <span>{t.autoSendDay}</span>
            <input
              type="number"
              min={1}
              max={28}
              value={autoSendDay}
              onChange={(e) => setAutoSendDay(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
            />
          </label>
        </div>

        {emailProvider === "smtp" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--card-border)]">
            <label className="space-y-1 text-xs font-semibold">
              <span>{t.smtpHost}</span>
              <input
                type="text"
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>{t.smtpPort}</span>
              <input
                type="number"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                placeholder="587"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>{t.smtpUser}</span>
              <input
                type="text"
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                placeholder="user@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
              />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span className="flex items-center justify-between gap-2">
                <span>{t.smtpPassword}</span>
                {hasSmtpPassword && (
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Saved in DB ✓
                  </span>
                )}
              </span>
              <input
                type="password"
                value={smtpPassword}
                onChange={(e) => setSmtpPassword(e.target.value)}
                placeholder={
                  hasSmtpPassword
                    ? "•••••••• (already saved — leave blank to keep)"
                    : "App password"
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-sm font-normal"
              />
            </label>
          </div>
        )}

        <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={autoSendMonthly}
            onChange={(e) => setAutoSendMonthly(e.target.checked)}
            className="w-4 h-4 accent-emerald-700 rounded"
          />
          <span>{t.autoSendMonthly}</span>
        </label>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--card-border)]">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition"
          >
            <Save className="w-4 h-4" />
            {t.save}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => handleSendEmail("test")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410] text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <Send className="w-3.5 h-3.5" />
            {t.sendTestEmail}
          </button>

          <div className="flex items-center gap-2 ms-auto">
            <input
              type="month"
              value={reportMonth}
              onChange={(e) => e.target.value && setReportMonth(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-[var(--card-border)] bg-[#faf8f3] dark:bg-[#071410] text-xs font-medium"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSendEmail("monthly")}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
            >
              <Mail className="w-3.5 h-3.5" />
              {t.sendMonthlyReportNow}
            </button>
          </div>
        </div>
      </form>
      )}

      {/* Email History Log */}
      <section className="rounded-2xl border border-[var(--card-border)] bg-white dark:bg-[#0c211a] shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--card-border)] flex items-center justify-between gap-2 font-bold text-sm text-emerald-950 dark:text-emerald-50">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>{t.emailHistory}</span>
          </div>
          {emailLogs.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/settings?clearLogs=all", {
                  method: "DELETE",
                });
                setEmailLogs([]);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-300/70 dark:border-red-800/60 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}
        </div>
        {emailLogs.length === 0 ? (
          <div className="p-5 text-sm text-slate-500">{t.noLogsYet}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#071410] text-slate-500">
                  <th className="px-4 py-2 text-start">Month</th>
                  <th className="px-4 py-2 text-start">To</th>
                  <th className="px-4 py-2 text-center">Status</th>
                  <th className="px-4 py-2 text-end">Sent At</th>
                  <th className="px-3 py-2 text-end"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--card-border)]">
                {emailLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-semibold">
                      {log.reportMonth}
                    </td>
                    <td className="px-4 py-2.5">{log.sentTo}</td>
                    <td className="px-4 py-2.5 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          log.status === "sent"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
                            : "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200"
                        }`}
                      >
                        {log.status}
                      </span>
                      {log.errorMessage && (
                        <div className="text-[10px] text-red-500 mt-0.5">
                          {log.errorMessage}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-end text-slate-500">
                      {new Date(log.sentAt).toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-end">
                      <button
                        type="button"
                        aria-label="Delete log"
                        onClick={async () => {
                          await fetch(`/api/settings?logId=${log.id}`, {
                            method: "DELETE",
                          });
                          setEmailLogs((prev) =>
                            prev.filter((item) => item.id !== log.id)
                          );
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
