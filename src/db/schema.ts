import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  date,
  timestamp,
  uniqueIndex,
  AnyPgColumn,
} from "drizzle-orm/pg-core";

export type DikrItemType =
  | "parent_checklist"
  | "checkbox"
  | "counter"
  | "numeric_total";

export const dikrItems = pgTable("dikr_items", {
  id: serial("id").primaryKey(),
  itemNumber: integer("item_number"), // 1-21 for main items, null for sub-items
  parentId: integer("parent_id").references((): AnyPgColumn => dikrItems.id, {
    onDelete: "cascade",
  }),
  subOrder: integer("sub_order"), // 1-21 for sub-items under #1
  titleMl: text("title_ml").notNull(),
  titleAr: text("title_ar"),
  type: text("type").$type<DikrItemType>().notNull(),
  targetCount: integer("target_count"),
  allowCounter: boolean("allow_counter").default(false).notNull(),
});

export const dailyLogs = pgTable(
  "daily_logs",
  {
    id: serial("id").primaryKey(),
    logDate: date("log_date").notNull(), // YYYY-MM-DD
    dikrItemId: integer("dikr_item_id")
      .notNull()
      .references(() => dikrItems.id, { onDelete: "cascade" }),
    currentCount: integer("current_count").default(0).notNull(),
    isCompleted: boolean("is_completed").default(false).notNull(),
    khatamSurah: integer("khatam_surah"),
    khatamAyah: integer("khatam_ayah"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("daily_logs_date_item_idx").on(table.logDate, table.dikrItemId),
  ]
);

export const appSettings = pgTable("app_settings", {
  id: serial("id").primaryKey(),
  uiLanguage: text("ui_language").$type<"en" | "ml" | "ar">().default("en").notNull(),
  pinHash: text("pin_hash"),
  recipientEmail: text("recipient_email").default("").notNull(),
  ccEmails: text("cc_emails"),
  emailProvider: text("email_provider").$type<"resend" | "smtp">().default("resend").notNull(),
  smtpHost: text("smtp_host"),
  smtpPort: integer("smtp_port").default(587),
  smtpUser: text("smtp_user"),
  smtpPassEncrypted: text("smtp_pass_encrypted"),
  autoSendMonthly: boolean("auto_send_monthly").default(false).notNull(),
  autoSendDay: integer("auto_send_day").default(1).notNull(),
  emailOtpHash: text("email_otp_hash"),
  emailOtpExpiresAt: timestamp("email_otp_expires_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const emailReportLogs = pgTable("email_report_logs", {
  id: serial("id").primaryKey(),
  reportMonth: text("report_month").notNull(), // e.g., '2026-12'
  sentTo: text("sent_to").notNull(),
  status: text("status").$type<"sent" | "failed">().notNull(),
  sentAt: timestamp("sent_at").defaultNow().notNull(),
  errorMessage: text("error_message"),
});

export type DikrItemRow = typeof dikrItems.$inferSelect;
export type DailyLogRow = typeof dailyLogs.$inferSelect;
export type AppSettingsRow = typeof appSettings.$inferSelect;
export type EmailReportLogRow = typeof emailReportLogs.$inferSelect;
