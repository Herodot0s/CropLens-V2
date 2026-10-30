"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";

export interface SunlightModeContextValue {
  isSunlightMode: boolean;
  setSunlightMode: (enabled: boolean) => void;
  toggleSunlightMode: () => void;
}

const STORAGE_KEY = "croplens_sunlight_mode";

export const SunlightModeContext = createContext<SunlightModeContextValue | null>(null);

/**
 * SunlightModeProvider: Manages 100,000-Lux high-contrast outdoor sunlight mode.
 * 
 * Under direct Philippine equatorial sunlight (up to 100,000 lux on campus plots),
 * activates 2px solid #16a34a borders, #ffffff surfaces, and #052e16 high-contrast text.
 * Persists user preference across page reloads via localStorage.
 */
export function SunlightModeProvider({ children }: { children: React.ReactNode }) {
  // Hydration-safe initial state: false matches SSR
  const [isSunlightMode, setIsSunlightModeState] = useState<boolean>(false);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Sync with localStorage upon client mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "true") {
        setIsSunlightModeState(true);
        if (typeof document !== "undefined") {
          document.documentElement.classList.add("sunlight-mode");
          document.documentElement.setAttribute("data-sunlight-mode", "true");
        }
      } else {
        if (typeof document !== "undefined") {
          document.documentElement.classList.remove("sunlight-mode");
          document.documentElement.setAttribute("data-sunlight-mode", "false");
        }
      }
    } catch (err) {
      console.warn("Unable to read localStorage for sunlight mode:", err);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const setSunlightMode = useCallback((enabled: boolean) => {
    setIsSunlightModeState(enabled);
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled));
      if (typeof document !== "undefined") {
        if (enabled) {
          document.documentElement.classList.add("sunlight-mode");
          document.documentElement.setAttribute("data-sunlight-mode", "true");
        } else {
          document.documentElement.classList.remove("sunlight-mode");
          document.documentElement.setAttribute("data-sunlight-mode", "false");
        }
      }
    } catch (err) {
      console.warn("Unable to persist sunlight mode preference:", err);
    }
  }, []);

  const toggleSunlightMode = useCallback(() => {
    setIsSunlightModeState((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
        if (typeof document !== "undefined") {
          if (next) {
            document.documentElement.classList.add("sunlight-mode");
            document.documentElement.setAttribute("data-sunlight-mode", "true");
          } else {
            document.documentElement.classList.remove("sunlight-mode");
            document.documentElement.setAttribute("data-sunlight-mode", "false");
          }
        }
      } catch (err) {
        console.warn("Unable to persist sunlight mode toggle:", err);
      }
      return next;
    });
  }, []);

  const value = useMemo<SunlightModeContextValue>(
    () => ({
      isSunlightMode,
      setSunlightMode,
      toggleSunlightMode,
    }),
    [isSunlightMode, setSunlightMode, toggleSunlightMode]
  );

  return (
    <SunlightModeContext.Provider value={value}>
      {children}
    </SunlightModeContext.Provider>
  );
}

/**
 * Hook to consume SunlightModeContext.
 * Returns { isSunlightMode, setSunlightMode, toggleSunlightMode }
 */
export function useSunlightMode(): SunlightModeContextValue {
  const context = useContext(SunlightModeContext);
  if (!context) {
    throw new Error("useSunlightMode must be used within a <SunlightModeProvider>");
  }
  return context;
}
