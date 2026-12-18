export type UiLanguage = "en" | "ml" | "ar";

export interface UiTranslations {
  appName: string;
  tagline: string;
  navDaily: string;
  navRegister: string;
  navAnalytics: string;
  navSettings: string;
  today: string;
  previousDay: string;
  nextDay: string;
  completedOf: string;
  fatihaTitle: string;
  recitedBtn: string;
  recitedDone: string;
  tapToCount: string;
  target: string;
  openTasbih: string;
  enterTotal: string;
  save: string;
  saved: string;
  saving: string;
  reset: string;
  undo: string;
  close: string;
  markComplete: string;
  completed: string;
  pending: string;
  inProgress: string;
  monthlyRegister: string;
  exportCsv: string;
  exportPdf: string;
  printReport: string;
  dateCol: string;
  totalRow: string;
  legendToggle: string;
  analyticsTitle: string;
  totalTicks: string;
  monthlyCompletion: string;
  currentStreak: string;
  bestStreak: string;
  days: string;
  salawatTotal: string;
  astaghfirullahTotal: string;
  itemBreakdown: string;
  completionChart: string;
  settingsTitle: string;
  languageSettings: string;
  emailSettings: string;
  recipientEmail: string;
  ccEmails: string;
  emailProvider: string;
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPassword: string;
  autoSendMonthly: string;
  autoSendDay: string;
  sendTestEmail: string;
  sendMonthlyReportNow: string;
  emailHistory: string;
  pinLockTitle: string;
  setPin: string;
  removePin: string;
  enterPin: string;
  unlock: string;
  wrongPin: string;
  darkMode: string;
  lightMode: string;
  dbNotConfigured: string;
  noLogsYet: string;
  salawatModalHint: string;
  quickAdd: string;
  manualEntry: string;
  pageNumber: string;
  savePage: string;
  saveAyah: string;
  continuedFrom: string;
  khatamComplete: string;
  surahLabel: string;
  ayahLabel: string;
  selectSurah: string;
  ayahsWord: string;
  markAllFatiha: string;
  clearAllFatiha: string;
  clear: string;
}

const en: UiTranslations = {
  appName: "Ijazah",
  tagline: "Daily Dikr, Fatiha & Salawat Logbook",
  navDaily: "Daily",
  navRegister: "Register",
  navAnalytics: "Analytics",
  navSettings: "Settings",
  today: "Today",
  previousDay: "Previous day",
  nextDay: "Next day",
  completedOf: "completed",
  fatihaTitle: "Fatiha (21 Sub-Items)",
  recitedBtn: "ഓതി",
  recitedDone: "ഓതി ✓",
  tapToCount: "Tap to Count",
  target: "Target",
  openTasbih: "Tasbih",
  enterTotal: "Enter total",
  save: "Save",
  saved: "Saved",
  saving: "Saving...",
  reset: "Reset",
  undo: "Undo",
  close: "Close",
  markComplete: "Mark Complete",
  completed: "Completed",
  pending: "Pending",
  inProgress: "In Progress",
  monthlyRegister: "Monthly Register",
  exportCsv: "Export CSV",
  exportPdf: "Export PDF",
  printReport: "Print / Preview",
  dateCol: "Date",
  totalRow: "Total",
  legendToggle: "Items Legend (1–21)",
  analyticsTitle: "Reports & Analytics",
  totalTicks: "Total Ticks (✓)",
  monthlyCompletion: "Monthly Completion",
  currentStreak: "Current Streak",
  bestStreak: "Best Streak",
  days: "days",
  salawatTotal: "Salawat (#18) Total",
  astaghfirullahTotal: "Astaghfirullah (#17)",
  itemBreakdown: "Item-by-Item Breakdown (1–21)",
  completionChart: "Completion by Item",
  settingsTitle: "Settings & Automation",
  languageSettings: "Interface Language",
  emailSettings: "Email Report Configuration",
  recipientEmail: "Recipient Email(s)",
  ccEmails: "CC Emails (optional)",
  emailProvider: "Delivery Provider",
  smtpHost: "SMTP Host",
  smtpPort: "SMTP Port",
  smtpUser: "SMTP Username",
  smtpPassword: "SMTP Password",
  autoSendMonthly: "Auto-send previous month's report monthly",
  autoSendDay: "Day of month to auto-send (1–28)",
  sendTestEmail: "Send Test Email",
  sendMonthlyReportNow: "Send Monthly Report Now",
  emailHistory: "Email History Log",
  pinLockTitle: "Personal PIN Lock (Optional)",
  setPin: "Set 4+ Digit PIN",
  removePin: "Remove PIN",
  enterPin: "Enter PIN to unlock Ijazah",
  unlock: "Unlock",
  wrongPin: "Incorrect PIN. Please try again.",
  darkMode: "Dark Mode",
  lightMode: "Light Mode",
  dbNotConfigured:
    "Neon PostgreSQL is not configured yet. Add DATABASE_URL to your .env file and run npm run db:push && npm run db:seed.",
  noLogsYet: "No email logs yet.",
  salawatModalHint: "Enter today's total or add increments",
  quickAdd: "Quick Add",
  manualEntry: "Manual Total",
  pageNumber: "Page No.",
  savePage: "Save Page",
  saveAyah: "Save Ayah",
  continuedFrom: "Continued from Page",
  khatamComplete: "Khatam Complete",
  surahLabel: "Surah",
  ayahLabel: "Ayah",
  selectSurah: "Select Surah (1–114)",
  ayahsWord: "Ayahs",
  markAllFatiha: "Mark All 21 Recited (ഓതി)",
  clearAllFatiha: "All 21 Recited ✓ (Unmark All)",
  clear: "Clear",
};

