"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "./ui/button";
import { CropLensWordmark } from "./brand-logo";
import { useLanguage } from "./language-provider";
import { useOptionalAuthProfile } from "./auth-provider";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  History,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";

export interface UserProfile {
  id: string;
  email: string;
  fullName?: string;
  role: "urban_farmer" | "admin";
}

export interface NavbarProps {
  initialProfile?: UserProfile | null;
}

export function Navbar({ initialProfile }: NavbarProps = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const sharedAuth = useOptionalAuthProfile();
  const isSharedAuthMode = sharedAuth !== null && initialProfile === undefined;

  const [standaloneProfile, setStandaloneProfile] = useState<UserProfile | null>(
    initialProfile ?? null
  );
  const [standaloneLoading, setStandaloneLoading] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const profile: UserProfile | null = isSharedAuthMode
    ? sharedAuth.profile
      ? {
          id: sharedAuth.profile.id,
          email: sharedAuth.profile.email,
          fullName: sharedAuth.profile.fullName ?? undefined,
          role: sharedAuth.profile.role,
        }
      : null
    : standaloneProfile;
  const loading = isSharedAuthMode ? sharedAuth.loading : standaloneLoading;
  const roleLabel = profile?.role === "admin" ? "Admin" : "Urban Farmer";
  const displayName = profile
    ? profile.fullName?.trim() || profile.email?.trim() || roleLabel
    : "";

  useEffect(() => {
    if (initialProfile !== undefined) {
      setStandaloneProfile(initialProfile);
      setStandaloneLoading(false);
    }
  }, [initialProfile]);

  useEffect(() => {
    if (isSharedAuthMode || initialProfile !== undefined) {
      return;
    }

    async function loadUser() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          // Fetch profile
          const res = await fetch("/api/auth/profile", {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          });
          if (res.ok) {
            const data = await res.json();
            setStandaloneProfile(data.profile);
          } else {
            if (res.status === 403) {
              const errBody = await res.json().catch(() => null);
              if (errBody?.code === "ACCOUNT_SUSPENDED") {
                await supabase.auth.signOut();
                setStandaloneProfile(null);
                router.push("/auth/login?suspended=1");
                return;
              }
            }
            // Safe fallback when profile endpoint fails: never trust user_metadata.role
            setStandaloneProfile({
              id: session.user.id,
              email: session.user.email || "",
              fullName: session.user.user_metadata?.full_name || undefined,
              role: "urban_farmer",
            });
          }
        } else {
          setStandaloneProfile(null);
        }
      } catch (err) {
        console.error("Auth state load failed:", err);
      } finally {
        setStandaloneLoading(false);
      }
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setStandaloneProfile(null);
      } else {
        loadUser();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isSharedAuthMode, initialProfile, router]);

  useEffect(() => {
    if (
      isSharedAuthMode &&
      sharedAuth.isSuspended &&
      !pathname?.startsWith("/admin") &&
      pathname !== "/auth/login"
    ) {
      router.push("/auth/login?suspended=1");
    }
  }, [isSharedAuthMode, sharedAuth?.isSuspended, pathname, router]);

  // Auto-close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Close mobile menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSignOut = async () => {
    if (isSharedAuthMode) {
      await sharedAuth.signOut();
    } else {
      await supabase.auth.signOut();
      setStandaloneProfile(null);
    }
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <header className="hidden md:flex sticky top-0 z-50 w-full py-2.5 sm:py-4 px-3 sm:px-6 flex-col items-center pointer-events-none select-none">
      {/* Floating Pill Navbar Container */}
      <div
        className="pointer-events-auto relative w-full max-w-[1140px] rounded-full bg-[#144222] border border-white/15 px-3.5 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between shadow-none transition-all duration-200"
      >
        {/* Left: Crisp White CropLens Logo */}
        <Link
          href="/"
          aria-label={t("nav.home", "CropLens Home")}
          className="min-h-[44px] min-w-[44px] inline-flex items-center pl-1 sm:pl-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-full group"
        >
          <CropLensWordmark
            monochrome
            className="h-6 sm:h-7 w-auto text-white group-hover:opacity-90 transition-opacity"
          />
        </Link>

        {/* Center: Desktop Navigation Links */}
        <nav
          aria-label="Main Navigation"
          className="hidden md:flex items-center gap-1 lg:gap-2"
        >
          <Link
            href="/"
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
              pathname === "/"
                ? "bg-white/20 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/10"
            )}
          >
            {t("nav.home", "Home")}
          </Link>

          <Link
            href="/history"
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
              pathname === "/history"
                ? "bg-white/20 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/10"
            )}
          >
            {t("nav.history", "History")}
          </Link>

          <Link
            href="/classes"
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
              pathname === "/classes" || pathname?.startsWith("/classes/")
                ? "bg-white/20 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/10"
            )}
          >
            {t("nav.classes", "Classes")}
          </Link>

          {profile?.role === "admin" && (
            <Link
              href="/admin"
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all duration-150 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
                pathname?.startsWith("/admin")
                  ? "bg-white/20 text-white font-semibold"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              )}
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("nav.admin", "Admin")}</span>
            </Link>
          )}
        </nav>

        {/* Right (Desktop): Auth State + Signature Buttercup Yellow CTA Button */}
        <div className="hidden md:flex items-center gap-2 sm:gap-3">
          {loading ? (
            <div
              className="h-8 w-8 rounded-full bg-white/15 animate-pulse"
              aria-hidden="true"
            />
          ) : profile ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/profile"
                title="My Profile"
                aria-label={`My Profile (${displayName})`}
                className={cn(
                  "flex flex-col items-end leading-none px-3 py-1.5 rounded-full transition-colors min-h-[44px] justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
                  pathname === "/profile"
                    ? "bg-white/20 text-white"
                    : "hover:bg-white/10"
                )}
              >
                <span className="text-xs font-semibold text-white/95 max-w-[220px] lg:max-w-[260px] truncate">
                  {displayName}
                </span>
                <span className="text-xs text-white/70 font-mono mt-0.5">
                  {roleLabel}
                </span>
              </Link>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                title={t("nav.logout", "Sign Out")}
                aria-label={t("nav.logout", "Sign Out")}
                className="h-8 px-2.5 rounded-full text-xs text-white/80 hover:text-white hover:bg-white/10 bg-transparent border border-white/20 shadow-none transition-colors inline-flex items-center gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("nav.logout", "Sign Out")}</span>
              </Button>
            </div>
          ) : (
            <Link
              href="/auth/login"
              aria-label={t("nav.login", "Sign In")}
              className="px-3 py-1.5 rounded-full text-xs lg:text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("nav.login", "Sign In")}</span>
            </Link>
          )}

          {/* Signature Pill CTA Button (SCAN) */}
          <Link
            href="/scan"
            className="bg-[#fef08a] hover:bg-[#fef9c3] text-[#141813] font-bold text-xs uppercase px-5 py-2 lg:py-2.5 rounded-full transition-all duration-150 active:scale-95 shadow-none hidden md:inline-flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span>{t("nav.scanCta", "SCAN")}</span>
          </Link>
        </div>

        {/* Right (Mobile): Mobile Menu Toggle */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            className="min-h-[44px] min-w-[44px] h-11 w-11 flex items-center justify-center rounded-full text-white/90 hover:text-white hover:bg-white/15 active:bg-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isMobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Backdrop Scrim */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-xs z-40 transition-opacity md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Expandable Sheet Card */}
      {isMobileMenuOpen && (
        <div
          id="mobile-nav-menu"
          role="dialog"
          aria-label="Mobile Navigation"
          className="pointer-events-auto mt-2 w-full max-w-md mx-auto bg-[#144222] border border-white/15 rounded-xl p-4 shadow-none z-50 animate-in fade-in slide-in-from-top-2 duration-150 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[48px]",
                pathname === "/"
                  ? "bg-white/20 text-white font-semibold"
                  : "text-white/85 hover:text-white hover:bg-white/10"
              )}
            >
              <Leaf className="h-4 w-4 text-[#fef08a] shrink-0" aria-hidden="true" />
              <span>{t("nav.home", "Home")}</span>
            </Link>

            <Link
              href="/history"
              onClick={() => setIsMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[48px]",
                pathname === "/history"
                  ? "bg-white/20 text-white font-semibold"
                  : "text-white/85 hover:text-white hover:bg-white/10"
              )}
            >
              <History className="h-4 w-4 text-[#fef08a] shrink-0" aria-hidden="true" />
              <span>{t("nav.history", "History")}</span>
            </Link>

            <Link
              href="/classes"
              onClick={() => setIsMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[48px]",
                pathname === "/classes" || pathname?.startsWith("/classes/")
                  ? "bg-white/20 text-white font-semibold"
                  : "text-white/85 hover:text-white hover:bg-white/10"
              )}
            >
              <BookOpen className="h-4 w-4 text-[#fef08a] shrink-0" aria-hidden="true" />
              <span>{t("nav.classes", "Classes")}</span>
            </Link>

            {profile && (
              <Link
                href="/profile"
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[48px]",
                  pathname === "/profile"
                    ? "bg-white/20 text-white font-semibold"
                    : "text-white/85 hover:text-white hover:bg-white/10"
                )}
              >
                <User className="h-4 w-4 text-[#fef08a] shrink-0" aria-hidden="true" />
                <span>My Profile</span>
              </Link>
            )}

            {profile?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[48px]",
                  pathname?.startsWith("/admin")
                    ? "bg-white/20 text-white font-semibold"
                    : "text-white/85 hover:text-white hover:bg-white/10"
                )}
              >
                <LayoutDashboard className="h-4 w-4 text-[#fef08a] shrink-0" aria-hidden="true" />
                <span>{t("nav.admin", "Admin Console")}</span>
              </Link>
            )}
          </div>

          {/* Mobile Auth & Session Section */}
          <div className="border-t border-white/15 my-3 pt-3">
            {loading ? (
              <div className="h-10 w-full rounded-xl bg-white/10 animate-pulse" />
            ) : profile ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/10">
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-white truncate max-w-[240px]">
                    {displayName}
                  </span>
                  <span className="text-xs text-white/70 font-mono mt-0.5">
                    {roleLabel}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleSignOut();
                  }}
                  title={t("nav.logout", "Sign Out")}
                  aria-label={t("nav.logout", "Sign Out")}
                  className="h-8 px-2.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 border border-white/20 text-xs inline-flex items-center gap-1.5"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("nav.logout", "Sign Out")}</span>
                </Button>
              </div>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-white/15 hover:bg-white/20 text-white font-medium text-sm transition-colors"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{t("nav.login", "Sign In")}</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
