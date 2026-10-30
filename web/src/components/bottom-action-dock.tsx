"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "./language-provider";
import { PhotographyGuidelines } from "./photography-guidelines";
import {
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { Camera, History, HelpCircle, BookOpen, X } from "lucide-react";

/**
 * BottomActionDock: Sticky mobile PWA ergonomics dock (<768px).
 * 
 * Delivers ergonomic thumb-sweep access within Philippine campus garden plots:
 * - Prominent Camera Shutter (56px)
 * - History Navigation Target (48px)
 * - Guidelines / Help Target (48px)
 * 
 * All interactive targets meet or exceed the mandatory 48px touch dimension.
 */
export function BottomActionDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const [isGuidelinesOpen, setIsGuidelinesOpen] = React.useState(false);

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
    <>
      <nav
        aria-label="Mobile Field Action Dock"
        data-testid="bottom-action-dock"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-border/80 bg-background/95 backdrop-blur-md px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg transition-colors"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {/* 1. History Touch Target (>=48px) */}
          <Link
            href="/history"
            data-testid="dock-history-button"
            aria-label={t("dock.history", "History")}
            className={cn(
              "field-touch-target flex h-12 w-14 min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              isHistoryActive
                ? "bg-primary/15 text-primary font-bold shadow-sm"
                : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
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
              className="flex h-14 w-14 min-h-[56px] min-w-[56px] items-center justify-center rounded-full bg-primary text-white shadow-xl ring-4 ring-background transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/80 bg-primary-foreground/20">
                <Camera className="h-6 w-6 text-white" />
              </div>
            </button>
            <span className="text-[10px] font-bold text-foreground mt-0.5 tracking-tight">
              {t("dock.scan", "Scan Leaf")}
            </span>
          </div>

          {/* 3. Photography Guidelines Touch Target (>=48px) */}
          <button
            type="button"
            data-testid="dock-guidelines-button"
            onClick={() => setIsGuidelinesOpen(true)}
            aria-label={t("dock.guidelines", "Guidelines")}
            className="field-touch-target flex h-12 w-14 min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-xl text-muted-foreground transition-all duration-150 hover:bg-muted/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <BookOpen className="h-5 w-5" />
            <span className="text-[10px] font-medium leading-none mt-1">
              {t("dock.guidelines", "Guidelines")}
            </span>
          </button>
        </div>
      </nav>

      {/* Photography Guidelines Modal from Bottom Dock */}
      <DialogRoot
        open={isGuidelinesOpen}
        onOpenChange={(details) => setIsGuidelinesOpen(details.open)}
      >
        <DialogBackdrop />
        <DialogPositioner variant="drawer">
          <DialogContent
            variant="drawer"
            className="max-h-[85vh] overflow-y-auto"
            data-testid="dock-guidelines-dialog"
          >
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <div>
                <DialogTitle className="text-base font-bold">
                  {t("guidelines.title", "Photography Guidelines")}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {t(
                    "scan.cameraInstruction",
                    "Align the leaf blade within the frame and capture in good lighting."
                  )}
                </DialogDescription>
              </div>
              <DialogCloseTrigger className="rounded-lg p-1 text-muted-foreground hover:bg-muted">
                <X className="h-5 w-5" />
              </DialogCloseTrigger>
            </div>

            <div className="space-y-4">
              <PhotographyGuidelines defaultOpen={["single-leaf", "avoid-organs", "lighting-distance"]} />
            </div>

            <div className="mt-6 pt-3 border-t border-border">
              <Button
                type="button"
                className="w-full field-touch-target min-h-[48px]"
                onClick={() => setIsGuidelinesOpen(false)}
              >
                {t("ood.closeDialog", "Dismiss & Review")}
              </Button>
            </div>
          </DialogContent>
        </DialogPositioner>
      </DialogRoot>
    </>
  );
}
