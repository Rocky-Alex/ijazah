# Ijazah — Personal Daily Dikr, Fatiha, Salawat & Surah Logbook (v2.0.0)

**Live Web App:** https://ijazahth.vercel.app/

---

## 1. Key Features

- **Single-User Personal Workspace:**
  - Distraction-free daily tracking with optional **PIN Lock** in Settings.
  - Persistent cloud storage in **Neon PostgreSQL** using `@neondatabase/serverless` and **Drizzle ORM**.
- **Interface Languages (i18n) & Typography:**
  - Switchable UI language: **English (Default)**, **Malayalam**, and **Arabic**.
  - Exact Malayalam (`Noto Sans Malayalam`) and Arabic (`Amiri`, `dir="rtl"`) texts for all 21 Fatihas and items `#2`–`#21` remain **100% unaltered**.
  - Calm Islamic geometric theme (deep emerald, warm cream, gold accents) with **Dark Mode** toggle.
- **21-Fatiha "ഓതി" (Recited) Workflow (`#1 ഫാത്തിഹ`):**
  - Displays all **21 sub-items (`1.1`–`1.21`)** with individual **"ഓതി"** buttons.
  - Real-time progress (`1/21`–`20/21`) and automatic **`✓`** completion only when all `21/21` are recited.
  - Includes a **Mark All 21 Recited (ഓതി)** quick-select button below item `1.21`.
- **Daily Dikr, Salawat & Tasbih Counter (`#2`–`#21`):**
  - Interactive **Tasbih Counter Modal** with haptic feedback, `+1` / `+10` / `+100` / `+1000` quick increments, manual total input (for `#18 സ്വലാത്ത്`), and instant database auto-save.
  - `#5` (നാരിയത്ത് സ്വലാത്ത്) and `#6` (താജ് സ്വലാത്ത്) configured with target count `11`.
  - `#13`–`#17` rendered in pure Arabic script.
- **Quran Khatam Tracker (`#19 ഖത്തം`):**
  - Two linked dropdowns for all **114 Surahs** and dynamic **Ayah numbers** (`Save Ayah`).
  - **Page Number** tracking (`Save Page`) with automatic **next-day continuity**.
  - **Last-saved-wins** logic (Ayah or Page) + **Clear** button.
  - Explicit **Khatam Complete (`✓`)** button (saving Ayah or Page never auto-completes Khatam).
- **Monthly Register Data Table (`/register`):**
  - Traditional `1–31` × `1–21` monthly logbook grid with pinned sticky `Date` column.
  - Second header row displaying each Dikr's name directly below columns `1`–`21`, with uniform column widths (`#18 സ്വലാത്ത്` wider for large totals).
  - Interactive cell editing, column totals footer, collapsible legend, and **CSV / PDF / Print HTML** export.
- **Reports, Analytics & Email Automation (`/analytics`, `/settings`):**
  - Summary cards (Total Ticks, Completion %, Current & Best Streaks, Salawat & Astaghfirullah totals), Recharts bar chart, and item-by-item breakdown.
  - **Email Reports:** Send Test Email, Send Monthly Report Now (HTML + CSV + PDF attachments), and Cron Auto-Send (`/api/cron/monthly-report`) via **Custom SMTP** or **Resend API**.
  - **Persistent SMTP Password:** Saved encrypted in Neon PostgreSQL (`Saved in DB ✓`) so you never need to re-enter it.
  - **Email OTP Security:** Email Report Configuration is protected by a **6-digit Email OTP** (with **Copy OTP** & **Verify & Unlock** email buttons) and **auto-locks after 45 seconds**.
  - **Email History Log:** View sent/failed logs with **Delete** and **Clear All** controls.

---

## 2. Cross-Platform Apps & Installers (Version 2)

- **Web / PWA:** Open https://ijazahth.vercel.app/ on any browser, or install directly via Chrome (**Install App**) / Safari (**Share → Add to Home Screen**).
- **Windows Desktop Installer:** Download **`Ijazah-Setup-v2.exe`** from GitHub Releases (`v2.0.0`) or Settings to install into `C:\Program Files\Ijazah` with **Start Menu** and **Desktop** shortcuts.
- **Android App:** Download **`Ijazah-Android-v2.apk`** from GitHub Releases (`v2.0.0`) or Settings.
- **iPhone App:** Install via Safari PWA or sideload **`Ijazah-iOS-v2.ipa`** from GitHub Releases (`v2.0.0`).
- **GitHub Auto-Update:** Check and pull updates directly from **Settings → Check for Updates**.

---

## 3. Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts
- **Database:** Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM
- **Desktop & Mobile:** Electron + electron-builder (Windows `.exe`), Capacitor (Android `.apk` / iOS `.ipa`), PWA
- **Reports & Email:** jsPDF, jspdf-autotable, Nodemailer, Resend

---

## 4. Local Development Setup

1. Clone the repository and install dependencies:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env` and configure `DATABASE_URL` (Neon PostgreSQL):
   ```powershell
   npm run db:push
   npm run db:seed
   ```
3. Start the development server (auto-detects LAN IP for mobile testing):
   ```powershell
   npm run dev
   ```

---

## 5. Version 2 (`v2.0.0`) Changelog

- Updated live deployment URL to `https://ijazahth.vercel.app/`.
- Added **Email OTP** protection for Email Report Configuration with **45-second auto-lock** countdown.
- Upgraded branded **Ijazah** email templates with embedded PNG logo (`cid:ijazah-logo`), **Copy OTP** button (`/copy-otp`), and full-width responsive Monthly Register HTML table.
- Added **Delete** and **Clear All** buttons for **Email History Log**.
- Added **Clear** button and last-saved-wins (`Save Ayah` vs `Save Page`) logic on **#19 ഖത്തം**.
- Added native **Windows Installer** (`Ijazah-Setup-v2.exe` for `C:\Program Files\Ijazah`), **Android APK** (`Ijazah-Android-v2.apk`), and **iOS IPA** (`Ijazah-iOS-v2.ipa`) build pipelines.
