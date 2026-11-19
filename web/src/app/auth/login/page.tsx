"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/language-provider";
import { useOptionalAuthProfile } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { LogIn, AlertCircle, ShieldCheck, Loader2, Eye, EyeOff } from "lucide-react";

function getSafeNextPath(rawNext: string | null | undefined): string {
  if (typeof rawNext !== "string") return "/scan";
  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return "/scan";
  }
  return trimmed;
}

export default function LoginPage() {
  const router = useRouter();
  const { t, diagnosticLanguage } = useLanguage();
  const sharedAuth = useOptionalAuthProfile();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("suspended") === "1") {
        setErrorMsg(
          "Your account has been suspended by a QCU administrator. Please contact your campus coordinator."
        );
      }
    }
  }, []);

  const getLocalizedErrorMessage = (msg: string): string => {
    const isFil = diagnosticLanguage === "fil";
    const lower = msg.toLowerCase();
    if (lower.includes("invalid login credentials") || lower.includes("invalid credentials")) {
      return isFil
        ? "Maling email address o password. Pakisuri ang iyong mga kredensyal."
        : "Invalid email address or password. Please verify your credentials.";
    }
    if (lower.includes("email not confirmed")) {
      return isFil
        ? "Hindi pa nakukumpirma ang iyong email. Pakitingnan ang iyong inbox."
        : "Email address has not been confirmed yet. Please check your inbox.";
    }
    if (lower.includes("network") || lower.includes("failed to fetch")) {
      return isFil
        ? "Hindi makakonekta sa network. Pakisuri ang iyong koneksyon sa internet."
        : "Network communication error. Please check your internet connection.";
    }
    return isFil
      ? t("auth.signInErrorGeneric", "Nabigong mag-sign in. Pakisuri ang iyong email at password.")
      : t("auth.signInErrorGeneric", "Failed to sign in. Please verify your credentials.");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw error;
      }

      if (data.session) {
        if (sharedAuth) {
          await sharedAuth.refreshProfile();
        }
        const rawNext =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("next")
            : null;
        router.push(getSafeNextPath(rawNext));
        router.refresh();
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
              {t("auth.signInTitle", "Sign In to CropLens")}
            </h1>
            <p className="font-sans text-xs sm:text-sm text-ink/70 leading-relaxed">
              {t(
                "auth.signInSubtitle",
                "Sign in to save leaf scans and view your garden history"
              )}
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xs bg-canvas-tint border border-error/40 p-3 text-xs text-error shadow-none"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed font-sans">{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
            >
              {t("auth.emailLabel", "Email Address")}
            </label>
            <input
              id="login-email"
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
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-wider"
              >
                {t("auth.passwordLabel", "Password")}
              </label>
              <Link
                href="/auth/reset-password"
                className="text-xs font-medium text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-xs py-1"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("auth.passwordPlaceholder", "••••••••")}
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
                  <span>{t("auth.signingInButton", "Signing In...")}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>{t("auth.signInButton", "Sign In")}</span>
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Card Footer */}
        <div className="pt-2 border-t border-hairline text-center text-xs font-sans text-ink/70">
          <span>{t("auth.noAccountPrompt", "Don't have an account yet?")} </span>
          <Link
            href="/auth/register"
            className="font-medium text-link hover:underline ml-1"
          >
            {t("auth.registerLink", "Register as Urban Farmer")}
          </Link>
        </div>
      </div>
    </div>
  );
}
