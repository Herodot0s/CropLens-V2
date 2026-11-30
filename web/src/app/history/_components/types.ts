import type * as React from "react";
import { Bug, CircleDot, Droplets, Sprout } from "lucide-react";
import type { RemediationDirectives } from "@/components/phased-remediation";
import type {
  AdvisoryRecord,
  ConfidenceBand,
  EtiologyCategory,
} from "@/lib/advisory";
import { getSpecimenIntegrityCopy, type Language, type SpecimenIntegrityCopy } from "@/lib/i18n";
import {
  isIntegrityRejectedScan,
  normalizeRejectionReason,
  type RejectionReason,
} from "@/lib/specimen-integrity";
import { normalizeCropName } from "@/lib/taxonomy";

export interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name?: string;
  confidence: number;
  remediation?: RemediationDirectives;
}

export interface ScanRecord extends AdvisoryRecord {
  id: string;
  userId: string;
  imageUrl: string;
  storagePath?: string;
  cropContext: string;
  predictedCrop: string;
  predictedCondition: string;
  vernacularName?: string;
  confidence: number;
  isOod: boolean;
  cropMismatch?: boolean;
  detectedCrop?: string | null;
  topDiagnoses: DiagnosticCandidate[];
  remediation: RemediationDirectives;
  verifierUsed: boolean;
  verificationStatus: string;
  rejectionReason?: RejectionReason | null;
  rejection_reason?: RejectionReason | null;
  diagnosticRationale?: string;
  createdAt: string;
}

export interface HistoryGuardrailMeta {
  isIntegrityRejected: boolean;
  isCropMismatch: boolean;
  integrityCopy: SpecimenIntegrityCopy | null;
}

/**
 * Resolves typed Specimen Integrity Rejection and Crop Mismatch state for
 * `/history` summary cards and inspection dossiers (ADR-0036).
 */
export function resolveHistoryGuardrailMeta(
  scan: ScanRecord,
  diagnosticLanguage: Language
): HistoryGuardrailMeta {
  const rawReason = scan.rejectionReason ?? scan.rejection_reason ?? null;
  const normalizedReason = normalizeRejectionReason(rawReason);
  const integrityCopy = getSpecimenIntegrityCopy(normalizedReason, diagnosticLanguage);
  const status = (scan.verificationStatus || "").toLowerCase();
  const isIntegrityRejected = isIntegrityRejectedScan(scan);
  const isCropMismatch =
    !isIntegrityRejected &&
    (Boolean(scan.cropMismatch) || status === "crop_mismatch");

  return {
    isIntegrityRejected,
    isCropMismatch,
    integrityCopy,
  };
}

export type HistoryScanRecord = ScanRecord;

export interface CropThemeEntry {
  bgClass: string;
  borderClass: string;
  inkClass: string;
  dotClass: string;
  activeDotClass: string;
}

export const CROP_THEME: Record<"Tomato" | "Eggplant" | "Okra", CropThemeEntry> = {
  Tomato: {
    bgClass: "bg-crop-tomato-bg",
    borderClass: "border-crop-tomato-border",
    inkClass: "text-crop-tomato-ink",
    dotClass: "bg-crop-tomato-ink",
    activeDotClass: "bg-crop-tomato-border",
  },
  Eggplant: {
    bgClass: "bg-crop-eggplant-bg",
    borderClass: "border-crop-eggplant-border",
    inkClass: "text-crop-eggplant-ink",
    dotClass: "bg-crop-eggplant-ink",
    activeDotClass: "bg-crop-eggplant-border",
  },
  Okra: {
    bgClass: "bg-crop-okra-bg",
    borderClass: "border-crop-okra-border",
    inkClass: "text-crop-okra-ink",
    dotClass: "bg-crop-okra-ink",
    activeDotClass: "bg-crop-okra-border",
  },
};

const NEUTRAL_CROP_THEME: CropThemeEntry = {
  bgClass: "bg-canvas-warm",
  borderClass: "border-hairline",
  inkClass: "text-ink",
  dotClass: "bg-ink/60",
  activeDotClass: "bg-white/75",
};

