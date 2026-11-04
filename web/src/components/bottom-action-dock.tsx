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
 * - Guide Navigation Target (48px) linking smoothly to #photography-directives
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
      // Directly trigger camera input or scroll to camera viewfinder
      const cameraInput =
        document.querySelector<HTMLInputElement>('input[type="file"][capture="environment"]') ||
        document.querySelector<HTMLInputElement>('input[type="file"]');

      if (cameraInput) {
        cameraInput.click();
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else if (pathname === "/") {
      // If on '/', tapping Scan can navigate to /scan?trigger=camera or trigger fileInputRef
      const cameraInput =
        document.querySelector<HTMLInputElement>('input[type="file"][capture="environment"]') ||
        document.querySelector<HTMLInputElement>('input[type="file"]');

      if (cameraInput) {
        e.preventDefault();
        cameraInput.click();
      } else {
        router.push("/scan?trigger=camera");
      }
    } else {
      router.push("/scan?trigger=camera");
    }
  };

  const handleGuideClick = (e: React.MouseEvent) => {
    if (pathname === "/") {
      e.preventDefault();
      const target = document.getElementById("photography-directives");
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        window.history.pushState(null, "", "#photography-directives");
      } else {
        router.push("/#photography-directives");
      }
    } else {
      router.push("/#photography-directives");
    }
  };

  return (
    <nav
      aria-label="Mobile Field Action Dock"
      data-testid="bottom-action-dock"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-canvas/95 border-t border-hairline pb-safe pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-none transition-colors"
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
            className="field-touch-target flex h-14 w-14 min-h-[56px] min-w-[56px] items-center justify-center rounded-full bg-primary bg-[#2a2e2a] text-white shadow-none ring-4 ring-canvas transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/80 bg-white/10 shadow-none">
              <Camera className="h-6 w-6 text-white" aria-hidden="true" />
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

        {/* Tab 4: Guide (>=48px, smooth scroll to #photography-directives) */}
        <Link
          href="/#photography-directives"
          onClick={handleGuideClick}
          data-testid="dock-guide-button"
          aria-label={t("dock.guide", "Guide")}
          className="field-touch-target flex h-12 w-14 min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-xs text-ink/80 hover:text-ink hover:bg-canvas-tint transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus shadow-none"
        >
          <BookOpen className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] font-medium leading-none mt-1">
            {t("dock.guide", "Guide")}
          </span>
        </Link>
      </div>
    </nav>
  );
}
