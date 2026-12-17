"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { UI_TRANSLATIONS, UiLanguage, UiTranslations } from "@/lib/i18n";
import { Lock } from "lucide-react";

interface AppContextValue {
  language: UiLanguage;
  setLanguage: (lang: UiLanguage) => void;
  t: UiTranslations;
  darkMode: boolean;
  toggleDarkMode: () => void;
  isRtl: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<UiLanguage>("en");
  const [darkMode, setDarkMode] = useState(false);
  const [pinRequired, setPinRequired] = useState(false);
  const [pinUnlocked, setPinUnlocked] = useState(true);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    const savedLang = localStorage.getItem("ijazah-lang") as UiLanguage | null;
    if (savedLang && ["en", "ml", "ar"].includes(savedLang)) {
      setLanguageState(savedLang);
    }

    const savedTheme = localStorage.getItem("ijazah-theme");
    const prefersDark =
      savedTheme === "dark" ||
      (!savedTheme &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    setDarkMode(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);

    // Register Service Worker for PWA
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Check settings from API (language + optional PIN lock)
    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.settings) return;
        if (
          !savedLang &&
          data.settings.uiLanguage &&
          ["en", "ml", "ar"].includes(data.settings.uiLanguage)
        ) {
          setLanguageState(data.settings.uiLanguage);
        }
        if (data.settings.hasPin) {
          const unlocked = sessionStorage.getItem("ijazah-pin-unlocked") === "1";
          setPinRequired(true);
          setPinUnlocked(unlocked);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback((lang: UiLanguage) => {
    setLanguageState(lang);
    localStorage.setItem("ijazah-lang", lang);
    fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uiLanguage: lang }),
    }).catch(() => {});
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("ijazah-theme", next ? "dark" : "light");
      return next;
    });
  }, []);

  const t = UI_TRANSLATIONS[language];
  const isRtl = language === "ar";

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPinError(false);
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_pin", pin: pinInput }),
    });
    const data = await res.json();
    if (data.valid) {
      sessionStorage.setItem("ijazah-pin-unlocked", "1");
      setPinUnlocked(true);
      setPinInput("");
    } else {
      setPinError(true);
    }
  }

  return (
    <AppContext.Provider
      value={{ language, setLanguage, t, darkMode, toggleDarkMode, isRtl }}
    >
      {pinRequired && !pinUnlocked ? (
        <div className="min-h-screen flex items-center justify-center p-4 bg-[#faf8f3] dark:bg-[#071410]">
          <form
            onSubmit={handlePinSubmit}
            className="w-full max-w-sm rounded-2xl border border-emerald-900/15 dark:border-emerald-500/20 bg-white dark:bg-[#0c211a] p-6 shadow-xl text-center space-y-4"
          >
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-900/10 dark:bg-emerald-500/15 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-emerald-950 dark:text-emerald-50">
              {t.appName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.enterPin}
            </p>
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              autoFocus
              className="w-full text-center text-2xl tracking-[0.4em] px-4 py-3 rounded-xl border border-slate-300 dark:border-emerald-800 bg-slate-50 dark:bg-[#071410] focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            {pinError && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {t.wrongPin}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold transition"
            >
              {t.unlock}
            </button>
          </form>
        </div>
      ) : (
        <div dir={isRtl ? "rtl" : "ltr"}>{children}</div>
      )}
    </AppContext.Provider>
  );
}
