"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { useOptionalAuthProfile } from "@/components/auth-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";

type RecoveryMode = "request" | "update";

const COORDINATOR_FALLBACK_GUIDANCE =
  "If email delivery is unavailable or rate-limited, please contact your QCU urban agriculture coordinator to verify your campus account and restore Urban Farmer access.";

export default function ResetPasswordPage() {
  const { t, diagnosticLanguage } = useLanguage();
  const sharedAuth = useOptionalAuthProfile();

  const [mode, setMode] = useState<RecoveryMode>("request");
  const [checkingSession, setCheckingSession] = useState(true);

  // Request email state
  const [email, setEmail] = useState("");
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);

  // Set new password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function detectRecoveryContext() {
      try {
        if (typeof window !== "undefined") {
          const searchParams = new URLSearchParams(window.location.search);
          const hashParams = new URLSearchParams(
            window.location.hash.replace(/^#/, "")
          );
          const errDesc =
            searchParams.get("error_description") ||
            hashParams.get("error_description");
          if (errDesc && active) {
            setRequestError(
              `Recovery link expired or invalid (${errDesc}). Request a new link below or contact your QCU urban agriculture coordinator.`
            );
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (active && session?.user) {
          setMode("update");
        }
      } catch (err) {
        console.error("Recovery session check failed:", err);
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    detectRecoveryContext();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setMode("update");
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestError(null);
    setRequestSuccess(null);
    setRequestLoading(true);

    try {
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/reset-password`
          : "/auth/reset-password";

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });

      if (error) {
        throw error;
      }

      setRequestSuccess(
        "Password reset instructions have been sent to your campus email. Please check your inbox and spam folder."
      );
    } catch (err: any) {
      const rawMsg = (err?.message || "").toLowerCase();
      if (rawMsg.includes("rate limit") || rawMsg.includes("too many")) {
        setRequestError(
          `Email reset rate limit reached. ${COORDINATOR_FALLBACK_GUIDANCE}`
        );
      } else if (rawMsg.includes("valid email") || rawMsg.includes("invalid email")) {
        setRequestError("Please enter a valid campus email address.");
      } else {
        setRequestError(
          `Unable to send password reset email right now. ${COORDINATOR_FALLBACK_GUIDANCE}`
        );
      }
    } finally {
      setRequestLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateError(null);
    setUpdateSuccess(null);

    if (newPassword.length < 6) {
      setUpdateError(
        diagnosticLanguage === "fil"
          ? "Dapat hindi bababa sa 6 na karakter ang bagong password."
          : "New password must be at least 6 characters long."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setUpdateError(
        diagnosticLanguage === "fil"
          ? "Passwords do not match. Hindi magkatugma ang dalawang password."
          : "Passwords do not match. Please verify both password fields."
      );
      return;
    }

    setUpdateLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw error;
      }

      if (sharedAuth) {
        await sharedAuth.refreshProfile();
      }

      setNewPassword("");
      setConfirmPassword("");
      setUpdateSuccess(
        "Your password has been updated. You can now sign in or continue using CropLens."
      );
    } catch (err: any) {
      setUpdateError(
        `${err?.message || "Failed to update password."} ${COORDINATOR_FALLBACK_GUIDANCE}`
      );
    } finally {
      setUpdateLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas-warm flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-md bg-canvas border border-hairline rounded-md p-6 sm:p-8 shadow-none space-y-6">
        {/* Card Header */}
        <div className="space-y-3">
          <div className="flex items-center justify-start border-b border-hairline pb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-ink/60 font-semibold flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-mark" aria-hidden="true" />
              <span>{t("auth.campusEyebrow", "QCU Urban Agriculture")}</span>
            </span>
          </div>

          <div className="text-center pt-2 space-y-1.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-normal text-ink leading-tight tracking-tight">
              {mode === "update" ? "Set New Password" : "Reset Farmer Password"}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-ink/70 leading-relaxed">
              {mode === "update"
                ? "Enter a new password for your Quezon City University Urban Farmer account."
                : "Enter your campus email address to receive a password recovery link."}
            </p>
          </div>
        </div>

        {checkingSession ? (
          <div className="py-6 text-center space-y-2 text-xs font-sans text-ink/70">
            <Loader2 className="h-5 w-5 animate-spin mx-auto text-ink/60" aria-hidden="true" />
            <p>Checking recovery session...</p>
          </div>
        ) : mode === "request" ? (
          <>
            {requestError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xs bg-canvas-tint border border-error/40 p-3 text-xs text-error shadow-none"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed font-sans">{requestError}</span>
              </div>
            )}

            {requestSuccess && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xs bg-canvas-soft border border-brand-mark/40 p-3 text-xs text-ink font-sans shadow-none"
              >
                <CheckCircle className="h-4 w-4 shrink-0 mt-0.5 text-brand-mark" aria-hidden="true" />
                <span className="leading-relaxed">{requestSuccess}</span>
              </div>
            )}

            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reset-email"
                  className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
                >
                  {t("auth.emailLabel", "Campus Email Address")}
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder", "farmer@qcu.edu.ph")}
                  className="w-full rounded-xs border border-field-border bg-canvas px-3.5 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
                />
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={requestLoading}
                  size="lg"
                  className="w-full min-h-[48px] bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none transition-colors field-touch-target"
                >
                  {requestLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Sending Reset Link...</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      <span>Send Password Reset Email</span>
                    </>
                  )}
                </Button>
              </div>
            </form>

            {/* Campus Coordinator Fallback Notice */}
            <div className="rounded-xs bg-canvas-soft border border-hairline p-3 text-xs text-ink/80 flex items-start gap-2 shadow-none">
              <Info className="h-4 w-4 shrink-0 text-ink/60 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed font-sans">
                {COORDINATOR_FALLBACK_GUIDANCE}
              </p>
            </div>
          </>
        ) : (
          <>
            {updateError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xs bg-canvas-tint border border-error/40 p-3 text-xs text-error shadow-none"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed font-sans">{updateError}</span>
              </div>
            )}

            {updateSuccess && (
              <div
                role="status"
                className="space-y-3 rounded-xs bg-canvas-soft border border-brand-mark/40 p-3.5 text-xs text-ink font-sans shadow-none"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle className="h-4 w-4 shrink-0 mt-0.5 text-brand-mark" aria-hidden="true" />
                  <span className="leading-relaxed">{updateSuccess}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/auth/login"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-[44px] px-4 rounded-xs border-hairline bg-canvas hover:bg-canvas-tint text-ink shadow-none"
                    )}
                  >
                    Continue to Sign In
                  </Link>
                  <Link
                    href="/scan"
                    className={cn(
                      buttonVariants({ variant: "default", size: "sm" }),
                      "min-h-[44px] px-4 rounded-xs bg-[#2a2e2a] hover:bg-[#3e443e] text-white shadow-none"
                    )}
                  >
                    Open Leaf Scanner
                  </Link>
                </div>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reset-new-password"
                  className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t("auth.passwordRegisterPlaceholder", "At least 6 characters")}
                    className="w-full rounded-xs border border-field-border bg-canvas pl-3.5 pr-12 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={
                      showNewPassword ? "Hide new password" : "Show new password"
                    }
                    aria-pressed={showNewPassword}
                    className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[48px] min-w-[48px] inline-flex items-center justify-center text-ink/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-xs transition-colors"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reset-confirm-password"
                  className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-xs border border-field-border bg-canvas pl-3.5 pr-12 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    aria-pressed={showConfirmPassword}
                    className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[48px] min-w-[48px] inline-flex items-center justify-center text-ink/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-xs transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <Button
                  type="submit"
                  disabled={updateLoading}
                  size="lg"
                  className="w-full min-h-[48px] bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none transition-colors field-touch-target"
                >
                  {updateLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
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

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setMode("request");
                  setUpdateError(null);
                }}
                className="text-xs font-medium text-link hover:underline py-2"
              >
                Send a reset email to another address instead
              </button>
            </div>
          </>
        )}

        {/* Card Footer */}
        <div className="pt-2 border-t border-hairline text-center text-xs font-sans text-ink/70">
          <span>Remembered your password? </span>
          <Link href="/auth/login" className="font-medium text-link hover:underline ml-1">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
