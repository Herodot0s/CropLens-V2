"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "./ui/button";
import { CropLensLogo, CropLensWordmark } from "./brand-logo";
import { useLanguage } from "./language-provider";
import { useOptionalAuthProfile } from "./auth-provider";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  Camera,
  History,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  User,
  X,
} from "lucide-react";

/**
 * BottomActionDock: Mobile-only floating Canopy Forest navigation pill (<768px).
 *
 * Replaces the upper mobile masthead so mobile viewports open directly into
 * field content while keeping thumb-zone access to:
 * - CropLens Brandmark anchor (`/`)
 * - Home tab (`/`)
 * - Buttercup Gold Scan shutter (`/scan?trigger=camera` or live camera trigger)
 * - History tab (`/history`)
 * - Classes tab (`/classes`)
 * - Account menu sheet (`Sign In` / `My Profile` / `Admin Console` / `Sign Out`)
 */
export function BottomActionDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const sharedAuth = useOptionalAuthProfile();
  const [isAccountSheetOpen, setIsAccountSheetOpen] = useState(false);

  const profile = sharedAuth?.profile ?? null;
  const loading = sharedAuth?.loading ?? false;
  const roleLabel = profile?.role === "admin" ? "Admin" : "Urban Farmer";
  const displayName = profile
    ? profile.fullName?.trim() || profile.email?.trim() || roleLabel
    : "";

  const isHomeActive = pathname === "/";
  const isScanActive = pathname === "/scan";
  const isHistoryActive = pathname === "/history";
  const isClassesActive = pathname === "/classes" || pathname?.startsWith("/classes/");
  const isAccountActive = pathname === "/profile" || pathname?.startsWith("/admin");

  // Auto-close mobile account sheet on route change
  useEffect(() => {
    setIsAccountSheetOpen(false);
  }, [pathname]);

  // Close mobile account sheet on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAccountSheetOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleScanClick = (e: React.MouseEvent) => {
    setIsAccountSheetOpen(false);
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

  const handleSignOut = async () => {
    setIsAccountSheetOpen(false);
    if (sharedAuth) {
      await sharedAuth.signOut();
    } else {
      await supabase.auth.signOut();
    }
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <nav
      aria-label="Mobile Field Action Dock"
      data-testid="bottom-action-dock"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-1.5 pointer-events-none select-none"
    >
      {/* Mobile Account Backdrop Scrim */}
      {isAccountSheetOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-xs z-40 transition-opacity md:hidden pointer-events-auto"
          onClick={() => setIsAccountSheetOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Upward Mobile Account & Session Sheet */}
      {isAccountSheetOpen && (
        <div
          id="mobile-dock-account-sheet"
          role="dialog"
          aria-label="Mobile Account Navigation"
          className="pointer-events-auto relative z-50 mx-auto mb-6 w-full max-w-xs bg-[#144222] border border-white/15 rounded-2xl p-3.5 text-white shadow-none animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center justify-center pb-2.5 mb-2.5 border-b border-white/10">
            <Link
              href="/"
              onClick={() => setIsAccountSheetOpen(false)}
              aria-label={t("nav.home", "CropLens Home")}
              className="inline-flex items-center justify-center min-h-[44px] px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-lg"
            >
              <CropLensWordmark monochrome className="h-5 w-auto text-white" />
            </Link>
          </div>

          {loading ? (
            <div className="h-11 w-full rounded-xl bg-white/10 animate-pulse" />
          ) : profile ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                <span className="text-xs font-semibold text-white truncate">
                  {displayName}
                </span>
                <span className="text-xs text-[#fef08a] font-mono px-2 py-0.5 rounded-full bg-white/10 shrink-0">
                  {roleLabel}
                </span>
              </div>

              <Link
                href="/profile"
                onClick={() => setIsAccountSheetOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px]",
                  pathname === "/profile"
                    ? "bg-white/20 text-white font-semibold"
                    : "text-white/85 hover:text-white hover:bg-white/10"
                )}
              >
                <User className="h-4 w-4 text-[#fef08a] shrink-0" aria-hidden="true" />
                <span>My Profile</span>
              </Link>

              {profile.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setIsAccountSheetOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px]",
                    pathname?.startsWith("/admin")
                      ? "bg-white/20 text-white font-semibold"
                      : "text-white/85 hover:text-white hover:bg-white/10"
                  )}
                >
                  <LayoutDashboard className="h-4 w-4 text-[#fef08a] shrink-0" aria-hidden="true" />
                  <span>{t("nav.admin", "Admin Console")}</span>
                </Link>
              )}

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                title={t("nav.logout", "Sign Out")}
                aria-label={t("nav.logout", "Sign Out")}
                className="mt-1 min-h-[44px] w-full justify-center gap-2 rounded-xl text-white/85 hover:text-white hover:bg-white/10 border border-white/15 text-xs font-medium shadow-none"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("nav.logout", "Sign Out")}</span>
              </Button>
            </div>
          ) : (
            <Link
              href="/auth/login"
              onClick={() => setIsAccountSheetOpen(false)}
              className="flex items-center justify-center gap-2 w-full min-h-[44px] rounded-xl bg-white/15 hover:bg-white/20 text-white font-medium text-sm transition-colors"
            >
              <LogIn className="h-4 w-4 text-[#fef08a]" aria-hidden="true" />
              <span>{t("nav.login", "Sign In")}</span>
            </Link>
          )}
        </div>
      )}

      {/* Floating Canopy Forest Green Bottom Navigation Pill */}
      <div className="pointer-events-auto relative z-50 mx-auto flex w-full max-w-md items-center justify-between rounded-full bg-[#144222] border border-white/15 px-2 sm:px-3 py-1.5 shadow-none transition-colors">
        {/* Left: CropLens Brand Anchor */}
        <Link
          href="/"
          data-testid="dock-brand-logo"
          aria-label={t("nav.home", "CropLens Home")}
          onClick={() => setIsAccountSheetOpen(false)}
          className="field-touch-target min-h-[48px] min-w-[44px] px-1.5 inline-flex items-center justify-center rounded-l-full shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
        >
          <CropLensLogo variant="mark" size={28} className="h-7 w-7 shrink-0" />
        </Link>

        <span className="h-6 w-px bg-white/15 shrink-0" aria-hidden="true" />

        {/* Tab 1: Home (>=48px) */}
        <Link
          href="/"
          data-testid="dock-home-button"
          aria-label={t("dock.home", "Home")}
          onClick={() => setIsAccountSheetOpen(false)}
          className={cn(
            "field-touch-target flex h-12 min-h-[48px] min-w-[48px] px-2 py-1 flex-col items-center justify-center rounded-2xl transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 shadow-none",
            isHomeActive
              ? "bg-white/20 text-white font-bold"
              : "text-white/75 hover:text-white hover:bg-white/10"
          )}
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span className="text-xs font-medium leading-none mt-1 whitespace-nowrap">
            {t("dock.home", "Home")}
          </span>
        </Link>

        {/* Tab 2: Scan (Buttercup Gold shutter trigger, >=48px) */}
        <div className="relative flex h-12 flex-col items-center justify-end shrink-0 px-0.5">
          <button
            type="button"
            data-testid="dock-shutter-button"
            onClick={handleScanClick}
            aria-label={t("dock.scan", "Scan")}
            className="field-touch-target -mt-5 flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-[#fef08a] text-[#141813] hover:bg-[#fef9c3] ring-4 ring-[#144222] border border-[#141813]/15 shadow-none transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <Camera className="h-5 w-5 text-[#141813]" aria-hidden="true" />
          </button>
          <span className="text-xs font-bold text-[#fef08a] leading-none mt-0.5 mb-1 whitespace-nowrap">
            {t("dock.scan", "Scan")}
          </span>
        </div>

        {/* Tab 3: History (>=48px) */}
        <Link
          href="/history"
          data-testid="dock-history-button"
          aria-label={t("dock.history", "History")}
          onClick={() => setIsAccountSheetOpen(false)}
          className={cn(
            "field-touch-target flex h-12 min-h-[48px] min-w-[48px] px-2 py-1 flex-col items-center justify-center rounded-2xl transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 shadow-none",
            isHistoryActive
              ? "bg-white/20 text-white font-bold"
              : "text-white/75 hover:text-white hover:bg-white/10"
          )}
        >
          <History className="h-4 w-4" aria-hidden="true" />
          <span className="text-xs font-medium leading-none mt-1 whitespace-nowrap">
            {t("dock.history", "History")}
          </span>
        </Link>

        {/* Tab 4: Classes (>=48px touch target, Leaf Disease & Pest Guide) */}
        <Link
          href="/classes"
          data-testid="dock-classes-button"
          title={t("dock.classes", "Classes")}
          aria-label={t("dock.classes", "Classes")}
          onClick={() => setIsAccountSheetOpen(false)}
          className={cn(
            "field-touch-target flex h-12 min-h-[48px] min-w-[48px] px-2 py-1 flex-col items-center justify-center rounded-2xl transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 shadow-none",
            isClassesActive
              ? "bg-white/20 text-white font-bold"
              : "text-white/75 hover:text-white hover:bg-white/10"
          )}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span className="text-xs font-medium leading-none mt-1 whitespace-nowrap">
            {t("dock.classes", "Classes")}
          </span>
        </Link>

        <span className="h-6 w-px bg-white/15 shrink-0" aria-hidden="true" />

        {/* Right: Account / Menu Trigger */}
        <button
          type="button"
          data-testid="dock-account-button"
          onClick={() => setIsAccountSheetOpen((prev) => !prev)}
          aria-expanded={isAccountSheetOpen}
          aria-controls="mobile-dock-account-sheet"
          aria-label={isAccountSheetOpen ? "Close account menu" : "Open account menu"}
          className={cn(
            "field-touch-target flex h-12 min-h-[48px] min-w-[44px] px-1.5 flex-col items-center justify-center rounded-2xl transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 cursor-pointer",
            isAccountSheetOpen || isAccountActive
              ? "bg-white/15 text-white font-bold"
              : "text-white/80 hover:text-white hover:bg-white/10"
          )}
        >
          {isAccountSheetOpen ? (
            <X className="h-4 w-4 text-white" aria-hidden="true" />
          ) : loading ? (
            <span
              className="h-4 w-4 rounded-full bg-white/20 animate-pulse"
              aria-hidden="true"
            />
          ) : (
            <User className="h-4 w-4 text-[#fef08a]" aria-hidden="true" />
          )}
          <span className="text-xs font-medium leading-none mt-1 whitespace-nowrap">
            {loading || profile ? "Account" : t("nav.login", "Sign In")}
          </span>
        </button>
      </div>
    </nav>
  );
}
