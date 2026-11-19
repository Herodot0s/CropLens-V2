"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useOptionalAuthProfile, type AuthProfile } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  CROP_SUMMARY_TILES,
  InfoWell,
  MAX_FULL_NAME_LENGTH,
  MIN_FULL_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  PASSWORD_FIELD_SPECS,
  PasswordField,
  ProfileStateShell,
  SectionHeading,
  StatusBanner,
  formatJoinDate,
  getProfileInitials,
  isSuspendedPayload,
  readJsonSafe,
  type PasswordKey,
  type ScanSummary,
} from "@/components/profile/profile-ui";
import { cn, formatDate } from "@/lib/utils";
import {
  Activity, AlertCircle, ArrowRight, Calendar, History, KeyRound,
  LayoutDashboard, Loader2, Mail, Save, ShieldCheck, UserCheck, type LucideIcon,
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const sharedAuth = useOptionalAuthProfile();

  const [standaloneLoading, setStandaloneLoading] = useState(sharedAuth === null);
  const [standaloneToken, setStandaloneToken] = useState<string | null>(null);
  const [standaloneProfile, setStandaloneProfile] = useState<AuthProfile | null>(null);
  const [standaloneSuspended, setStandaloneSuspended] = useState(false);

  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryCreatedAt, setSummaryCreatedAt] = useState<string | null>(null);

  const [fullNameInput, setFullNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);

  const [passwords, setPasswords] = useState<Record<PasswordKey, string>>({ current: "", next: "", confirm: "" });
  const [showPasswords, setShowPasswords] = useState<Record<PasswordKey, boolean>>({ current: false, next: false, confirm: false });
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const lastSyncedNameRef = useRef<string | null>(null);
  const refreshSharedProfile = sharedAuth?.refreshProfile;

  const handleAccountSuspended = useCallback(async () => {
    if (refreshSharedProfile) {
      await refreshSharedProfile();
      return;
    }
    await supabase.auth.signOut().catch(() => {});
    setStandaloneSuspended(true);
    setStandaloneToken(null);
    setStandaloneProfile(null);
  }, [refreshSharedProfile]);

  useEffect(() => {
    if (sharedAuth !== null) return;
    let active = true;

    async function loadStandaloneAuth() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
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
        const data = await readJsonSafe(res);

        if (isSuspendedPayload(res.status, data)) {
          await supabase.auth.signOut().catch(() => {});
          if (active) {
            setStandaloneSuspended(true);
            setStandaloneToken(null);
            setStandaloneProfile(null);
            setStandaloneLoading(false);
          }
          return;
        }

        if (active) {
          setStandaloneToken(session.access_token);
          setStandaloneProfile(
            res.ok && data?.profile
              ? data.profile
              : {
                  id: session.user.id,
                  email: session.user.email || "",
                  fullName: session.user.user_metadata?.full_name || null,
                  role: "urban_farmer",
                  status: "active",
                  createdAt: session.user.created_at ?? null,
                }
          );
          setStandaloneLoading(false);
        }
      } catch {
        if (active) setStandaloneLoading(false);
      }
    }

    loadStandaloneAuth();
    return () => { active = false; };
  }, [sharedAuth]);

  const loading = sharedAuth ? sharedAuth.loading : standaloneLoading;
  const isSuspended = sharedAuth ? sharedAuth.isSuspended : standaloneSuspended;
  const accessToken = sharedAuth ? sharedAuth.accessToken : standaloneToken;
  const profile = sharedAuth ? sharedAuth.profile : standaloneProfile;
  const hasAccessToken = Boolean(accessToken);

  const accessTokenRef = useRef<string | null>(accessToken);
  accessTokenRef.current = accessToken;

  const shouldRedirectToLogin = !loading && !isSuspended && (!accessToken || !profile);

  useEffect(() => {
    if (shouldRedirectToLogin) router.replace("/auth/login?next=/profile");
  }, [shouldRedirectToLogin, router]);

  useEffect(() => {
    const nextName = profile?.fullName ?? "";
    if (profile && lastSyncedNameRef.current !== nextName) {
      lastSyncedNameRef.current = nextName;
      setFullNameInput(nextName);
    }
  }, [profile]);

  useEffect(() => {
    if (loading || isSuspended || !hasAccessToken || !profile?.id) return;
    let active = true;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;

    async function loadSummary() {
      const token = accessTokenRef.current;
      if (!token) return;
      setSummaryLoading(true);
      setSummaryError(null);
      try {
        const res = await fetch("/api/auth/profile?include=summary", {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller?.signal,
        });
        if (!active) return;

        const data = await readJsonSafe(res);
        if (isSuspendedPayload(res.status, data)) {
          await handleAccountSuspended();
          return;
        }
        if (!res.ok) throw new Error("Unable to load your saved scan summary right now.");
        if (data?.scanSummary) setSummary(data.scanSummary);
        if (data?.profile?.createdAt) setSummaryCreatedAt(data.profile.createdAt);
      } catch (err: any) {
        if (!active || err?.name === "AbortError") return;
        setSummaryError(err?.message || "Unable to load your saved scan summary right now.");
      } finally {
        if (active) setSummaryLoading(false);
      }
    }

    loadSummary();
    return () => {
      active = false;
      controller?.abort();
    };
  }, [loading, isSuspended, hasAccessToken, profile?.id, handleAccountSuspended]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(null);

    const trimmed = fullNameInput.trim();
    if (trimmed.length < MIN_FULL_NAME_LENGTH || trimmed.length > MAX_FULL_NAME_LENGTH) {
      setNameError(`Full name must be between ${MIN_FULL_NAME_LENGTH} and ${MAX_FULL_NAME_LENGTH} characters.`);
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
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ fullName: trimmed }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok) {
        if (isSuspendedPayload(res.status, data)) {
          await handleAccountSuspended();
          return;
        }
        throw new Error(data?.error || "Unable to update your display name right now.");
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
      setNameError(err?.message || "Unable to update your display name right now.");
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!passwords.current) {
      setPasswordError("Please enter your current password.");
      return;
    }
    if (passwords.next.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError("Passwords do not match. Please verify both new password fields.");
      return;
    }
    if (!profile?.email) {
      setPasswordError("Account email is unavailable. Please sign in again before changing your password.");
      return;
    }

    setUpdatingPassword(true);
    try {
      const { data: verifyData, error: verifyError } = await supabase.auth.signInWithPassword({
        email: profile.email,
        password: passwords.current,
      });

      if (verifyError || !verifyData?.session?.access_token) {
        const rawMsg = (verifyError?.message || "").toLowerCase();
        throw new Error(
          rawMsg.includes("network") || rawMsg.includes("failed to fetch")
            ? "Network error while verifying your current password. Please try again."
            : "Current password is incorrect. Please check and try again."
        );
      }

      const verifiedToken = verifyData.session.access_token;
      if (!sharedAuth) setStandaloneToken(verifiedToken);

      const profileRes = await fetch("/api/auth/profile", {
        headers: { Authorization: `Bearer ${verifiedToken}` },
      });
      const profileData = await readJsonSafe(profileRes);
      if (isSuspendedPayload(profileRes.status, profileData)) {
        await handleAccountSuspended();
        setPasswordError("Your account has been suspended by an administrator.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({ password: passwords.next });
      if (updateError) {
        throw new Error(updateError.message || "Failed to update password. Please try again.");
      }

      if (!sharedAuth) {
        const sessionRes = await supabase.auth.getSession().catch(() => null);
        if (sessionRes?.data?.session?.access_token) {
          setStandaloneToken(sessionRes.data.session.access_token);
        }
      }

      setPasswords({ current: "", next: "", confirm: "" });
      setShowPasswords({ current: false, next: false, confirm: false });
      setPasswordSuccess("Your password has been updated.");
    } catch (err: any) {
      setPasswordError(err?.message || "Failed to update password. Please try again.");
    } finally {
      setUpdatingPassword(false);
    }
  };

  if (loading) {
    return (
      <ProfileStateShell
        icon={<Activity className="h-6 w-6 text-ink/60 animate-pulse mx-auto" aria-hidden="true" />}
        description="Loading your profile..."
      />
    );
  }

  if (isSuspended) {
    return (
      <ProfileStateShell
        maxWidth="max-w-md"
        icon={
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xs bg-canvas-warm text-error">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
        }
        title="Account Suspended"
        description="Your campus account has been suspended by an administrator. Contact your QCU urban agriculture coordinator to restore access."
        action={
          <Link href="/auth/login" className={cn(buttonVariants({ variant: "outline" }), "min-h-[48px] px-6 text-sm rounded-xs field-touch-target")}>
            Return to Sign In
          </Link>
        }
      />
    );
  }

  if (shouldRedirectToLogin || !profile) {
    return (
      <ProfileStateShell
        icon={<Activity className="h-6 w-6 text-ink/60 animate-pulse mx-auto" aria-hidden="true" />}
        title="Redirecting to Sign In..."
        description="Please sign in to view and manage your Urban Farmer profile."
      />
    );
  }

  const roleLabel = profile.role === "admin" ? "Admin" : "Urban Farmer";
  const statusLabel = profile.status === "suspended" ? "Suspended" : "Active";
  const displayName = profile.fullName?.trim() || profile.email || roleLabel;
  const initials = getProfileInitials(profile.fullName, profile.email);
  const joinDateText = formatJoinDate(profile.createdAt ?? summaryCreatedAt);

  const accountMetadataRows: Array<{ label: string; icon: LucideIcon; value: string; mono?: boolean }> = [
    { label: "Email Address", icon: Mail, value: profile.email || "—", mono: true },
    { label: "Account Role", icon: UserCheck, value: roleLabel },
    { label: "Account Status", icon: ShieldCheck, value: statusLabel },
    { label: "Member Since", icon: Calendar, value: joinDateText, mono: true },
  ];

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas-soft text-ink py-8 pb-24 md:pb-10 px-4">
      <div className="container max-w-4xl mx-auto space-y-6">
        <section className="rounded-md border border-hairline bg-canvas p-5 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <span className="font-mono text-xs uppercase tracking-normal text-ink/65 font-semibold flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-mark" aria-hidden="true" />
              <span>QCU Urban Agriculture</span>
              <span className="text-hairline" aria-hidden="true">•</span>
              <span>Account Profile</span>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div
                data-testid="profile-initials-badge"
                aria-hidden="true"
                className="h-14 w-14 sm:h-16 sm:w-16 rounded-xs bg-band-teal text-ink font-serif text-xl sm:text-2xl flex items-center justify-center shrink-0 select-none"
              >
                {initials}
              </div>
              <div className="min-w-0 space-y-1.5">
                <h1 className="font-serif text-2xl sm:text-3xl font-normal text-ink leading-tight tracking-normal truncate">
                  {displayName}
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{roleLabel}</Badge>
                  <Badge variant={profile.status === "suspended" ? "destructive" : "success"}>{statusLabel}</Badge>
                </div>
              </div>
            </div>

            {profile.role === "admin" && (
              <Link href="/admin" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto min-h-[48px] px-5 font-semibold gap-2 field-touch-target shrink-0")}>
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Open Admin Console</span>
              </Link>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <section aria-labelledby="profile-account-heading" className="rounded-md border border-hairline bg-canvas p-5 sm:p-6 space-y-5">
            <SectionHeading
              id="profile-account-heading"
              title="Account Details"
              subtitle="Update how your name appears across CropLens navigation and scan records."
            />
            <StatusBanner tone="error" message={nameError} />
            <StatusBanner tone="success" message={nameSuccess} />

            <form noValidate onSubmit={handleSaveName} className="space-y-3">
              <label htmlFor="profile-fullname" className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-normal">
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
                  className="flex-1 rounded-xs border border-field-border bg-canvas px-3.5 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
                />
                <Button type="submit" disabled={savingName} className="min-h-[48px] px-5 font-semibold gap-2 field-touch-target shrink-0">
                  {savingName ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                  <span>{savingName ? "Saving..." : "Save Name"}</span>
                </Button>
              </div>
            </form>

            <dl className="divide-y divide-hairline border-t border-hairline pt-2 text-sm">
              {accountMetadataRows.map(({ label, icon: RowIcon, value, mono }) => (
                <div key={label} className="py-3 flex items-center justify-between gap-3">
                  <dt className="font-sans text-xs font-semibold uppercase tracking-normal text-ink/65 flex items-center gap-1.5">
                    <RowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </dt>
                  <dd className={mono ? "font-mono text-xs sm:text-sm text-ink truncate" : "font-sans text-sm font-medium text-ink"}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <InfoWell>
              Need to change your email address, update your role, or deactivate your account? Please contact your QCU urban agriculture coordinator. Self-service account deletion is disabled to protect campus disease surveillance records.
            </InfoWell>
          </section>

          <section aria-labelledby="profile-scan-summary-heading" className="rounded-md border border-hairline bg-canvas p-5 sm:p-6 space-y-5">
            <SectionHeading
              id="profile-scan-summary-heading"
              title="Personal Scan Summary"
              subtitle="Active non-archived leaf diagnoses saved to your account."
            />
            <StatusBanner tone="error" message={summaryError} />

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xs bg-canvas-soft p-4 space-y-1">
                <span className="block font-mono text-xs uppercase tracking-normal text-ink/65">Total Saved Scans</span>
                <span data-testid="profile-total-scans" className="block font-serif text-3xl text-ink tabular-nums">
                  {summaryLoading && !summary ? "—" : summary?.totalScans ?? 0}
                </span>
              </div>
              <div className="rounded-xs bg-canvas-soft p-4 space-y-1">
                <span className="block font-mono text-xs uppercase tracking-normal text-ink/65">Last Scan Date</span>
                <span data-testid="profile-last-scan-at" className="block font-sans text-xs sm:text-sm font-medium text-ink leading-snug">
                  {summaryLoading && !summary ? "Loading..." : summary?.lastScanAt ? formatDate(summary.lastScanAt) : "No scans recorded yet"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block font-mono text-xs font-semibold uppercase tracking-normal text-ink/65">Saved Scans by Crop</span>
              <div className="grid grid-cols-3 gap-2.5">
                {CROP_SUMMARY_TILES.map((tile) => (
                  <div key={tile.key} className={cn("rounded-xs p-3", tile.toneClass)}>
                    <span className="block font-sans text-xs font-semibold">{tile.label}</span>
                    <span data-testid={tile.testId} className="block font-mono text-xl font-bold tabular-nums mt-1">
                      {summary?.byCrop[tile.key] ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-1">
              <Link href="/history" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full min-h-[48px] px-5 font-semibold gap-2 field-touch-target")}>
                <History className="h-4 w-4" aria-hidden="true" />
                <span>View Saved Scans</span>
                <ArrowRight className="h-4 w-4 ml-auto" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>

        <section aria-labelledby="profile-password-heading" className="rounded-md border border-hairline bg-canvas p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-6 items-start">
            <div className="space-y-3">
              <SectionHeading
                id="profile-password-heading"
                title="Change Password"
                subtitle="Verify your current password before saving a new password."
              />
              <InfoWell>
                Required on shared QCU campus tablets and laboratory browsers so unlocked sessions cannot be altered without re-entering your existing password.
              </InfoWell>
            </div>

            <form noValidate onSubmit={handlePasswordChange} className="space-y-4">
              <StatusBanner tone="error" message={passwordError} />
              <StatusBanner tone="success" message={passwordSuccess} />

              {PASSWORD_FIELD_SPECS.map((field) => (
                <PasswordField
                  key={field.id}
                  id={field.id}
                  label={field.label}
                  value={passwords[field.key]}
                  onChange={(value) => setPasswords((prev) => ({ ...prev, [field.key]: value }))}
                  show={showPasswords[field.key]}
                  onToggle={() => setShowPasswords((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                  showLabel={field.showLabel}
                  hideLabel={field.hideLabel}
                  autoComplete={field.autoComplete}
                  placeholder={field.placeholder}
                  minLength={field.minLength}
                />
              ))}

              <div className="pt-1">
                <Button type="submit" disabled={updatingPassword} size="lg" className="w-full sm:w-auto min-h-[48px] px-6 font-semibold gap-2 field-touch-target">
                  {updatingPassword ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
                  <span>{updatingPassword ? "Updating Password..." : "Update Password"}</span>
                </Button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
