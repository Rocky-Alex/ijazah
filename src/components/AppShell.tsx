"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenCheck,
  Table2,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Languages,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { UiLanguage } from "@/lib/i18n";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { language, setLanguage, t, darkMode, toggleDarkMode } = useApp();

  const navItems = [
    { href: "/", label: t.navDaily, icon: BookOpenCheck },
    { href: "/register", label: t.navRegister, icon: Table2 },
    { href: "/analytics", label: t.navAnalytics, icon: BarChart3 },
    { href: "/settings", label: t.navSettings, icon: Settings },
  ];

  const langOptions: { code: UiLanguage; label: string }[] = [
    { code: "en", label: "EN" },
    { code: "ml", label: "ML" },
    { code: "ar", label: "AR" },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-e border-[var(--card-border)] bg-white/90 dark:bg-[#091a14]/95 backdrop-blur-md z-30">
        <div className="p-5 border-b border-[var(--card-border)] flex items-center gap-3">
          <img
            src="/icons/icon%20256xp.ico"
            alt="Ijazah"
            className="w-10 h-10 rounded-xl object-cover shadow-sm border border-[#d4af37]/40 shrink-0"
          />
          <div>
            <div className="text-lg font-bold tracking-tight text-emerald-950 dark:text-emerald-50">
              {t.appName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-emerald-300/70 leading-tight">
              {t.tagline}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-emerald-900 text-white shadow-sm dark:bg-emerald-700"
                    : "text-slate-700 dark:text-emerald-100/80 hover:bg-emerald-900/5 dark:hover:bg-emerald-500/10"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--card-border)] space-y-3">
          {/* Language Switcher */}
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-emerald-300/70">
              <Languages className="w-3.5 h-3.5" />
              UI
            </span>
            <div className="flex rounded-lg bg-slate-100 dark:bg-[#071410] p-0.5 border border-[var(--card-border)]">
              {langOptions.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  className={`px-2 py-1 text-xs font-semibold rounded-md transition ${
                    language === opt.code
                      ? "bg-emerald-800 text-white"
                      : "text-slate-600 dark:text-emerald-200/70 hover:text-emerald-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleDarkMode}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--card-border)] bg-slate-50/70 dark:bg-[#071410] text-xs font-medium text-slate-700 dark:text-emerald-100 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition"
          >
            <span>{darkMode ? t.lightMode : t.darkMode}</span>
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-emerald-800" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-[var(--card-border)] bg-white/90 dark:bg-[#091a14]/95 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <img
            src="/icons/icon%20256xp.ico"
            alt="Ijazah"
            className="w-8 h-8 rounded-lg object-cover border border-[#d4af37]/40 shrink-0"
          />
          <span className="font-bold text-base text-emerald-950 dark:text-emerald-50">
            {t.appName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 dark:bg-[#071410] p-0.5 border border-[var(--card-border)]">
            {langOptions.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                className={`px-2 py-0.5 text-[11px] font-semibold rounded transition ${
                  language === opt.code
                    ? "bg-emerald-800 text-white"
                    : "text-slate-600 dark:text-emerald-200/70"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle dark mode"
            className="p-2 rounded-lg border border-[var(--card-border)] bg-slate-50 dark:bg-[#071410]"
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-emerald-800" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:ps-64 pb-20 md:pb-8">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--card-border)] bg-white/95 dark:bg-[#091a14]/95 backdrop-blur-md flex justify-around py-1.5 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition ${
                active
                  ? "text-emerald-800 dark:text-emerald-300 font-semibold"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon
                className={`w-5 h-5 ${
                  active ? "text-emerald-700 dark:text-emerald-300" : ""
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
