"use client";

import React from "react";
import { useLanguage } from "./language-provider";
import { cn } from "@/lib/utils";
import { Languages } from "lucide-react";

interface DiagnosticLanguageToggleProps {
  className?: string;
  size?: "sm" | "default";
  showLabel?: boolean;
}

/**
 * Scoped Bilingual [EN | FIL] Language Switcher
 * Exclusively controls translation of Diagnostic Findings and IPM Remediation Directives
 * while keeping the overarching CropLens web app shell in English.
 */
export function DiagnosticLanguageToggle({
  className,
  size = "default",
  showLabel = false,
}: DiagnosticLanguageToggleProps) {
  const { diagnosticLanguage, setDiagnosticLanguage } = useLanguage();

  const isSmall = size === "sm";

  return (
    <div
      className={cn("inline-flex items-center gap-2", className)}
      data-testid="diagnostic-language-toggle-wrapper"
    >
      {showLabel && (
        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground select-none">
          <Languages className="h-3.5 w-3.5 text-primary" />
          <span>Language:</span>
        </span>
      )}

      <div
        role="group"
        aria-label="Diagnostic findings and remediation language selector"
        data-testid="diagnostic-language-toggle"
        className="relative inline-flex items-center rounded-xs bg-canvas-soft p-0.5 border border-hairline shadow-none select-none"
      >
        <button
          type="button"
          onClick={() => setDiagnosticLanguage("en")}
          aria-pressed={diagnosticLanguage === "en"}
          aria-label="Switch findings and remedies to English"
          data-testid="toggle-diagnostic-en"
          className={cn(
            "relative z-10 flex items-center justify-center rounded-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer shadow-none",
            isSmall ? "h-7 px-2.5 text-[10px]" : "min-h-[36px] sm:min-h-[40px] px-3 text-xs",
            diagnosticLanguage === "en"
              ? "bg-[#2a2e2a] text-white font-bold shadow-none"
              : "text-ink/70 hover:text-ink hover:bg-canvas-tint shadow-none"
          )}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setDiagnosticLanguage("fil")}
          aria-pressed={diagnosticLanguage === "fil"}
          aria-label="Lumipat sa wikang Filipino para sa mga resulta at lunas"
          data-testid="toggle-diagnostic-fil"
          className={cn(
            "relative z-10 flex items-center justify-center rounded-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer shadow-none",
            isSmall ? "h-7 px-2.5 text-[10px]" : "min-h-[36px] sm:min-h-[40px] px-3 text-xs",
            diagnosticLanguage === "fil"
              ? "bg-[#2a2e2a] text-white font-bold shadow-none"
              : "text-ink/70 hover:text-ink hover:bg-canvas-tint shadow-none"
          )}
        >
          FIL
        </button>
      </div>
    </div>
  );
}
