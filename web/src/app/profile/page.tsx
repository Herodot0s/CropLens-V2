"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  useOptionalAuthProfile,
  type AuthProfile,
} from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle,
  Eye,
  EyeOff,
  History,
  Info,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Mail,
  Save,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

interface ScanSummary {
  totalScans: number;
  lastScanAt: string | null;
  byCrop: {
    Tomato: number;
    Eggplant: number;
    Okra: number;
  };
}

const MIN_FULL_NAME_LENGTH = 2;
const MAX_FULL_NAME_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 6;

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
  autoComplete: string;
  placeholder: string;
  minLength?: number;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
  showLabel,
  hideLabel,
  autoComplete,
  placeholder,
  minLength,
}: PasswordFieldProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xs border border-field-border bg-canvas pl-3.5 pr-12 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? hideLabel : showLabel}
          aria-pressed={show}
          className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[48px] min-w-[48px] inline-flex items-center justify-center text-ink/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-xs transition-colors"
        >
          {show ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

function getProfileInitials(
  fullName?: string | null,
  email?: string | null
): string {
  const trimmedName = (fullName || "").trim();
  if (trimmedName) {
    const parts = trimmedName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }

  const localPart = (email || "").split("@")[0]?.trim() || "";
  if (localPart) {
    const emailParts = localPart.split(/[._-]+/).filter(Boolean);
    if (emailParts.length >= 2) {
      return `${emailParts[0][0]}${emailParts[1][0]}`.toUpperCase();
    }
    return localPart.slice(0, 2).toUpperCase();
  }

  return "UF";
}

function formatJoinDate(dateValue?: string | null): string {
  if (!dateValue) return "—";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ProfilePage() {
  const router = useRouter();
  const sharedAuth = useOptionalAuthProfile();

  const [standaloneLoading, setStandaloneLoading] = useState(sharedAuth === null);
  const [standaloneToken, setStandaloneToken] = useState<string | null>(null);
  const [standaloneProfile, setStandaloneProfile] =
    useState<AuthProfile | null>(null);
  const [standaloneSuspended, setStandaloneSuspended] = useState(false);

  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryCreatedAt, setSummaryCreatedAt] = useState<string | null>(null);

  const [fullNameInput, setFullNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const lastSyncedNameRef = useRef<string | null>(null);

  useEffect(() => {
    if (sharedAuth !== null) {
      return;
    }

    let active = true;

    async function loadStandaloneAuth() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token || !session.user) {
          if (active) {
            setStandaloneToken(null);
            setStandaloneProfile(null);
            setStandaloneLoading(false);
          }
          return;
        }

        const res = await fetch("/api/auth/profile", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });

        if (res.status === 403) {
          const errJson = await res.json().catch(() => null);
          if (errJson?.code === "ACCOUNT_SUSPENDED") {
            await supabase.auth.signOut().catch(() => {});
            if (active) {
              setStandaloneSuspended(true);
              setStandaloneToken(null);
              setStandaloneProfile(null);
              setStandaloneLoading(false);
            }
            return;
          }
        }

        if (res.ok) {
          const data = await res.json();
          if (active && data?.profile) {
            setStandaloneToken(session.access_token);
            setStandaloneProfile(data.profile);
            setStandaloneLoading(false);
            return;
          }
        }

        if (active) {
          setStandaloneToken(session.access_token);
          setStandaloneProfile({
            id: session.user.id,
            email: session.user.email || "",
            fullName: session.user.user_metadata?.full_name || null,
            role: "urban_farmer",
            status: "active",
            createdAt: session.user.created_at ?? null,
          });
          setStandaloneLoading(false);
        }
      } catch {
        if (active) {
          setStandaloneLoading(false);
        }
      }
    }

    loadStandaloneAuth();
    return () => {
      active = false;
    };
  }, [sharedAuth]);

  const loading = sharedAuth ? sharedAuth.loading : standaloneLoading;
  const isSuspended = sharedAuth ? sharedAuth.isSuspended : standaloneSuspended;
  const accessToken = sharedAuth ? sharedAuth.accessToken : standaloneToken;
  const profile = sharedAuth ? sharedAuth.profile : standaloneProfile;
  const refreshSharedProfile = sharedAuth?.refreshProfile;

  const shouldRedirectToLogin =
    !loading && !isSuspended && (!accessToken || !profile);

  useEffect(() => {
    if (shouldRedirectToLogin) {
      router.replace("/auth/login?next=/profile");
    }
  }, [shouldRedirectToLogin, router]);

  useEffect(() => {
    const nextName = profile?.fullName ?? "";
    if (profile && lastSyncedNameRef.current !== nextName) {
      lastSyncedNameRef.current = nextName;
      setFullNameInput(nextName);
    }
  }, [profile]);

  useEffect(() => {
    if (loading || isSuspended || !accessToken || !profile?.id) {
      return;
    }

    let active = true;
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;

    async function loadSummary() {
      setSummaryLoading(true);
      setSummaryError(null);
      try {
        const res = await fetch("/api/auth/profile?include=summary", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          signal: controller?.signal,
        });

        if (!active) return;

        if (res.status === 403) {
          const errJson = await res.json().catch(() => null);
          if (errJson?.code === "ACCOUNT_SUSPENDED") {
            if (refreshSharedProfile) {
              await refreshSharedProfile();
            } else {
              setStandaloneSuspended(true);
            }
            return;
          }
        }

        if (!res.ok) {
          throw new Error("Unable to load your saved scan summary right now.");
        }

        const data = await res.json();
        if (!active) return;

        if (data?.scanSummary) {
          setSummary(data.scanSummary);
        }
        if (data?.profile?.createdAt) {
          setSummaryCreatedAt(data.profile.createdAt);
        }
      } catch (err: any) {
        if (!active || err?.name === "AbortError") return;
        setSummaryError(
          err?.message || "Unable to load your saved scan summary right now."
        );
      } finally {
        if (active) {
          setSummaryLoading(false);
        }
      }
    }

    loadSummary();

    return () => {
      active = false;
      controller?.abort();
    };
  }, [loading, isSuspended, accessToken, profile?.id, refreshSharedProfile]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(null);

    const trimmed = fullNameInput.trim();
    if (
      trimmed.length < MIN_FULL_NAME_LENGTH ||
      trimmed.length > MAX_FULL_NAME_LENGTH
    ) {
      setNameError(
        `Full name must be between ${MIN_FULL_NAME_LENGTH} and ${MAX_FULL_NAME_LENGTH} characters.`
      );
      return;
    }

    if (!accessToken) {
      setNameError("Your session expired. Please sign in again.");
      return;
    }

    setSavingName(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ fullName: trimmed }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 403 && data?.code === "ACCOUNT_SUSPENDED") {
          if (sharedAuth) {
            await sharedAuth.refreshProfile();
          } else {
            setStandaloneSuspended(true);
          }
          return;
        }
        throw new Error(
          data?.error || "Unable to update your display name right now."
        );
      }

      const savedName = data?.profile?.fullName ?? trimmed;
      lastSyncedNameRef.current = savedName;
      setFullNameInput(savedName);

      if (sharedAuth) {
        await sharedAuth.refreshProfile();
      } else if (data?.profile) {
        setStandaloneProfile(data.profile);
      }

      setNameSuccess("Display name updated.");
    } catch (err: any) {
      setNameError(
        err?.message || "Unable to update your display name right now."
      );
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(
        `New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "Passwords do not match. Please verify both new password fields."
      );
      return;
    }

    if (!profile?.email) {
      setPasswordError(
        "Account email is unavailable. Please sign in again before changing your password."
      );
      return;
    }

    setUpdatingPassword(true);
    try {
      const { data: verifyData, error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: profile.email,
          password: currentPassword,
        });

      if (verifyError || !verifyData?.session) {
        const rawMsg = (verifyError?.message || "").toLowerCase();
        if (rawMsg.includes("network") || rawMsg.includes("failed to fetch")) {
          throw new Error(
            "Network error while verifying your current password. Please try again."
          );
        }
        throw new Error(
          "Current password is incorrect. Please check and try again."
        );
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        throw new Error(
          updateError.message || "Failed to update password. Please try again."
        );
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setPasswordSuccess("Your password has been updated.");
    } catch (err: any) {
      setPasswordError(
        err?.message || "Failed to update password. Please try again."
      );
    } finally {
      setUpdatingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-8rem)] bg-canvas-soft text-ink flex items-center justify-center p-6 pb-24 md:pb-10">
        <div className="rounded-xs border border-hairline bg-canvas p-8 text-center space-y-3 shadow-none max-w-sm w-full">
          <Activity
            className="h-6 w-6 text-ink/60 animate-pulse mx-auto"
            aria-hidden="true"
          />
          <p className="font-sans text-sm text-ink/75">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  if (isSuspended) {
    return (
      <div className="min-h-[calc(100vh-8rem)] bg-canvas-soft text-ink flex items-center justify-center p-6 pb-24 md:pb-10">
        <div className="rounded-xs border border-hairline bg-canvas p-8 max-w-md w-full text-center space-y-4 shadow-none">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xs bg-canvas-warm border border-hairline text-error">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl font-normal text-ink">
            Account Suspended
          </h1>
          <p className="font-sans text-sm text-ink/75 leading-relaxed">
            Your campus account has been suspended by an administrator. Contact
            your QCU urban agriculture coordinator to restore access.
          </p>
          <div className="pt-2">
            <Link
              href="/auth/login"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-[48px] px-6 text-sm border border-hairline bg-canvas hover:bg-canvas-soft text-ink rounded-xs shadow-none field-touch-target"
              )}
            >
              Return to Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (shouldRedirectToLogin || !profile) {
    return (
      <div className="min-h-[calc(100vh-8rem)] bg-canvas-soft text-ink flex items-center justify-center p-6 pb-24 md:pb-10">
        <div className="rounded-xs border border-hairline bg-canvas p-8 text-center space-y-3 shadow-none max-w-sm w-full">
          <Activity
            className="h-6 w-6 text-ink/60 animate-pulse mx-auto"
            aria-hidden="true"
          />
          <h1 className="font-serif text-xl font-normal text-ink">
            Redirecting to Sign In...
          </h1>
          <p className="font-sans text-xs text-ink/70 leading-relaxed">
            Please sign in to view and manage your Urban Farmer profile.
          </p>
        </div>
      </div>
    );
  }

  const roleLabel = profile.role === "admin" ? "Admin" : "Urban Farmer";
  const statusLabel = profile.status === "suspended" ? "Suspended" : "Active";
  const displayName = profile.fullName?.trim() || profile.email || roleLabel;
  const initials = getProfileInitials(profile.fullName, profile.email);
  const joinDateText = formatJoinDate(profile.createdAt ?? summaryCreatedAt);

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas-soft text-ink py-8 pb-24 md:pb-10 px-4">
      <div className="container max-w-4xl mx-auto space-y-6">
        {/* Profile Header Band */}
        <section className="rounded-xs border border-hairline bg-canvas p-5 sm:p-8 space-y-5 shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-ink/65 font-semibold flex items-center gap-1.5">
              <ShieldCheck
                className="h-3.5 w-3.5 text-brand-mark"
                aria-hidden="true"
              />
              <span>QCU Urban Agriculture</span>
              <span className="text-hairline" aria-hidden="true">
                •
              </span>
              <span>Account Profile</span>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div
                data-testid="profile-initials-badge"
                aria-hidden="true"
                className="h-14 w-14 sm:h-16 sm:w-16 rounded-xs bg-band-teal border border-hairline text-ink font-serif text-xl sm:text-2xl flex items-center justify-center shrink-0 select-none"
              >
                {initials}
              </div>
              <div className="min-w-0 space-y-1.5">
                <h1 className="font-serif text-2xl sm:text-3xl font-normal text-ink leading-tight tracking-tight truncate">
                  {displayName}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{roleLabel}</Badge>
                  <Badge
                    variant={
                      profile.status === "suspended" ? "destructive" : "success"
                    }
                  >
                    {statusLabel}
                  </Badge>
                </div>
              </div>
            </div>

            {profile.role === "admin" && (
              <Link
                href="/admin"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full sm:w-auto min-h-[48px] px-5 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink font-semibold gap-2 shadow-none field-touch-target shrink-0"
                )}
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Open Admin Console</span>
              </Link>
            )}
          </div>
        </section>

        {/* Two-column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Account Details & Inline Display Name Edit */}
          <section
            aria-labelledby="profile-account-heading"
            className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 space-y-5 shadow-none"
          >
            <div className="border-b border-hairline pb-3 space-y-1">
              <h2
                id="profile-account-heading"
                className="font-serif text-xl font-normal text-ink"
              >
                Account Details
              </h2>
              <p className="font-sans text-xs text-ink/70 leading-relaxed">
                Update how your name appears across CropLens navigation and scan
                records.
              </p>
            </div>

            {nameError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xs bg-canvas-tint border border-error/40 p-3 text-xs text-error shadow-none"
              >
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-relaxed font-sans">{nameError}</span>
              </div>
            )}

            {nameSuccess && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xs bg-canvas-soft border border-brand-mark/40 p-3 text-xs text-ink font-sans shadow-none"
              >
                <CheckCircle
                  className="h-4 w-4 shrink-0 mt-0.5 text-brand-mark"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{nameSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveName} className="space-y-3">
              <label
                htmlFor="profile-fullname"
                className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
              >
                Display Name
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="profile-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder="Enter your full name"
                  className="flex-1 rounded-xs border border-field-border bg-canvas px-3.5 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
                />
                <Button
                  type="submit"
                  disabled={savingName}
                  className="min-h-[48px] px-5 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none transition-colors field-touch-target shrink-0"
                >
                  {savingName ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" aria-hidden="true" />
                      <span>Save Name</span>
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Read-Only Account Metadata */}
            <dl className="divide-y divide-hairline border-t border-hairline pt-2 text-sm">
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="font-sans text-xs font-semibold uppercase tracking-wider text-ink/65 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Email Address</span>
                </dt>
                <dd className="font-mono text-xs sm:text-sm text-ink truncate">
                  {profile.email || "—"}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="font-sans text-xs font-semibold uppercase tracking-wider text-ink/65 flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Account Role</span>
                </dt>
                <dd className="font-sans text-sm font-medium text-ink">
                  {roleLabel}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="font-sans text-xs font-semibold uppercase tracking-wider text-ink/65 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Account Status</span>
                </dt>
                <dd className="font-sans text-sm font-medium text-ink">
                  {statusLabel}
                </dd>
              </div>

              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="font-sans text-xs font-semibold uppercase tracking-wider text-ink/65 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Member Since</span>
                </dt>
                <dd className="font-mono text-xs sm:text-sm text-ink">
                  {joinDateText}
                </dd>
              </div>
            </dl>

            {/* Coordinator-Contact Governance Notice (No Self-Delete) */}
            <div className="rounded-xs bg-canvas-soft border border-hairline p-3.5 text-xs text-ink/80 flex items-start gap-2.5 shadow-none">
              <Info
                className="h-4 w-4 shrink-0 text-ink/60 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-relaxed font-sans">
                Need to change your email address, update your role, or
                deactivate your account? Please contact your QCU urban
                agriculture coordinator. Self-service account deletion is
                disabled to protect campus disease surveillance records.
              </p>
            </div>
          </section>

          {/* Personal Scan Summary Card */}
          <section
            aria-labelledby="profile-scan-summary-heading"
            className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 space-y-5 shadow-none"
          >
            <div className="border-b border-hairline pb-3 space-y-1">
              <h2
                id="profile-scan-summary-heading"
                className="font-serif text-xl font-normal text-ink"
              >
                Personal Scan Summary
              </h2>
              <p className="font-sans text-xs text-ink/70 leading-relaxed">
                Active non-archived leaf diagnoses saved to your account.
              </p>
            </div>

            {summaryError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xs bg-canvas-tint border border-error/40 p-3 text-xs text-error shadow-none"
              >
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="leading-relaxed font-sans">
                  {summaryError}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xs border border-hairline bg-canvas-soft p-4 space-y-1">
                <span className="block font-mono text-xs uppercase tracking-wider text-ink/65">
                  Total Saved Scans
                </span>
                <span
                  data-testid="profile-total-scans"
                  className="block font-serif text-3xl text-ink tabular-nums"
                >
                  {summaryLoading && !summary ? "—" : summary?.totalScans ?? 0}
                </span>
              </div>

              <div className="rounded-xs border border-hairline bg-canvas-soft p-4 space-y-1">
                <span className="block font-mono text-xs uppercase tracking-wider text-ink/65">
                  Last Scan Date
                </span>
                <span
                  data-testid="profile-last-scan-at"
                  className="block font-sans text-xs sm:text-sm font-medium text-ink leading-snug"
                >
                  {summaryLoading && !summary
                    ? "Loading..."
                    : summary?.lastScanAt
                      ? formatDate(summary.lastScanAt)
                      : "No scans recorded yet"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink/65">
                Saved Scans by Crop
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xs border border-[var(--crop-tomato-border)] bg-[var(--crop-tomato-bg)] p-3 text-[var(--crop-tomato-ink)]">
                  <span className="block font-sans text-xs font-semibold">
                    Tomato
                  </span>
                  <span
                    data-testid="profile-crop-count-tomato"
                    className="block font-mono text-xl font-bold tabular-nums mt-1"
                  >
                    {summary?.byCrop.Tomato ?? 0}
                  </span>
                </div>

                <div className="rounded-xs border border-[var(--crop-eggplant-border)] bg-[var(--crop-eggplant-bg)] p-3 text-[var(--crop-eggplant-ink)]">
                  <span className="block font-sans text-xs font-semibold">
                    Eggplant
                  </span>
                  <span
                    data-testid="profile-crop-count-eggplant"
                    className="block font-mono text-xl font-bold tabular-nums mt-1"
                  >
                    {summary?.byCrop.Eggplant ?? 0}
                  </span>
                </div>

                <div className="rounded-xs border border-[var(--crop-okra-border)] bg-[var(--crop-okra-bg)] p-3 text-[var(--crop-okra-ink)]">
                  <span className="block font-sans text-xs font-semibold">
                    Okra
                  </span>
                  <span
                    data-testid="profile-crop-count-okra"
                    className="block font-mono text-xl font-bold tabular-nums mt-1"
                  >
                    {summary?.byCrop.Okra ?? 0}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-1">
              <Link
                href="/history"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full min-h-[48px] px-5 rounded-xs border border-hairline bg-canvas hover:bg-canvas-soft text-ink font-semibold gap-2 shadow-none field-touch-target"
                )}
              >
                <History className="h-4 w-4" aria-hidden="true" />
                <span>View Saved Scans</span>
                <ArrowRight className="h-4 w-4 ml-auto" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>

        {/* Password Change Card (Current-Password Verified) */}
        <section
          aria-labelledby="profile-password-heading"
          className="rounded-xs border border-hairline bg-canvas p-5 sm:p-6 shadow-none"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-6 items-start">
            <div className="space-y-3">
              <div className="border-b border-hairline pb-3 space-y-1">
                <h2
                  id="profile-password-heading"
                  className="font-serif text-xl font-normal text-ink"
                >
                  Change Password
                </h2>
                <p className="font-sans text-xs text-ink/70 leading-relaxed">
                  Verify your current password before saving a new password.
                </p>
              </div>
              <div className="rounded-xs bg-canvas-soft border border-hairline p-3.5 text-xs text-ink/80 flex items-start gap-2.5 shadow-none">
                <Info
                  className="h-4 w-4 shrink-0 text-ink/60 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed font-sans">
                  Required on shared QCU campus tablets and laboratory browsers
                  so unlocked sessions cannot be altered without re-entering
                  your existing password.
                </p>
              </div>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              {passwordError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xs bg-canvas-tint border border-error/40 p-3 text-xs text-error shadow-none"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed font-sans">
                    {passwordError}
                  </span>
                </div>
              )}

              {passwordSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xs bg-canvas-soft border border-brand-mark/40 p-3 text-xs text-ink font-sans shadow-none"
                >
                  <CheckCircle
                    className="h-4 w-4 shrink-0 mt-0.5 text-brand-mark"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">{passwordSuccess}</span>
                </div>
              )}

              <PasswordField
                id="profile-current-password"
                label="Current Password"
                value={currentPassword}
                onChange={setCurrentPassword}
                show={showCurrentPassword}
                onToggle={() => setShowCurrentPassword((prev) => !prev)}
                showLabel="Show current password"
                hideLabel="Hide current password"
                autoComplete="current-password"
                placeholder="Enter your current password"
              />

              <PasswordField
                id="profile-new-password"
                label="New Password"
                value={newPassword}
                onChange={setNewPassword}
                show={showNewPassword}
                onToggle={() => setShowNewPassword((prev) => !prev)}
                showLabel="Show new password"
                hideLabel="Hide new password"
                autoComplete="new-password"
                placeholder="At least 6 characters"
                minLength={MIN_PASSWORD_LENGTH}
              />

              <PasswordField
                id="profile-confirm-password"
                label="Confirm New Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                show={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((prev) => !prev)}
                showLabel="Show confirm password"
                hideLabel="Hide confirm password"
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                minLength={MIN_PASSWORD_LENGTH}
              />

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={updatingPassword}
                  size="lg"
                  className="w-full sm:w-auto min-h-[48px] px-6 bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none transition-colors field-touch-target"
                >
                  {updatingPassword ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                      <span>Update Password</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
