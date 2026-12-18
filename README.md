# Ijazah — Changelog & Documentation

**Live Web App:** https://ijazahth.vercel.app/  
**Repository:** https://github.com/Rocky-Alex/ijazah  

---

## Changelog

### Version 2 (`v2.0.0`) — Latest
- **Live Domain Migration:** Updated all web, desktop, mobile, and email links from `ijazah-eight.vercel.app` to `https://ijazahth.vercel.app/`.
- **Email OTP Security & 45-Second Auto-Lock:**
  - Protected **Email Report Configuration** behind a 6-digit Email OTP verification flow.
  - Added automatic **45-second countdown lock** (`Auto-locks in 45s`) after unlocking, plus a manual **Lock** button.
- **Persistent SMTP Password:**
  - Encrypted SMTP password stays saved in Neon PostgreSQL (`Saved in DB ✓`) so you never need to re-enter it when sending test or monthly emails.
- **Branded Email Templates & Copy OTP:**
  - Upgraded OTP, Test, and Monthly Report emails with the emerald/cream/gold **Ijazah** theme and embedded PNG logo (`cid:ijazah-logo`).
  - Added a **Copy OTP** button (`/copy-otp`) and **Verify & Unlock in Ijazah →** button directly inside OTP emails.
  - Fixed Monthly Report HTML table layout to display all `1–21` columns full-width without clipping.
- **Email History Log Management:**
  - Added per-row **Delete** and header **Clear All** buttons in **Email History Log**.
- **Quran Khatam (`#19 ഖത്തം`) Enhancements:**
  - Added a **Clear** button in Row 3 alongside **Khatam Complete**.
  - Added **last-saved-wins** logic so clicking **Save Ayah** or **Save Page** records only the last saved entry in the Monthly Register.
- **Version 2 Installers & Pipelines:**
  - Built `Ijazah-Setup-v2.exe` (Windows NSIS installer for `C:\Program Files\Ijazah` with Start Menu & Desktop shortcuts).
  - Updated GitHub Actions workflows to build `Ijazah-Android-v2.apk` and `Ijazah-iOS-v2.ipa` for Release `v2.0.0`.
  - Updated Settings version badge to `v2 (2.0.0)`.

---

### Version 1 (`v1.0.0`) — Initial Release
- **21-Fatiha "ഓതി" (Recited) Workflow (`#1 ഫാത്തിഹ`):**
  - Added all 21 sub-items (`1.1`–`1.21`) in unaltered Malayalam with individual **"ഓതി"** buttons, `1/21`–`21/21` progress, **`✓`** completion rule, and a **Mark All 21 Recited** button.
- **Daily Dikr, Salawat & Tasbih Tracker (`#2`–`#21`):**
  - Added all 21 items with unaltered Malayalam and Arabic (`Amiri`, `dir="rtl"`) texts.
  - Configured `#5` (നാരിയത്ത് സ്വലാത്ത്) and `#6` (താജ് സ്വലാത്ത്) with target `11`, and `#13`–`#17` in pure Arabic.
  - Added interactive **Tasbih Counter Modal** with haptic feedback, `+1` / `+10` / `+100` / `+1000` buttons, and manual total entry for `#18 സ്വലാത്ത്`.
- **Quran Khatam (`#19 ഖത്തം`) Tracker:**
  - Added linked **114 Surahs** & **Ayah number** dropdowns, **Page Number** tracking, and **next-day continuity**.
- **Monthly Register (`1–31` × `1–21`) & Analytics:**
  - Built traditional logbook grid with sticky `Date` column, vertical Dikr name sub-headers, uniform column widths (`#18` wider), totals footer, and **CSV / PDF / Print HTML** exports.
  - Added Analytics Dashboard with summary cards, streaks, Recharts bar chart, and item-by-item breakdown.
- **Localization, Theme & Security:**
  - Added **English**, **Malayalam**, and **Arabic** UI switcher, **Dark Mode** toggle, optional **PIN Lock**, and **PWA** support.
  - Connected **Neon PostgreSQL** (`@neondatabase/serverless` + Drizzle ORM) and **GitHub Auto-Update** checker in Settings.
  - Built initial `v1.0.0` Desktop (`.exe`), Android (`.apk`), and iOS (`.ipa`) setups.

---

## Quick Setup (Local Development)

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Configure `.env` (copy `.env.example` and set `DATABASE_URL`):
   ```powershell
   npm run db:push
   npm run db:seed
   ```
3. Run the development server:
   ```powershell
   npm run dev
   ```
