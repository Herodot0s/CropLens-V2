"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { useOptionalAuthProfile } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { UserPlus, AlertCircle, CheckCircle, ShieldCheck, Info, Loader2, Eye, EyeOff } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const { t, diagnosticLanguage } = useLanguage();
  const sharedAuth = useOptionalAuthProfile();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const getLocalizedErrorMessage = (msg: string): string => {
    const isFil = diagnosticLanguage === "fil";
    const lower = msg.toLowerCase();
    if (lower.includes("user already registered") || lower.includes("already registered")) {
      return isFil
        ? "Mayroon nang account na nakarehistro sa email address na ito."
        : "An account with this email address already exists. Please sign in instead.";
    }
    if (lower.includes("password should be at least") || lower.includes("password must be at least")) {
      return isFil
        ? "Dapat hindi bababa sa 6 na karakter ang password."
        : "Password must be at least 6 characters long.";
    }
    if (lower.includes("valid email") || lower.includes("invalid email")) {
      return isFil
        ? "Maglagay ng wastong email address."
        : "Please provide a valid email address.";
    }
    return isFil
      ? t("auth.registerErrorGeneric", "Nabigong lumikha ng account. Pakisubukan muli.")
      : t("auth.registerErrorGeneric", "Failed to create account. Please try again.");
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg(
        diagnosticLanguage === "fil"
          ? "Passwords do not match. Hindi magkatugma ang dalawang password."
          : "Passwords do not match. Please verify both password fields."
      );
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            role: "urban_farmer",
          },
        },
      });

      if (error) {
        throw error;
      }

      if (data.session) {
        if (sharedAuth) {
          await sharedAuth.refreshProfile();
        }
        router.push("/scan");
        router.refresh();
      } else {
        setSuccessMsg(
          t(
            "auth.registerSuccess",
            "Registration successful! Please check your email to confirm your account or sign in directly."
          )
        );
      }
    } catch (err: any) {
      setErrorMsg(getLocalizedErrorMessage(err.message || ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas-warm flex items-center justify-center py-10 pb-24 md:pb-10 px-4">
      {/* ex-auth-form-card */}
      <div className="w-full max-w-md bg-canvas border border-hairline rounded-md p-6 sm:p-8 shadow-none space-y-6">
        {/* Card Header */}
        <div className="space-y-3">
          <div className="flex items-center justify-start border-b border-hairline pb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-ink/60 font-semibold flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-mark" />
              <span>{t("auth.campusEyebrow", "QCU Urban Agriculture")}</span>
            </span>
          </div>

          <div className="text-center pt-2 space-y-1.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-normal text-ink leading-tight tracking-tight">
              {t("auth.registerTitle", "Register Farmer Account")}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-ink/70 leading-relaxed">
              {t(
                "auth.registerSubtitle",
                "Create a free account for QCU students, staff, and community urban farmers"
              )}
            </p>
          </div>
        </div>

        {/* Feedback Alerts */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xs bg-canvas-tint border border-error/40 p-3 text-xs text-error shadow-none"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed font-sans">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xs bg-canvas-soft border border-brand-mark/40 p-3 text-xs text-ink font-sans shadow-none"
          >
            <CheckCircle className="h-4 w-4 shrink-0 mt-0.5 text-brand-mark" />
            <span className="leading-relaxed">{successMsg}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="register-fullname"
              className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
            >
              {t("auth.fullNameLabel", "Full Name")}
            </label>
            <input
              id="register-fullname"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t("auth.fullNamePlaceholder", "Juan Dela Cruz")}
              className="w-full rounded-xs border border-field-border bg-canvas px-3.5 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
            >
              {t("auth.emailLabel", "Email Address")}
            </label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.emailPlaceholder", "farmer@qcu.edu.ph or personal email")}
              className="w-full rounded-xs border border-field-border bg-canvas px-3.5 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
            >
              {t("auth.passwordLabel", "Password")}
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.passwordRegisterPlaceholder", "At least 6 characters")}
                className="w-full rounded-xs border border-field-border bg-canvas pl-3.5 pr-12 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[48px] min-w-[48px] inline-flex items-center justify-center text-ink/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-xs transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-confirm-password"
              className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xs border border-field-border bg-canvas pl-3.5 pr-12 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] shadow-none focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? "Hide confirm password" : "Show confirm password"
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

          {/* Privilege Notice Well */}
          <div className="rounded-xs bg-canvas-soft border border-hairline p-3 text-xs text-ink/80 flex items-start gap-2 shadow-none">
            <Info className="h-4 w-4 shrink-0 text-ink/60 mt-0.5" />
            <p className="leading-relaxed font-sans">
              {t(
                "auth.privilegeNotice",
                "Registered accounts are granted Urban Farmer privileges to diagnose crops, save scans, and view historical treatments."
              )}
            </p>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={loading}
              size="lg"
              className="w-full min-h-[48px] bg-[#2a2e2a] hover:bg-[#3e443e] text-white rounded-xs font-semibold gap-2 shadow-none transition-colors field-touch-target"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t("auth.creatingAccountButton", "Creating Account...")}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>{t("auth.createAccountButton", "Create Farmer Account")}</span>
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Card Footer */}
        <div className="pt-2 border-t border-hairline text-center text-xs font-sans text-ink/70">
          <span>{t("auth.hasAccountPrompt", "Already have an account?")} </span>
          <Link
            href="/auth/login"
            className="font-medium text-link hover:underline ml-1"
          >
            {t("auth.signInLink", "Sign In")}
          </Link>
        </div>
      </div>
    </div>
  );
}
