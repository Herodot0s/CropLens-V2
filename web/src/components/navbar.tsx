"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { CropLensLogo } from "./brand-logo";
import { useLanguage } from "./language-provider";
import { useSunlightMode } from "./sunlight-mode-provider";
import { cn } from "@/lib/utils";
import { History, LayoutDashboard, LogIn, LogOut, Camera, Shield, Sun } from "lucide-react";

interface UserProfile {
  id: string;
  email: string;
  fullName?: string;
  role: "urban_farmer" | "admin";
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { isSunlightMode, toggleSunlightMode } = useSunlightMode();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          // Fetch profile
          const res = await fetch("/api/auth/profile", {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          });
          if (res.ok) {
            const data = await res.json();
            setProfile(data.profile);
          } else {
            // Fallback from session metadata
            setProfile({
              id: session.user.id,
              email: session.user.email || "",
              fullName: session.user.user_metadata?.full_name,
              role: session.user.user_metadata?.role === "admin" ? "admin" : "urban_farmer",
            });
          }
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error("Auth state load failed:", err);
      } finally {
        setLoading(false);
      }
    }

    loadUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!session) {
          setProfile(null);
        } else {
          loadUser();
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
          <CropLensLogo className="h-9 w-9 shadow-sm rounded-xl shrink-0" />
          <div className="flex flex-col">
            <span className="text-base font-extrabold leading-none tracking-tight text-foreground">
              CropLens <span className="text-primary font-bold">V2</span>
            </span>
            <span className="text-[10px] text-muted-foreground font-medium">
              {t("nav.tagline")}
            </span>
          </div>
        </Link>

        {/* Navigation links */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link href="/scan">
            <Button
              variant={pathname === "/scan" ? "default" : "ghost"}
              size="sm"
              className="gap-1.5"
            >
              <Camera className="h-4 w-4" />
              <span className="hidden sm:inline">{t("nav.scan")}</span>
            </Button>
          </Link>

          <Link href="/history">
            <Button
              variant={pathname === "/history" ? "default" : "ghost"}
              size="sm"
              className="gap-1.5"
            >
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">{t("nav.history")}</span>
            </Button>
          </Link>

          {profile?.role === "admin" && (
            <Link href="/admin">
              <Button
                variant={pathname === "/admin" ? "default" : "ghost"}
                size="sm"
                className="gap-1.5 border border-primary/20 bg-primary/10 text-primary hover:bg-primary/20"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">{t("nav.admin")}</span>
              </Button>
            </Link>
          )}

          {/* Accessible EN | FIL Bilingual Toggle Pill */}
          <div
            role="group"
            aria-label="Language selector"
            className="relative inline-flex items-center rounded-full bg-slate-100 p-0.5 border border-slate-200/90 shadow-inner dark:bg-slate-800 dark:border-slate-700"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
              aria-label="Switch language to English"
              className={cn(
                "relative z-10 flex h-7 items-center justify-center rounded-full px-2.5 text-[11px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                language === "en"
                  ? "bg-white text-primary shadow-sm dark:bg-slate-900"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("fil")}
              aria-pressed={language === "fil"}
              aria-label="Lumipat sa wikang Filipino"
              className={cn(
                "relative z-10 flex h-7 items-center justify-center rounded-full px-2.5 text-[11px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                language === "fil"
                  ? "bg-white text-primary shadow-sm dark:bg-slate-900"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              FIL
            </button>
          </div>

          {/* 100k-Lux Sunlight Contrast Mode Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleSunlightMode}
            aria-label={isSunlightMode ? t("sunlight.disable", "Disable Sunlight Mode") : t("sunlight.enable", "Enable 100k-Lux Sunlight Mode")}
            title={isSunlightMode ? t("sunlight.activeTitle", "100k-Lux Sunlight Contrast Mode Active") : t("sunlight.inactiveTitle", "Switch to 100k-Lux Sunlight Contrast Mode")}
            data-testid="sunlight-mode-toggle"
            aria-pressed={isSunlightMode}
            className={cn(
              "gap-1.5 h-8 px-2 sm:px-2.5 rounded-full border transition-all duration-200",
              isSunlightMode
                ? "bg-amber-400/20 text-amber-500 border-amber-500/50 font-bold"
                : "text-muted-foreground hover:text-foreground border-transparent hover:border-border"
            )}
          >
            <Sun className={cn("h-4 w-4", isSunlightMode && "text-amber-500 fill-amber-500")} />
            <span className="hidden md:inline text-xs font-semibold">
              {isSunlightMode ? "100k Lux" : t("sunlight.shortLabel", "Sunlight")}
            </span>
          </Button>

          {/* User profile / login actions */}
          <div className="ml-1 sm:ml-2 flex items-center gap-2 border-l pl-1.5 sm:pl-2">
            {!loading && profile ? (
              <div className="flex items-center gap-2">
                <div className="hidden flex-col items-end sm:flex">
                  <span className="text-xs font-semibold leading-none">
                    {profile.fullName || profile.email.split("@")[0]}
                  </span>
                  <div className="mt-1 flex items-center gap-1">
                    {profile.role === "admin" ? (
                      <Badge variant="success" className="text-[10px] py-0 px-1.5 flex gap-0.5 items-center">
                        <Shield className="h-2.5 w-2.5" /> Admin
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
                        Urban Farmer
                      </Badge>
                    )}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleSignOut}
                  title={t("nav.logout")}
                  aria-label={t("nav.logout")}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : !loading ? (
              <Link href="/auth/login">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <LogIn className="h-4 w-4" />
                  <span>{t("nav.login")}</span>
                </Button>
              </Link>
            ) : null}
          </div>
        </nav>
      </div>
    </header>
  );
}
