"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { Language, TranslationKey, translate } from "@/lib/i18n";

export interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey | string, fallback?: string) => string;
}

const STORAGE_KEY = "croplens_lang";

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Hydration-safe initial state: always start with 'en' to match server-rendered markup
  const [language, setLanguageState] = useState<Language>("en");
  const [isHydrated, setIsHydrated] = useState(false);

  // Sync with localStorage on client mount without causing hydration mismatch
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as Language | null;
      if (stored === "en" || stored === "fil") {
        setLanguageState(stored);
        if (typeof document !== "undefined") {
          document.documentElement.lang = stored;
        }
      } else if (typeof document !== "undefined") {
        document.documentElement.lang = "en";
      }
    } catch (err) {
      // Storage access might fail in privacy-restricted browser modes
      console.warn("Unable to access localStorage for language preference:", err);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setLanguage = useCallback((newLang: Language) => {
    setLanguageState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
      if (typeof document !== "undefined") {
        document.documentElement.lang = newLang;
      }
    } catch (err) {
      console.warn("Unable to persist language preference:", err);
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === "en" ? "fil" : "en";
      try {
        localStorage.setItem(STORAGE_KEY, next);
        if (typeof document !== "undefined") {
          document.documentElement.lang = next;
        }
      } catch (err) {
        console.warn("Unable to persist language toggle:", err);
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey | string, fallback?: string): string => {
      return translate(key, language, fallback);
    },
    [language]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t,
    }),
    [language, setLanguage, toggleLanguage, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

/**
 * Hook to consume the LanguageContext.
 * Guaranteed to provide the active language ('en' | 'fil') and translation helper.
 */
export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a <LanguageProvider>");
  }
  return context;
}
