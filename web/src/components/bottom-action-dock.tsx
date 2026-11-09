"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "./language-provider";
import { cn } from "@/lib/utils";
import { BookOpen, Camera, History, Home } from "lucide-react";

/**
 * BottomActionDock: Sticky mobile PWA ergonomics dock (<768px).
 * 
 * Delivers ergonomic thumb-zone access within Philippine campus garden plots:
 * - Home Navigation Target (48px)
 * - Prominent Camera Shutter Target (56px)
 * - History Navigation Target (48px)
 * - Classes Reference Target (48px) with Soon indicator
 * 
 * All interactive targets meet or exceed the mandatory 48px touch dimension.
 */
export function BottomActionDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();

  const isHomeActive = pathname === "/";
  const isScanActive = pathname === "/scan";
  const isHistoryActive = pathname === "/history";

  const handleScanClick = (e: React.MouseEvent) => {
    if (isScanActive) {
      e.preventDefault();
      // On /scan, directly trigger dedicated field camera input or scroll to viewfinder
      const cameraInput = document.querySelector<HTMLInputElement>(
        'input[type="file"][capture="environment"]'
      );

      if (cameraInput) {
        cameraInput.click();
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else {
      // On '/' and all other pages, navigate directly to /scan?trigger=camera for true camera-first field intake
      router.push("/scan?trigger=camera");
    }
  };

  return (
    <nav
      aria-label="Mobile Field Action Dock"
      data-testid="bottom-action-dock"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-canvas border-t border-hairline pb-safe pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-none transition-colors"
    >
      <div className="mx-auto flex max-w-md items-center justify-around px-2 py-1.5">
        {/* Tab 1: Home (>=48px) */}
        <Link
          href="/"
          data-testid="dock-home-button"
          aria-label={t("dock.home", "Home")}
          className={cn(
            "field-touch-target flex h-12 w-14 min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none",
            isHomeActive
              ? "text-primary font-bold"
              : "text-ink/80 hover:text-ink hover:bg-canvas-tint"
          )}
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] font-medium leading-none mt-1">
            {t("dock.home", "Home")}
          </span>
        </Link>

        {/* Tab 2: Scan (Prominent 56px touch target / shutter trigger) */}
        <div className="relative -top-3 flex flex-col items-center">
          <button
            type="button"
            data-testid="dock-shutter-button"
            onClick={handleScanClick}
            aria-label={t("dock.scan", "Scan")}
            className="field-touch-target flex h-14 w-14 min-h-[56px] min-w-[56px] items-center justify-center rounded-full bg-primary text-on-primary hover:bg-primary-pressed shadow-none ring-4 ring-canvas transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-on-primary/80 bg-on-primary/10 shadow-none">
              <Camera className="h-6 w-6 text-on-primary" aria-hidden="true" />
            </div>
          </button>
          <span className="text-[10px] font-bold text-ink mt-0.5 tracking-tight">
            {t("dock.scan", "Scan")}
          </span>
        </div>

        {/* Tab 3: History (>=48px) */}
        <Link
          href="/history"
          data-testid="dock-history-button"
          aria-label={t("dock.history", "History")}
          className={cn(
            "field-touch-target flex h-12 w-14 min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none",
            isHistoryActive
              ? "text-primary font-bold"
              : "text-ink/80 hover:text-ink hover:bg-canvas-tint"
          )}
        >
          <History className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] font-medium leading-none mt-1">
            {t("dock.history", "History")}
          </span>
        </Link>

        {/* Tab 4: Classes (Soon) (>=48px touch target, upcoming foliar library) */}
        <button
          type="button"
          data-testid="dock-classes-button"
          aria-disabled="true"
          title={`${t("dock.classes", "Classes")} (${t("nav.soon", "Soon")})`}
          aria-label={`${t("dock.classes", "Classes")} (${t("nav.soon", "Soon")})`}
          className="field-touch-target relative flex h-12 w-14 min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-xs text-ink/70 cursor-default select-none transition-colors duration-150 shadow-none"
        >
          <div className="relative">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <span className="absolute -top-1.5 -right-3 text-[8px] font-mono uppercase tracking-wider px-1 py-[1px] rounded-xs bg-primary/10 text-primary border border-primary/25 leading-tight font-semibold">
              {t("nav.soon", "Soon")}
            </span>
          </div>
          <span className="text-[10px] font-medium leading-none mt-1">
            {t("dock.classes", "Classes")}
          </span>
        </button>
      </div>
    </nav>
  );
}
