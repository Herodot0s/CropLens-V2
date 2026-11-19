import React from "react";
import { AlertCircle, CheckCircle, Eye, EyeOff, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ScanSummary {
  totalScans: number;
  lastScanAt: string | null;
  byCrop: { Tomato: number; Eggplant: number; Okra: number };
}

export type PasswordKey = "current" | "next" | "confirm";

export const MIN_FULL_NAME_LENGTH = 2;
export const MAX_FULL_NAME_LENGTH = 100;
export const MIN_PASSWORD_LENGTH = 6;

export const CROP_SUMMARY_TILES: Array<{
  key: keyof ScanSummary["byCrop"];
  label: string;
  testId: string;
  toneClass: string;
}> = [
  {
    key: "Tomato",
    label: "Tomato",
    testId: "profile-crop-count-tomato",
    toneClass: "bg-[var(--crop-tomato-bg)] text-[var(--crop-tomato-ink)]",
  },
  {
    key: "Eggplant",
    label: "Eggplant",
    testId: "profile-crop-count-eggplant",
    toneClass: "bg-[var(--crop-eggplant-bg)] text-[var(--crop-eggplant-ink)]",
  },
  {
    key: "Okra",
    label: "Okra",
    testId: "profile-crop-count-okra",
    toneClass: "bg-[var(--crop-okra-bg)] text-[var(--crop-okra-ink)]",
  },
];

export const PASSWORD_FIELD_SPECS: Array<{
  key: PasswordKey;
  id: string;
  label: string;
  showLabel: string;
  hideLabel: string;
  autoComplete: string;
  placeholder: string;
  minLength?: number;
}> = [
  {
    key: "current",
    id: "profile-current-password",
    label: "Current Password",
    showLabel: "Show current password",
    hideLabel: "Hide current password",
    autoComplete: "current-password",
    placeholder: "Enter your current password",
  },
  {
    key: "next",
    id: "profile-new-password",
    label: "New Password",
    showLabel: "Show new password",
    hideLabel: "Hide new password",
    autoComplete: "new-password",
    placeholder: "At least 6 characters",
    minLength: MIN_PASSWORD_LENGTH,
  },
  {
    key: "confirm",
    id: "profile-confirm-password",
    label: "Confirm New Password",
    showLabel: "Show confirm password",
    hideLabel: "Hide confirm password",
    autoComplete: "new-password",
    placeholder: "Re-enter your new password",
    minLength: MIN_PASSWORD_LENGTH,
  },
];

export const readJsonSafe = (res: Response): Promise<any> =>
  res.json().catch(() => null);

export const isSuspendedPayload = (status: number, body: any): boolean =>
  (status === 403 && body?.code === "ACCOUNT_SUSPENDED") ||
  body?.profile?.status === "suspended";

export function getProfileInitials(
  fullName?: string | null,
  email?: string | null
): string {
  const trimmedName = (fullName || "").trim();
  if (trimmedName) {
    const parts = trimmedName.split(/\s+/).filter(Boolean);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }
  const localPart = (email || "").split("@")[0]?.trim() || "";
  if (localPart) {
    const emailParts = localPart.split(/[._-]+/).filter(Boolean);
    return emailParts.length >= 2
      ? `${emailParts[0][0]}${emailParts[1][0]}`.toUpperCase()
      : localPart.slice(0, 2).toUpperCase();
  }
  return "UF";
}

export function formatJoinDate(dateValue?: string | null): string {
  if (!dateValue) return "—";
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

export function StatusBanner({
  tone,
  message,
}: {
  tone: "error" | "success";
  message: string | null;
}) {
  if (!message) return null;
  const isError = tone === "error";
  const Icon = isError ? AlertCircle : CheckCircle;
  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xs p-3 text-xs font-sans",
        isError ? "bg-canvas-tint text-error" : "bg-canvas-soft text-ink"
      )}
    >
      <Icon
        className={cn("h-4 w-4 shrink-0 mt-0.5", !isError && "text-brand-mark")}
        aria-hidden="true"
      />
      <span className="leading-relaxed">{message}</span>
    </div>
  );
}

export function InfoWell({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xs bg-canvas-soft p-3.5 text-xs text-ink/80 flex items-start gap-2.5">
      <Info className="h-4 w-4 shrink-0 text-ink/60 mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed font-sans">{children}</p>
    </div>
  );
}

export function SectionHeading({
  id,
  title,
  subtitle,
}: {
  id: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="border-b border-hairline pb-3 space-y-1">
      <h2 id={id} className="font-serif text-xl font-normal text-ink">
        {title}
      </h2>
      <p className="font-sans text-xs text-ink/70 leading-relaxed">{subtitle}</p>
    </div>
  );
}

export function ProfileStateShell({
  icon,
  title,
  description,
  action,
  maxWidth = "max-w-sm",
}: {
  icon: React.ReactNode;
  title?: string;
  description: string;
  action?: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <div className="min-h-[calc(100vh-8rem)] bg-canvas-soft text-ink flex items-center justify-center p-6 pb-24 md:pb-10">
      <div
        className={cn(
          "rounded-md border border-hairline bg-canvas p-8 text-center space-y-3.5 w-full",
          maxWidth
        )}
      >
        {icon}
        {title && (
          <h1 className="font-serif text-xl sm:text-2xl font-normal text-ink">
            {title}
          </h1>
        )}
        <p className="font-sans text-sm text-ink/75 leading-relaxed">
          {description}
        </p>
        {action && <div className="pt-1">{action}</div>}
      </div>
    </div>
  );
}

export function PasswordField({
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
}: {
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
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block font-sans text-xs font-semibold text-ink/80 uppercase tracking-normal"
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
          className="w-full rounded-xs border border-field-border bg-canvas pl-3.5 pr-12 py-2.5 text-sm text-ink font-sans placeholder:text-ink/40 min-h-[48px] focus:outline-none focus:border-focus focus:ring-1 focus:ring-focus transition-colors"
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