const ml: UiTranslations = {
  appName: "ഇജാസ (Ijazah)",
  tagline: "ദൈനംദിന ദിക്ർ, ഫാത്തിഹ, സ്വലാത്ത് ലോഗ്ബുക്ക്",
  navDaily: "ദൈനംദിനം",
  navRegister: "രജിസ്റ്റർ",
  navAnalytics: "റിപ്പോർട്ടുകൾ",
  navSettings: "സെറ്റിംഗ്സ്",
  today: "ഇന്ന്",
  previousDay: "മുമ്പത്തെ ദിവസം",
  nextDay: "അടുത്ത ദിവസം",
  completedOf: "പൂർത്തിയായി",
  fatihaTitle: "ഫാത്തിഹ (21 ഇനങ്ങൾ)",
  recitedBtn: "ഓതി",
  recitedDone: "ഓതി ✓",
  tapToCount: "എണ്ണാൻ ടാപ്പ് ചെയ്യുക",
  target: "ലക്ഷ്യം",
  openTasbih: "തസ്ബീഹ്",
  enterTotal: "ആകെ എണ്ണം നൽകുക",
  save: "സേവ്",
  saved: "സേവ് ചെയ്തു",
  saving: "സേവ് ചെയ്യുന്നു...",
  reset: "റീസെറ്റ്",
  undo: "തിരികെ",
  close: "അടയ്ക്കുക",
  markComplete: "പൂർത്തിയാക്കുക",
  completed: "പൂർത്തിയായി",
  pending: "ബാക്കിയുണ്ട്",
  inProgress: "പുരോഗതിയിൽ",
  monthlyRegister: "മാസാന്ത രജിസ്റ്റർ",
  exportCsv: "CSV എക്സ്പോർട്ട്",
  exportPdf: "PDF എക്സ്പോർട്ട്",
  printReport: "പ്രിന്റ് / പ്രിവ്യൂ",
  dateCol: "തീയതി",
  totalRow: "ആകെ",
  legendToggle: "ഇനങ്ങളുടെ പട്ടിക (1–21)",
  analyticsTitle: "റിപ്പോർട്ടുകളും വിശകലനവും",
  totalTicks: "ആകെ ടിക് (✓)",
  monthlyCompletion: "മാസാന്ത പൂർത്തീകരണം",
  currentStreak: "നിലവിലെ തുടർച്ച",
  bestStreak: "മികച്ച തുടർച്ച",
  days: "ദിവസം",
  salawatTotal: "സ്വലാത്ത് (#18) ആകെ",
  astaghfirullahTotal: "അസ്തഗ്ഫിറുള്ള (#17)",
  itemBreakdown: "ഓരോ ഇനത്തിന്റെയും വിശദാംശം (1–21)",
  completionChart: "ഇനം തിരിച്ചുള്ള പൂർത്തീകരണം",
  settingsTitle: "സെറ്റിംഗ്സ് & ഇമെയിൽ",
  languageSettings: "ആപ്പ് ഭാഷ",
  emailSettings: "ഇമെയിൽ റിപ്പോർട്ട് ക്രമീകരണം",
  recipientEmail: "ലഭിക്കേണ്ട ഇമെയിൽ",
  ccEmails: "CC ഇമെയിലുകൾ",
  emailProvider: "ഇമെയിൽ പ്രൊവൈഡർ",
  smtpHost: "SMTP ഹോസ്റ്റ്",
  smtpPort: "SMTP പോർട്ട്",
  smtpUser: "SMTP യൂസർ",
  smtpPassword: "SMTP പാസ്‌വേഡ്",
  autoSendMonthly: "എല്ലാ മാസവും റിപ്പോർട്ട് സ്വയമേവ അയക്കുക",
  autoSendDay: "അയക്കേണ്ട തീയതി (1–28)",
  sendTestEmail: "ടെസ്റ്റ് ഇമെയിൽ അയക്കുക",
  sendMonthlyReportNow: "മാസാന്ത റിപ്പോർട്ട് ഇപ്പോൾ അയക്കുക",
  emailHistory: "ഇമെയിൽ ചരിത്രം",
  pinLockTitle: "പിൻ ലോക്ക് (ഐച്ഛികം)",
  setPin: "പിൻ സെറ്റ് ചെയ്യുക",
  removePin: "പിൻ നീക്കം ചെയ്യുക",
  enterPin: "തുറക്കാൻ പിൻ നൽകുക",
  unlock: "തുറക്കുക",
  wrongPin: "തെറ്റായ പിൻ. വീണ്ടും ശ്രമിക്കുക.",
  darkMode: "ഡാർക്ക് മോഡ്",
  lightMode: "ലൈറ്റ് മോഡ്",
  dbNotConfigured:
    "Neon PostgreSQL ബന്ധിപ്പിച്ചിട്ടില്ല. .env ഫയലിൽ DATABASE_URL ചേർക്കുക.",
  noLogsYet: "ഇമെയിൽ ചരിത്രം ഇതുവരെ ഇല്ല.",
  salawatModalHint: "ഇന്നത്തെ ആകെ എണ്ണം നൽകുക അല്ലെങ്കിൽ കൂട്ടിച്ചേർക്കുക",
  quickAdd: "വേഗത്തിൽ ചേർക്കുക",
  manualEntry: "ആകെ എണ്ണം",
  pageNumber: "പേജ് നമ്പർ",
  savePage: "പേജ് സേവ്",
  saveAyah: "ആയത്ത് സേവ്",
  continuedFrom: "തുടർച്ച (പേജ്)",
  khatamComplete: "ഖത്തം പൂർത്തിയായി",
  surahLabel: "സൂറത്ത്",
  ayahLabel: "ആയത്ത്",
  selectSurah: "സൂറത്ത് തിരഞ്ഞെടുക്കുക (1–114)",
  ayahsWord: "ആയത്തുകൾ",
  markAllFatiha: "21 എണ്ണവും ഒറ്റയടിക്ക് ഓതി",
  clearAllFatiha: "21 എണ്ണവും ഓതി ✓ (ഒഴിവാക്കുക)",
  clear: "ക്ലിയർ",
};

