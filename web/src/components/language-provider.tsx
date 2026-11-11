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
  /**
   * The overarching web app shell language is strictly English ('en')
   * as per user directive. Navigation, photography guidelines, camera viewfinder HUD,
   * crop selector filters, and admin dashboard remain in English.
   */
  appLanguage: "en";

  /**
   * Scoped bilingual language for diagnostic findings, vernacular naming,
   * and IPM remediation suggestions. Defaults to 'en', can be toggled to 'fil'.
   */
  diagnosticLanguage: Language;
  setDiagnosticLanguage: (lang: Language) => void;
  toggleDiagnosticLanguage: () => void;

  /**
   * Global web app shell translation function `t`:
   * Always translates web app shell keys using English ("en") as the default
   * single web app shell language.
   */
  t: (key: TranslationKey | string, fallback?: string) => string;

  /**
   * Scoped translation function `tDiagnostic`:
   * Translates diagnostic findings, botanical taxonomy, and remedy suggestions
   * using `diagnosticLanguage`.
   */
  tDiagnostic: (key: TranslationKey | string, fallback?: string) => string;

  /**
   * Backward-compatibility aliases:
   * `language` points to `diagnosticLanguage` so components displaying results/remedies
   * that currently use `language` will respect the findings/remedy toggle,
   * while `setLanguage` points to `setDiagnosticLanguage`.
   */
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
}

const STORAGE_KEY = "croplens_diagnostic_lang";
const LEGACY_STORAGE_KEY = "croplens_lang";

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  children,
  initialLanguage = "en",
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  // Hydration-safe initial state: always start with 'en' to match server-rendered markup
  const [diagnosticLanguage, setDiagnosticLanguageState] = useState<Language>("en");
  const [isHydrated, setIsHydrated] = useState(false);

  // Allow explicit initialLanguage override for SSR test rendering
  const activeDiagnosticLang = initialLanguage !== "en" ? initialLanguage : diagnosticLanguage;

  // Sync with localStorage on client mount without causing hydration mismatch
  useEffect(() => {
    try {
      const stored = (localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEY)) as Language | null;
      if (stored === "en" || stored === "fil") {
        setDiagnosticLanguageState(stored);
      }
      if (typeof document !== "undefined") {
        document.documentElement.lang = "en";
      }
    } catch (err) {
      console.warn("Unable to access localStorage for diagnostic language preference:", err);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setDiagnosticLanguage = useCallback((newLang: Language) => {
    setDiagnosticLanguageState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
      localStorage.setItem(LEGACY_STORAGE_KEY, newLang);
    } catch (err) {
      console.warn("Unable to persist diagnostic language preference:", err);
    }
  }, []);

  const toggleDiagnosticLanguage = useCallback(() => {
    setDiagnosticLanguageState((prev) => {
      const next: Language = prev === "en" ? "fil" : "en";
      try {
        localStorage.setItem(STORAGE_KEY, next);
        localStorage.setItem(LEGACY_STORAGE_KEY, next);
      } catch (err) {
        console.warn("Unable to persist diagnostic language toggle:", err);
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey | string, fallback?: string): string => {
      return translate(key, "en", fallback);
    },
    []
  );

  const tDiagnostic = useCallback(
    (key: TranslationKey | string, fallback?: string): string => {
      return translate(key, activeDiagnosticLang, fallback);
    },
    [activeDiagnosticLang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      appLanguage: "en",
      diagnosticLanguage: activeDiagnosticLang,
      setDiagnosticLanguage,
      toggleDiagnosticLanguage,
      t,
      tDiagnostic,
      language: activeDiagnosticLang,
      setLanguage: setDiagnosticLanguage,
      toggleLanguage: toggleDiagnosticLanguage,
    }),
    [activeDiagnosticLang, setDiagnosticLanguage, toggleDiagnosticLanguage, t, tDiagnostic]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

/**
 * Hook to consume the LanguageContext.
 * Guaranteed to provide the app shell language ('en'), diagnosticLanguage ('en' | 'fil'),
 * and translation helpers (t for app shell, tDiagnostic for findings/remedies).
 */
export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a <LanguageProvider>");
  }
  return context;
}
