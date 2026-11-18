"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { useOptionalAuthProfile } from "@/components/auth-provider";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertCircle,
  Camera,
  ClipboardList,
  Cpu,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  TableProperties,
  Users,
} from "lucide-react";

export interface AdminUserProfile {
  id: string;
  email: string;
  fullName: string | null;
  role: string;
  status: string;
}

interface AdminSessionContextValue {
  accessToken: string | null;
  adminProfile: AdminUserProfile | null;
  loading: boolean;
  isAdmin: boolean | null;
  isSuspended: boolean;
}

const AdminSessionContext = createContext<AdminSessionContextValue>({
  accessToken: null,
  adminProfile: null,
  loading: true,
  isAdmin: null,
  isSuspended: false,
});

export function useAdminSession() {
  return useContext(AdminSessionContext);
}

const ADMIN_NAV_ITEMS = [
  {
    href: "/admin",
    label: "Overview",
    description: "Campus telemetry & signals",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/scans",
    label: "Scan Explorer",
    description: "Filter, review & export scans",
    icon: TableProperties,
    exact: false,
  },
  {
    href: "/admin/surveillance",
    label: "Surveillance",
    description: "Outbreak signals & prevalence",
    icon: ShieldAlert,
    exact: false,
  },
  {
    href: "/admin/users",
    label: "User Accounts",
    description: "Roles & account status",
    icon: Users,
    exact: false,
  },
  {
    href: "/admin/model",
    label: "Model Health",
    description: "Live engine & acceptance gates",
    icon: Cpu,
    exact: false,
  },
  {
    href: "/admin/audit",
    label: "Action Log",
    description: "Administrative audit trail",
    icon: ClipboardList,
    exact: false,
  },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const sharedAuth = useOptionalAuthProfile();

  const [standaloneAccessToken, setStandaloneAccessToken] = useState<string | null>(null);
  const [standaloneAdminProfile, setStandaloneAdminProfile] = useState<AdminUserProfile | null>(null);
  const [standaloneLoading, setStandaloneLoading] = useState(sharedAuth === null);
  const [standaloneIsAdmin, setStandaloneIsAdmin] = useState<boolean | null>(null);
  const [standaloneIsSuspended, setStandaloneIsSuspended] = useState(false);

  useEffect(() => {
    if (sharedAuth !== null) {
      return;
    }

    let active = true;

    async function verifyAdminAccess() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          if (active) {
            setStandaloneAccessToken(null);
            setStandaloneAdminProfile(null);
            setStandaloneIsAdmin(false);
            setStandaloneLoading(false);
          }
          return;
        }

        const profileRes = await fetch("/api/auth/profile", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });

        if (profileRes.status === 403) {
          const errJson = await profileRes.json().catch(() => null);
          if (errJson?.code === "ACCOUNT_SUSPENDED") {
            await supabase.auth.signOut();
            if (active) {
              setStandaloneIsSuspended(true);
              setStandaloneIsAdmin(false);
              setStandaloneAccessToken(null);
              setStandaloneAdminProfile(null);
              setStandaloneLoading(false);
            }
            return;
          }
        }

        if (!profileRes.ok) {
          if (active) {
            setStandaloneAccessToken(session.access_token);
            setStandaloneIsAdmin(false);
            setStandaloneLoading(false);
          }
          return;
        }

        const profileData = await profileRes.json();
        const profile = profileData.profile as AdminUserProfile | undefined;

        if (!profile || profile.role !== "admin" || profile.status === "suspended") {
          if (active) {
            setStandaloneAccessToken(
              profile?.status === "suspended" ? null : session.access_token
            );
            setStandaloneIsSuspended(profile?.status === "suspended");
            setStandaloneIsAdmin(false);
            setStandaloneLoading(false);
          }
          return;
        }

        if (active) {
          setStandaloneAccessToken(session.access_token);
          setStandaloneAdminProfile(profile);
          setStandaloneIsAdmin(true);
          setStandaloneIsSuspended(false);
          setStandaloneLoading(false);
        }
      } catch {
        if (active) {
          setStandaloneIsAdmin(false);
          setStandaloneLoading(false);
        }
      }
    }

    verifyAdminAccess();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setStandaloneAccessToken(null);
        setStandaloneAdminProfile(null);
        setStandaloneIsAdmin(false);
        setStandaloneLoading(false);
      } else {
        verifyAdminAccess();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [sharedAuth, router]);

  const accessToken = sharedAuth ? sharedAuth.accessToken : standaloneAccessToken;
  const loading = sharedAuth ? sharedAuth.loading : standaloneLoading;
  const isSuspended = sharedAuth ? sharedAuth.isSuspended : standaloneIsSuspended;
  const adminProfile: AdminUserProfile | null = sharedAuth
    ? sharedAuth.profile &&
      sharedAuth.profile.role === "admin" &&
      sharedAuth.profile.status !== "suspended"
      ? {
          id: sharedAuth.profile.id,
          email: sharedAuth.profile.email,
          fullName: sharedAuth.profile.fullName ?? null,
          role: sharedAuth.profile.role,
          status: sharedAuth.profile.status ?? "active",
        }
      : null
    : standaloneAdminProfile;

  const isAdmin: boolean | null = sharedAuth
    ? loading
      ? null
      : isSuspended
        ? false
        : Boolean(adminProfile)
    : standaloneIsAdmin;

  const shouldRedirectToLogin =
    !loading && !isSuspended && !accessToken && !adminProfile;

  useEffect(() => {
    if (shouldRedirectToLogin) {
      router.replace(
        `/auth/login?next=${encodeURIComponent(pathname || "/admin")}`
      );
    }
  }, [shouldRedirectToLogin, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas-soft text-ink flex items-center justify-center p-6">
        <div className="rounded-md border border-hairline bg-canvas p-8 text-center space-y-3 shadow-none max-w-sm w-full">
          <Activity className="h-6 w-6 text-ink/60 animate-pulse mx-auto" />
          <p className="font-sans text-sm text-ink/75">
            {t("common.loading", "Loading Admin Console...")}
          </p>
        </div>
      </div>
    );
  }

  if (isSuspended) {
    return (
      <div className="min-h-screen bg-canvas-soft text-ink flex items-center justify-center p-6">
        <div className="rounded-md border border-hairline bg-canvas p-8 max-w-md w-full text-center space-y-4 shadow-none">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xs bg-canvas-warm border border-hairline text-error">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            Account Suspended
          </h2>
          <p className="font-sans text-sm text-ink/75 leading-relaxed">
            Your campus account has been suspended by an administrator. Contact your QCU urban agriculture coordinator to restore access.
          </p>
          <div className="pt-2">
            <Link
              href="/auth/login"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-[48px] px-6 text-sm border border-hairline bg-canvas hover:bg-canvas-soft text-ink rounded-xs shadow-none"
              )}
            >
              Return to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (shouldRedirectToLogin) {
    return (
      <div className="min-h-screen bg-canvas-soft text-ink flex items-center justify-center p-6">
        <div className="rounded-md border border-hairline bg-canvas p-8 text-center space-y-3 shadow-none max-w-sm w-full">
          <Activity className="h-6 w-6 text-ink/60 animate-pulse mx-auto" aria-hidden="true" />
          <h2 className="font-serif text-xl font-normal text-ink">
            Redirecting to Sign In...
          </h2>
          <p className="font-sans text-xs text-ink/70 leading-relaxed">
            Please sign in with an active QCU administrator account to access the Admin Console.
          </p>
        </div>
      </div>
    );
  }

  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-canvas-soft text-ink flex items-center justify-center p-6">
        <div className="rounded-md border border-hairline bg-canvas p-8 max-w-md w-full text-center space-y-4 shadow-none">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xs bg-canvas-warm border border-hairline text-error">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="font-serif text-2xl font-normal text-ink">
            {t(
              "admin.accessDenied",
              "Access Denied: Your account does not have active administrator privileges."
            )}
          </h2>
          <p className="font-sans text-sm text-ink/75 leading-relaxed">
            {t(
              "admin.accessDeniedSubtitle",
              "This console is restricted to active QCU urban agriculture administrators."
            )}
          </p>
          <div className="pt-2">
            <Link
              href="/scan"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-[48px] px-6 text-sm border border-hairline bg-canvas hover:bg-canvas-soft text-ink rounded-xs shadow-none"
              )}
            >
              {t("admin.returnScanner", "Return to Leaf Scanner")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminSessionContext.Provider
      value={{ accessToken, adminProfile, loading, isAdmin, isSuspended }}
    >
      <div className="min-h-screen bg-canvas-soft text-ink">
        <div className="container max-w-[1200px] mx-auto px-4 py-6 sm:py-8 space-y-6">
          {/* Admin Console Masthead */}
          <header className="rounded-xs border border-hairline bg-canvas p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 shadow-none">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs uppercase tracking-wider text-ink/70 font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand-mark" />
                  <span>{t("admin.badge", "Admin Console")}</span>
                </span>
                <span className="text-hairline">•</span>
                <span className="font-mono text-xs text-ink/70">
                  QCU Urban Agriculture
                </span>
                {adminProfile?.email && (
                  <>
                    <span className="text-hairline">•</span>
                    <span className="font-mono text-xs text-ink/70">
                      {adminProfile.email}
                    </span>
                  </>
                )}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-normal text-ink leading-tight tracking-tight">
                {t("admin.title", "QCU Urban Farming Admin Console")}
              </h1>
              <p className="font-sans text-sm sm:text-base text-ink/75 leading-relaxed">
                {t(
                  "admin.subtitle",
                  "Campus-wide foliar disease surveillance, scan review, model health, and user governance."
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/scan"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "gap-2 min-h-[48px] px-5 py-2.5 border border-hairline bg-canvas hover:bg-canvas-soft text-ink font-medium shadow-none rounded-xs"
                )}
              >
                <Camera className="h-4 w-4" />
                <span className="font-sans text-sm font-semibold">
                  {t("admin.openScanner", "Open Scanner")}
                </span>
              </Link>
            </div>
          </header>

          {/* Sidebar + Route Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
            {/* Persistent Sidebar Navigation */}
            <aside
              aria-label="Admin Console Navigation"
              className="rounded-md border border-hairline bg-canvas p-2.5 shadow-none lg:sticky lg:top-24"
            >
              <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1.5">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname?.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-2.5 rounded-xs min-h-[48px] transition-colors text-left",
                        isActive
                          ? "bg-[#2a2e2a] text-white"
                          : "text-ink hover:bg-canvas-tint"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-white" : "text-ink/70"
                        )}
                      />
                      <div className="min-w-0">
                        <div className="font-sans text-sm font-semibold leading-tight truncate">
                          {item.label}
                        </div>
                        <div
                          className={cn(
                            "font-sans text-xs leading-tight truncate mt-0.5 hidden lg:block",
                            isActive ? "text-white/75" : "text-ink/60"
                          )}
                        >
                          {item.description}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </nav>
            </aside>

            {/* Main Content */}
            <div className="min-w-0 space-y-6">{children}</div>
          </div>
        </div>
      </div>
    </AdminSessionContext.Provider>
  );
}