const ar: UiTranslations = {
  appName: "إجازة (Ijazah)",
  tagline: "سجل الأذكار والفاتحة والصلوات اليومي",
  navDaily: "اليومي",
  navRegister: "السجل",
  navAnalytics: "التقارير",
  navSettings: "الإعدادات",
  today: "اليوم",
  previousDay: "اليوم السابق",
  nextDay: "اليوم التالي",
  completedOf: "مكتمل",
  fatihaTitle: "الفاتحة (٢١ فرعاً)",
  recitedBtn: "ഓതി",
  recitedDone: "ഓതി ✓",
  tapToCount: "اضغط للتسبيح",
  target: "الهدف",
  openTasbih: "مسبحة",
  enterTotal: "أدخل المجموع",
  save: "حفظ",
  saved: "تم الحفظ",
  saving: "جارٍ الحفظ...",
  reset: "إعادة",
  undo: "تراجع",
  close: "إغلاق",
  markComplete: "إتمام",
  completed: "مكتمل",
  pending: "قيد الانتظار",
  inProgress: "جارٍ",
  monthlyRegister: "السجل الشهري",
  exportCsv: "تصدير CSV",
  exportPdf: "تصدير PDF",
  printReport: "معاينة / طباعة",
  dateCol: "التاريخ",
  totalRow: "المجموع",
  legendToggle: "دليل البنود (١–٢١)",
  analyticsTitle: "التقارير والإحصائيات",
  totalTicks: "مجموع الإنجاز (✓)",
  monthlyCompletion: "نسبة الإنجاز الشهري",
  currentStreak: "السلسلة الحالية",
  bestStreak: "أفضل سلسلة",
  days: "أيام",
  salawatTotal: "مجموع الصلاة (#18)",
  astaghfirullahTotal: "الاستغفار (#17)",
  itemBreakdown: "تفصيل كل بند (١–٢١)",
  completionChart: "الإنجاز حسب البند",
  settingsTitle: "الإعدادات والأتمتة",
  languageSettings: "لغة الواجهة",
  emailSettings: "إعدادات تقارير البريد",
  recipientEmail: "البريد المستلم",
  ccEmails: "نسخة (CC)",
  emailProvider: "مزود البريد",
  smtpHost: "خادم SMTP",
  smtpPort: "منفذ SMTP",
  smtpUser: "اسم المستخدم SMTP",
  smtpPassword: "كلمة مرور SMTP",
  autoSendMonthly: "إرسال تقرير الشهر السابق تلقائياً",
  autoSendDay: "يوم الإرسال الشهري (١–٢٨)",
  sendTestEmail: "إرسال بريد تجريبي",
  sendMonthlyReportNow: "إرسال التقرير الشهري الآن",
  emailHistory: "سجل الرسائل المرسلة",
  pinLockTitle: "قفل برمز PIN (اختياري)",
  setPin: "تعيين رمز PIN",
  removePin: "إزالة الرمز",
  enterPin: "أدخل الرمز لفتح التطبيق",
  unlock: "فتح",
  wrongPin: "الرمز غير صحيح.",
  darkMode: "الوضع الداكن",
  lightMode: "الوضع الفاتح",
  dbNotConfigured:
    "قاعدة بيانات Neon غير مهيأة بعد. أضف DATABASE_URL في ملف .env.",
  noLogsYet: "لا توجد رسائل مسجلة بعد.",
  salawatModalHint: "أدخل مجموع اليوم أو أضف بالضغط",
  quickAdd: "إضافة سريعة",
  manualEntry: "إدخال يدوي",
  pageNumber: "رقم الصفحة",
  savePage: "حفظ الصفحة",
  saveAyah: "حفظ الآية",
  continuedFrom: "متابعة من صفحة",
  khatamComplete: "إتمام الختمة",
  surahLabel: "السورة",
  ayahLabel: "الآية",
  selectSurah: "اختر السورة (١–١١٤)",
  ayahsWord: "آيات",
  markAllFatiha: "تحديد الكل ٢١ (ഓതി)",
  clearAllFatiha: "تمت قراءة ٢١ ✓ (إلغاء الكل)",
  clear: "مسح",
};

export const UI_TRANSLATIONS: Record<UiLanguage, UiTranslations> = {
  en,
  ml,
  ar,
};
