"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { CropLensLogo } from "./brand-logo";
import { useLanguage } from "./language-provider";
import { cn } from "@/lib/utils";
import { History, LayoutDashboard, LogIn, LogOut, Camera, Shield, WifiOff, CloudUpload } from "lucide-react";
import { toaster } from "./ui/toast";
import { OfflineQueueDrawer } from "./offline-queue-drawer";
import {
  getPendingCount,
  syncAllPending,
  subscribeToOfflineQueue,
} from "@/lib/offline-queue";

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
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Ambient network connectivity and offline queue state
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [queueDrawerOpen, setQueueDrawerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOnline(navigator.onLine);

    const refreshCount = async () => {
      try {
        const count = await getPendingCount();
        setPendingCount(count);
      } catch (err) {
        console.error("Failed to read pending count:", err);
      }
    };

    refreshCount();

    const unsubQueue = subscribeToOfflineQueue(() => {
      refreshCount();
    });

    const handleOnline = async () => {
      setIsOnline(true);
      const count = await getPendingCount();
      setPendingCount(count);

      if (count > 0) {
        toaster.create({
          title: t("queue.reconnectTitle", "Connection Restored"),
          description: t(
            "queue.reconnectDesc",
            "Internet connection restored. Synchronizing queued foliar diagnoses..."
          ),
          type: "info",
        });

        try {
          const res = await syncAllPending();
          if (res.synced > 0) {
            toaster.create({
              title: t("queue.syncSuccessTitle", "Batch Sync Complete"),
              description: t(
                "queue.syncSuccessDesc",
                "Successfully synchronized pending diagnostic scans."
              ),
              type: "success",
            });
          }
          if (res.failed > 0) {
            toaster.create({
              title: t("queue.syncFailedTitle", "Sync Warning"),
              description: t(
                "queue.syncFailedDesc",
                "Scans failed to sync. Tap to inspect or retry."
              ),
              type: "error",
            });
          }
        } catch (syncErr) {
          console.error("Auto-sync error on reconnect:", syncErr);
        } finally {
          const finalCount = await getPendingCount();
          setPendingCount(finalCount);
        }
      } else {
        toaster.create({
          title: t("queue.reconnectTitle", "Connection Restored"),
          description: t("queue.badgeOnline", "Online"),
          type: "info",
        });
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      toaster.create({
        title: t("queue.offlineNoticeTitle", "Offline Mode Activated"),
        description: t(
          "queue.offlineNoticeDesc",
          "Internet disconnected. New scans will be safely preserved in local IndexedDB storage."
        ),
        type: "warning",
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      unsubQueue();
    };
  }, [t]);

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
    <>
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

          {/* Ambient Network Status Badge */}
          <button
            type="button"
            onClick={() => setQueueDrawerOpen(true)}
            title={
              isOnline && pendingCount === 0
                ? t("queue.badgeOnline", "Online")
                : `${t("queue.badgeOffline", "Offline")} (${pendingCount})`
            }
            aria-label={
              isOnline && pendingCount === 0
                ? "Network status: Online"
                : `Offline queue: ${pendingCount} pending scans`
            }
            className={cn(
              "relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 min-h-[36px] sm:min-h-0 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
              isOnline && pendingCount === 0
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                : "bg-amber-50 text-amber-900 border border-amber-300 shadow-sm hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700 animate-pulse"
            )}
          >
            {isOnline && pendingCount === 0 ? (
              <>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="hidden md:inline text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {t("queue.badgeOnline", "Online")}
                </span>
              </>
            ) : !isOnline ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="font-bold text-[11px] text-amber-900 dark:text-amber-200">
                  {pendingCount}
                </span>
              </>
            ) : (
              <>
                <CloudUpload className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 animate-pulse" />
                <span className="font-bold text-[11px] text-amber-900 dark:text-amber-200">
                  {pendingCount}
                </span>
              </>
            )}
          </button>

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

    {/* Offline Staging & Sync Queue Slide-over Drawer */}
    <OfflineQueueDrawer
      open={queueDrawerOpen}
      onOpenChange={setQueueDrawerOpen}
    />
  </>
);
}
