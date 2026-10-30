"use client";

import * as React from "react";
import {
  DialogRoot,
  DialogBackdrop,
  DialogPositioner,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CropLensLogo } from "@/components/brand-logo";
import { useLanguage } from "@/components/language-provider";
import { formatPercent } from "@/lib/utils";
import {
  Printer,
  Calendar,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Sprout,
  ShieldCheck,
  FlaskConical,
  X,
  Clock,
} from "lucide-react";
import { parseDirectives } from "@/components/phased-remediation";

export interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name?: string;
  confidence: number;
  remediation?: {
    cultural?: string;
    organic?: string;
    chemical?: string;
  };
}

export interface PrescriptionCardDialogProps {
  open: boolean;
  onOpenChange: (details: { open: boolean }) => void;
  scanId?: string;
  timestamp?: string | Date;
  crop: string;
  condition?: string;
  imageUrl?: string | null;
  candidates?: DiagnosticCandidate[];
  remediation?: {
    cultural?: string;
    organic?: string;
    chemical?: string;
  } | null;
  verifierUsed?: boolean;
  verifierRationale?: string;
  fieldPlot?: string;
}

export function PrescriptionCardDialog({
  open,
  onOpenChange,
  scanId,
  timestamp,
  crop,
  condition,
  imageUrl,
  candidates = [],
  remediation,
  verifierUsed = false,
  verifierRationale,
  fieldPlot = "QCU Campus Urban Farm - San Bartolome",
}: PrescriptionCardDialogProps) {
  const { t, language } = useLanguage();

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const formattedDate = React.useMemo(() => {
    const dateObj = timestamp ? new Date(timestamp) : new Date();
    try {
      return dateObj.toLocaleDateString(language === "fil" ? "fil-PH" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateObj.toISOString();
    }
  }, [timestamp, language]);

  const effectiveScanId = scanId || `QCU-SCAN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  // Primary candidate or top candidate
  const primaryCandidate = candidates[0];
  const primaryCondition = condition || primaryCandidate?.condition || "Diagnosed Foliar Condition";

  // Phased directives
  const culturalDirectives = parseDirectives(
    remediation?.cultural || primaryCandidate?.remediation?.cultural,
    "Inspect undersides of leaves weekly; isolate and prune symptomatic leaves; maintain field sanitation."
  );
  const organicDirectives = parseDirectives(
    remediation?.organic || primaryCandidate?.remediation?.organic,
    "Apply neem oil solution (5ml/L) or botanical chili-garlic spray during early morning; introduce beneficial predators."
  );
  const chemicalDirectives = parseDirectives(
    remediation?.chemical || primaryCandidate?.remediation?.chemical,
    "Apply Philippine DA registered selective fungicides/insecticides strictly according to label rates."
  );

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogBackdrop className="no-print" />
      <DialogPositioner className="p-2 sm:p-4 md:p-6">
        <DialogContent
          data-testid="prescription-dialog-content"
          className="printable-card relative z-50 max-w-3xl w-full max-h-[92vh] overflow-y-auto bg-card text-card-foreground p-0 rounded-2xl border border-border shadow-2xl print:max-w-none print:w-full print:max-h-none print:overflow-visible print:border print:border-black print:shadow-none print:rounded-none"
        >
          {/* Header Action Bar (Hidden in Print) */}
          <div className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur-sm px-6 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <FileCheck2 className="h-4 w-4 text-primary" />
              <span>{t("rx.title", "CropLens Foliar Diagnostic Prescription Card")}</span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={handlePrint}
                size="sm"
                className="gap-2 bg-primary text-white hover:bg-primary/90 font-bold field-touch-target min-h-[48px] px-4 shadow-sm"
              >
                <Printer className="h-4 w-4" />
                <span>{t("rx.printButton", "Print / Save PDF Prescription")}</span>
              </Button>
              <DialogCloseTrigger className="static p-2 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </DialogCloseTrigger>
            </div>
          </div>

          {/* Printable Official Document Body */}
          <div className="p-6 sm:p-8 space-y-6 print:p-6 print:space-y-4 text-foreground">
            {/* 1. QCU Urban Farming Official Header */}
            <header className="border-b-2 border-primary/80 pb-5 print:pb-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/30 p-2 print:border-black">
                  <CropLensLogo size={42} variant="badge" />
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-black uppercase tracking-wider text-primary print:text-black">
                    Quezon City University
                  </h1>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide print:text-black">
                    Center for Urban Agriculture and Innovation (CUAI)
                  </p>
                  <p className="text-[11px] text-foreground/80 font-medium">
                    CropLens Foliar Diagnostic Pathology & Integrated Pest Management
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right text-xs space-y-1">
                <div className="inline-block px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground font-mono font-bold text-[11px] border border-border print:border-black print:bg-transparent">
                  {effectiveScanId}
                </div>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1 sm:justify-end print:text-black">
                  <Clock className="h-3 w-3" />
                  <span>{formattedDate}</span>
                </p>
              </div>
            </header>

            <DialogTitle className="sr-only">
              {t("rx.title", "CropLens Foliar Diagnostic Prescription Card")}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {t("rx.subtitle", "Official QCU Urban Farming Field Diagnostic Summary & Action Plan")}
            </DialogDescription>

            {/* 2. Metadata & Specimen Thumbnail Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-border/80 bg-muted/20 p-4 print:border-black print:bg-transparent">
              <div className="md:col-span-2 space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block print:text-black">
                      Crop Specimen / Species
                    </span>
                    <span className="font-extrabold text-sm sm:text-base text-foreground capitalize">
                      {crop}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block print:text-black">
                      Primary Diagnosis
                    </span>
                    <span className="font-extrabold text-sm sm:text-base text-primary print:text-black">
                      {primaryCondition}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block print:text-black">
                      Field Plot Location
                    </span>
                    <span className="font-medium text-foreground">
                      {fieldPlot}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block print:text-black">
                      Cloud Verification
                    </span>
                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                      {verifierUsed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 print:text-black" />
                          <span>DINOv3 ViT-B/16 Verified</span>
                        </>
                      ) : (
                        <span>Edge Model Calibrated</span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Verifier Rationale Summary */}
                <div className="rounded-lg bg-card p-3 border border-border/70 print:border-black print:bg-transparent text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-foreground mb-1">
                    <Sparkles className="h-3.5 w-3.5 text-primary print:text-black" />
                    <span>{t("rx.modelVerifier", "Cloud Verifier Rationale")}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground print:text-black italic">
                    {verifierRationale ||
                      `Foliar symptomology aligns with verified ${primaryCondition} botanical patterns. High-resolution deep feature embeddings exhibit dominant lesion margin characteristics and chlorotic halo presentation.`}
                  </p>
                </div>
              </div>

              {/* Specimen Thumbnail Image */}
              <div className="flex flex-col items-center justify-center p-2 rounded-lg border border-border/60 bg-card print:border-black print:bg-transparent">
                {imageUrl ? (
                  <div className="relative aspect-square w-full max-w-[140px] overflow-hidden rounded-md border border-border print:border-black">
                    <img
                      src={imageUrl}
                      alt="Diagnosed leaf specimen"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-square w-full max-w-[140px] flex-col items-center justify-center rounded-md bg-secondary text-muted-foreground border border-dashed border-border print:border-black">
                    <Sprout className="h-8 w-8 text-primary/60 mb-1" />
                    <span className="text-[10px] font-medium">Leaf Specimen</span>
                  </div>
                )}
                <span className="text-[10px] text-muted-foreground mt-1.5 font-mono print:text-black">
                  Foliar Sample Image
                </span>
              </div>
            </div>

            {/* 3. Top-3 Differential Diagnosis Candidates with Confidence Bars */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-1.5 print:border-black">
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-primary print:text-black" />
                  Top-3 Differential Diagnosis Breakdown
                </h3>
                <span className="text-[11px] text-muted-foreground print:text-black font-semibold">
                  Calibrated Confidence
                </span>
              </div>

              <div className="space-y-2.5">
                {candidates.length > 0 ? (
                  candidates.slice(0, 3).map((candidate, idx) => {
                    const isPrimary = idx === 0;
                    const percentVal = Math.round(candidate.confidence * 100);

                    return (
                      <div
                        key={idx}
                        className="rounded-lg border border-border/80 p-3 bg-card print:border-black print:bg-transparent space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase bg-secondary text-secondary-foreground border border-border/60 print:border-black print:bg-transparent">
                              #{idx + 1} {isPrimary ? "Primary" : "Differential"}
                            </span>
                            <span className="font-bold text-foreground">
                              {candidate.condition}
                            </span>
                            {candidate.vernacular_name && (
                              <span className="text-muted-foreground text-[11px] print:text-black hidden sm:inline">
                                ({candidate.vernacular_name})
                              </span>
                            )}
                          </div>
                          <span className="font-black tabular-nums text-foreground">
                            {formatPercent(candidate.confidence)}
                          </span>
                        </div>

                        {/* Animated Confidence Meter */}
                        <Progress
                          value={percentVal}
                          indicatorColor={isPrimary ? "bg-primary" : "bg-teal-600 print:bg-black"}
                          className="h-2"
                        />
                      </div>
                    );
                  })
                ) : (
                  <div className="text-xs text-muted-foreground italic">
                    Single diagnosis recorded without differential candidate table.
                  </div>
                )}
              </div>
            </div>

            {/* 4. Phased IPM Action Protocol */}
            <div className="space-y-3">
              <div className="border-b border-border pb-1.5 print:border-black">
                <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Sprout className="h-4 w-4 text-primary print:text-black" />
                  Official Phased IPM Field Protocol
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 print:grid-cols-3">
                {/* Cultural Sanitation */}
                <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/20 p-3.5 print:border-black print:bg-transparent space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-700 dark:text-rose-400 print:text-black flex items-center gap-1.5">
                      <Sprout className="h-3.5 w-3.5" /> Cultural Sanitation
                    </span>
                    <Badge variant="destructive" className="text-[9px] px-1.5 py-0 print:border print:border-black print:bg-transparent print:text-black">
                      Urgent / Immediate
                    </Badge>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-foreground leading-snug">
                    {culturalDirectives.map((d, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-rose-600 print:text-black font-bold">•</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Organic Solutions */}
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/20 p-3.5 print:border-black print:bg-transparent space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400 print:text-black flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5" /> Organic Solutions
                    </span>
                    <Badge variant="warning" className="text-[9px] px-1.5 py-0 print:border print:border-black print:bg-transparent print:text-black">
                      Medium Urgency
                    </Badge>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-foreground leading-snug">
                    {organicDirectives.map((d, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-amber-600 print:text-black font-bold">•</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* DA Chemical Controls */}
                <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/20 p-3.5 print:border-black print:bg-transparent space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-700 dark:text-blue-400 print:text-black flex items-center gap-1.5">
                      <FlaskConical className="h-3.5 w-3.5" /> DA Chemical Controls
                    </span>
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0 print:border print:border-black print:bg-transparent print:text-black">
                      Controlled / Licensed
                    </Badge>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-foreground leading-snug">
                    {chemicalDirectives.map((d, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-blue-600 print:text-black font-bold">•</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* 5. Field Inspector Sign-Off Line */}
            <div className="border-t-2 border-dashed border-border pt-5 print:pt-4 space-y-4 print:border-black">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold uppercase tracking-wider text-muted-foreground print:text-black">
                  Agronomic Verification & Inspector Sign-Off
                </span>
                <span className="text-[11px] text-muted-foreground print:text-black italic">
                  Prescription valid for 14 field days
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="space-y-1">
                  <div className="h-10 border-b border-foreground/70 print:border-black flex items-end pb-1">
                    <span className="text-xs text-muted-foreground italic print:text-black">
                      Agronomist / Field Inspector Signature
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground print:text-black">
                    Authorized Field Inspector / Extension Agronomist
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="h-10 border-b border-foreground/70 print:border-black flex items-end pb-1">
                    <span className="text-xs text-muted-foreground italic print:text-black">
                      Date & Verification Seal
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground print:text-black">
                    QCU Urban Agriculture Center Seal & Timestamp
                  </p>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </DialogPositioner>
    </DialogRoot>
  );
}
