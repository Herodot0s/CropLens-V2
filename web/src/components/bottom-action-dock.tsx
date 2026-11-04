"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "./language-provider";
import { cn } from "@/lib/utils";
import { Camera, History } from "lucide-react";

/**
 * BottomActionDock: Sticky mobile PWA ergonomics dock (<768px).
 * 
 * Delivers ergonomic thumb-sweep access within Philippine campus garden plots:
 * - Prominent Camera Shutter (56px)
 * - History Navigation Target (48px)
 * 
 * All interactive targets meet or exceed the mandatory 48px touch dimension.
 */
export function BottomActionDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();

  const isScanActive = pathname === "/scan";
  const isHistoryActive = pathname === "/history";

  const handleShutterClick = () => {
    if (isScanActive) {
      // Trigger camera input or scroll to camera viewfinder
      const cameraInput = document.querySelector<HTMLInputElement>(
        'input[type="file"][capture="environment"]'
      ) || document.querySelector<HTMLInputElement>('input[type="file"]');

      if (cameraInput) {
        cameraInput.click();
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else {
      router.push("/scan");
    }
  };

  return (
    <nav
      aria-label="Mobile Field Action Dock"
      data-testid="bottom-action-dock"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-hairline bg-canvas/95 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-none transition-colors"
    >
      <div className="mx-auto flex max-w-md items-center justify-around">
        {/* 1. History Touch Target (>=48px) */}
        <Link
          href="/history"
          data-testid="dock-history-button"
          aria-label={t("dock.history", "History")}
          className={cn(
            "field-touch-target flex h-12 w-14 min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
            isHistoryActive
              ? "bg-primary text-on-primary font-medium"
              : "text-ink hover:bg-canvas-tint"
          )}
        >
          <History className="h-5 w-5" />
          <span className="text-[10px] font-medium leading-none mt-1">
            {t("dock.history", "History")}
          </span>
        </Link>

        {/* 2. Prominent Camera Shutter Target (56px) */}
        <div className="relative -top-3 flex flex-col items-center">
          <button
            type="button"
            data-testid="dock-shutter-button"
            onClick={handleShutterClick}
            aria-label={t("dock.shutter", "Camera Shutter")}
            className="flex h-14 w-14 min-h-[56px] min-w-[56px] items-center justify-center rounded-full bg-primary bg-[#2a2e2a] text-white shadow-none ring-4 ring-canvas transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/80 bg-white/10">
              <Camera className="h-6 w-6 text-white" />
            </div>
          </button>
          <span className="text-[10px] font-bold text-ink mt-0.5 tracking-tight">
            {t("dock.scan", "Scan Leaf")}
          </span>
        </div>
      </div>
    </nav>
  );
}