export function getCropTheme(crop: string): CropThemeEntry {
  const canonical = normalizeCropName(crop);
  if (canonical && canonical in CROP_THEME) {
    return CROP_THEME[canonical];
  }
  return NEUTRAL_CROP_THEME;
}

export const ETIOLOGY_THEME: Record<
  EtiologyCategory,
  {
    bgClass: string;
    borderClass: string;
    inkClass: string;
    activeBorderClass: string;
    accentBarClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Healthy: {
    bgClass: "bg-etiology-healthy-bg",
    borderClass: "border-etiology-healthy-border",
    inkClass: "text-etiology-healthy-ink",
    activeBorderClass: "border-etiology-healthy-ink",
    accentBarClass: "bg-etiology-healthy-accent",
    Icon: Sprout,
  },
  Fungal: {
    bgClass: "bg-etiology-fungal-bg",
    borderClass: "border-etiology-fungal-border",
    inkClass: "text-etiology-fungal-ink",
    activeBorderClass: "border-etiology-fungal-ink",
    accentBarClass: "bg-etiology-fungal-accent",
    Icon: CircleDot,
  },
  Bacterial: {
    bgClass: "bg-etiology-bacterial-bg",
    borderClass: "border-etiology-bacterial-border",
    inkClass: "text-etiology-bacterial-ink",
    activeBorderClass: "border-etiology-bacterial-ink",
    accentBarClass: "bg-etiology-bacterial-accent",
    Icon: Droplets,
  },
  "Viral & Pests": {
    bgClass: "bg-etiology-viral-bg",
    borderClass: "border-etiology-viral-border",
    inkClass: "text-etiology-viral-ink",
    activeBorderClass: "border-etiology-viral-ink",
    accentBarClass: "bg-etiology-viral-accent",
    Icon: Bug,
  },
};

export function sanitizeScanCrop(
  predictedCrop?: string | null,
  cropContext?: string | null
): string {
  return normalizeCropName(predictedCrop) ?? normalizeCropName(cropContext) ?? "Unknown";
}

export function withSanitizedCrop(scan: ScanRecord): ScanRecord {
  const sanitizedCrop = sanitizeScanCrop(scan.predictedCrop, scan.cropContext);
  const rawSnakeCrop = (scan as { predicted_crop?: string }).predicted_crop;
  if (
    sanitizedCrop === scan.predictedCrop &&
    (!rawSnakeCrop || rawSnakeCrop === sanitizedCrop)
  ) {
    return scan;
  }
  return {
    ...scan,
    predictedCrop: sanitizedCrop,
    ...(rawSnakeCrop ? { predicted_crop: sanitizedCrop } : {}),
  };
}

export function shouldShowVernacularSubtitle(
  vernacularName: string | null | undefined,
  conditionTitle: string,
  diagnosticLanguage: string,
  hasLocalizedDisplayTitle: boolean
): boolean {
  const trimmedVernacular = (vernacularName ?? "").trim();
  if (!trimmedVernacular) {
    return false;
  }
  if (trimmedVernacular.toLowerCase() === conditionTitle.trim().toLowerCase()) {
    return false;
  }
  if (diagnosticLanguage === "fil" && hasLocalizedDisplayTitle) {
    return false;
  }
  return true;
}

export function getSteppedHistoryScan(
  scans: ScanRecord[],
  current: ScanRecord | null,
  delta: -1 | 1
): ScanRecord | null {
  if (scans.length <= 1 || !current) {
    return null;
  }
  const currentIndex = scans.findIndex((item) => item.id === current.id);
  if (currentIndex === -1) {
    return null;
  }
  const nextIndex = (currentIndex + delta + scans.length) % scans.length;
  return scans[nextIndex] ?? null;
}

export function getConfidenceIndicatorClass(
  band: ConfidenceBand,
  isHealthy: boolean,
  isOod: boolean
): string {
  if (isOod || band === "low") {
    return "bg-error";
  }
  if (band === "moderate") {
    return "bg-etiology-fungal-accent";
  }
  if (isHealthy) {
    return "bg-etiology-healthy-accent";
  }
  return "bg-[#2a2e2a]";
}
