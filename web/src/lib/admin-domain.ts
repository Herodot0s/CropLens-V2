/**
 * CropLens V2 - Admin Console Domain Helpers (ADR-0028)
 *
 * Canonical pathology lists, rolling Outbreak Signal computation,
 * inference latency percentiles, and cascade stage metadata.
 */

import {
  ALL_CANONICAL_CROPS,
  CANONICAL_CROP_CONDITIONS,
  HEALTHY_CONDITIONS,
  isHealthyCondition,
  normalizeCropName,
  type CanonicalCrop,
} from "@/lib/taxonomy";
import { normalizeRejectionReason, type RejectionReason } from "@/lib/specimen-integrity";

export type { CanonicalCrop };
export {
  ALL_CANONICAL_CROPS,
  CANONICAL_CROP_CONDITIONS,
  HEALTHY_CONDITIONS,
  isHealthyCondition,
};

export function isNonDiagnosticCondition(condition: string | null | undefined): boolean {
  if (!condition) return true;
  const normalized = condition.trim().toLowerCase();
  return (
    normalized.includes("out of distribution") ||
    normalized.includes("crop mismatch") ||
    normalized.includes("specimen integrity rejected") ||
    normalized.includes("integrity rejected") ||
    normalized.includes("unrecognized / non-leaf") ||
    normalized === "unknown"
  );
}

export type ConditionTier = "healthy" | "guardrail" | "pathology";

export interface ConditionTierMeta {
  tier: ConditionTier;
  label: "Healthy" | "Guardrail / OOD" | "Pathology";
  badgeVariant: "success" | "warning" | "secondary";
  barColor: string;
}

/**
 * Classifies a condition label into Healthy, Guardrail / OOD, or Pathology
 * so admin prevalence bars and badges never mislabel OOD / Crop Mismatch rows.
 */
export function classifyConditionTier(
  condition: string | null | undefined
): ConditionTierMeta {
  if (isHealthyCondition(condition)) {
    return {
      tier: "healthy",
      label: "Healthy",
      badgeVariant: "success",
      barColor: "bg-emerald-700",
    };
  }
  if (isNonDiagnosticCondition(condition)) {
    return {
      tier: "guardrail",
      label: "Guardrail / OOD",
      badgeVariant: "warning",
      barColor: "bg-amber-600",
    };
  }
  return {
    tier: "pathology",
    label: "Pathology",
    badgeVariant: "secondary",
    barColor: "bg-[#8d3f2d]",
  };
}

/**
 * Sanitizes a stored or incoming crop label into a canonical crop ("Tomato", "Eggplant", "Okra"),
 * falling back to fallbackCropContext when crop is missing, "[object object]", or non-canonical.
 */
export function sanitizeCropLabel(crop: unknown, fallbackCropContext?: unknown): string {
  const direct = typeof crop === "string" ? normalizeCropName(crop) : null;
  if (direct) {
    return direct;
  }
  const fallback = normalizeCropName(String(fallbackCropContext ?? ""));
  if (fallback) {
    return fallback;
  }
  return "Unknown";
}

export interface NormalizedAcceptanceGates {
  top1_accuracy_target: number;
  macro_f1_target: number;
  recall_floor_target: number;
  top1_accuracy_met: boolean;
  macro_f1_met: boolean;
  recall_floor_met: boolean;
  all_passed: boolean;
  top1_target: number;
  top1_passed: boolean;
  macro_f1_passed: boolean;
  recall_floor_passed: boolean;
  all_gates_passed: boolean;
}

/**
 * Normalizes Model Acceptance Gate payloads from reports/metrics.json (canonical *_met / *_target)
 * and legacy aliases (*_passed / top1_target), emitting both key sets for full contract parity.
 */
export function normalizeAcceptanceGates(
  rawGates: Record<string, unknown> | null | undefined
): NormalizedAcceptanceGates {
  const gates = rawGates ?? {};
  const pickNumber = (primary: unknown, fallback: unknown, defaultVal: number): number => {
    if (typeof primary === "number" && Number.isFinite(primary)) return primary;
    if (typeof fallback === "number" && Number.isFinite(fallback)) return fallback;
    return defaultVal;
  };
  const pickBool = (primary: unknown, fallback: unknown): boolean => {
    if (typeof primary === "boolean") return primary;
    if (typeof fallback === "boolean") return fallback;
    return false;
  };

  const top1Target = pickNumber(gates.top1_accuracy_target, gates.top1_target, 0.95);
  const macroF1Target = pickNumber(gates.macro_f1_target, undefined, 0.9);
  const recallFloorTarget = pickNumber(gates.recall_floor_target, undefined, 0.8);

  const top1Met = pickBool(gates.top1_accuracy_met, gates.top1_passed);
  const macroF1Met = pickBool(gates.macro_f1_met, gates.macro_f1_passed);
  const recallFloorMet = pickBool(gates.recall_floor_met, gates.recall_floor_passed);

  const allPassed =
    typeof gates.all_passed === "boolean"
      ? gates.all_passed
      : typeof gates.all_gates_passed === "boolean"
      ? gates.all_gates_passed
      : top1Met && macroF1Met && recallFloorMet;

  return {
    top1_accuracy_target: top1Target,
    macro_f1_target: macroF1Target,
    recall_floor_target: recallFloorTarget,
    top1_accuracy_met: top1Met,
    macro_f1_met: macroF1Met,
    recall_floor_met: recallFloorMet,
    all_passed: allPassed,
    top1_target: top1Target,
    top1_passed: top1Met,
    macro_f1_passed: macroF1Met,
    recall_floor_passed: recallFloorMet,
    all_gates_passed: allPassed,
  };
}

export interface OutbreakScanInput {
  userId?: string | null;
  predictedCrop: string;
  predictedCondition: string;
  confidence: number;
  isOod?: boolean;
  cropMismatch?: boolean;
  verificationStatus?: string | null;
  rejectionReason?: string | null;
  createdAt: string | Date;
  review?: {
    verdict: string;
    correctedCrop?: string | null;
    correctedCondition?: string | null;
  } | null;
}

export interface OutbreakSignal {
  crop: string;
  condition: string;
  count: number;
  avgConfidence: number;
  latestAt: string;
  uniqueFarmers: number;
}

export interface OutbreakSignalOptions {
  windowDays?: number;
  minCount?: number;
  minConfidence?: number;
  now?: Date;
}

/**
 * Computes rolling Outbreak Signals from campus scan records.
 * Default rule: >= 3 non-healthy confirmed diagnoses of the same class
 * at >= 0.70 confidence within a rolling 7-day window.
 * Excludes unusable specimens and honors Admin Review corrections.
 */
export function computeOutbreakSignals(
  scans: OutbreakScanInput[],
  options: OutbreakSignalOptions = {}
): OutbreakSignal[] {
  const windowDays = options.windowDays ?? 7;
  const minCount = options.minCount ?? 3;
  const minConfidence = options.minConfidence ?? 0.7;
  const now = options.now ?? new Date();

  const nowMs = now.getTime();
  const cutoffMs = nowMs - windowDays * 24 * 60 * 60 * 1000;

  type Bucket = {
    crop: string;
    condition: string;
    count: number;
    confidenceSum: number;
    latestMs: number;
    farmers: Set<string>;
  };

  const buckets = new Map<string, Bucket>();

  for (const scan of scans) {
    const createdMs = new Date(scan.createdAt).getTime();
    if (!Number.isFinite(createdMs) || createdMs < cutoffMs || createdMs > nowMs + 60_000) {
      continue;
    }

    if (scan.review?.verdict === "unusable_specimen") {
      continue;
    }

    const isDisputedWithCorrection =
      scan.review?.verdict === "disputed" && Boolean(scan.review.correctedCondition);
    const isAdminConfirmed = scan.review?.verdict === "confirmed";

    if (!isDisputedWithCorrection) {
      if (
        scan.isOod ||
        scan.cropMismatch ||
        (scan.verificationStatus || "").toLowerCase() === "integrity_rejected" ||
        Boolean(normalizeRejectionReason(scan.rejectionReason))
      ) {
        continue;
      }
      if (!isAdminConfirmed && (scan.confidence ?? 0) < minConfidence) {
        continue;
      }
    }

    const effectiveCrop = isDisputedWithCorrection
      ? (scan.review?.correctedCrop || scan.predictedCrop).trim()
      : scan.predictedCrop.trim();
    const effectiveCondition = isDisputedWithCorrection
      ? (scan.review?.correctedCondition || scan.predictedCondition).trim()
      : scan.predictedCondition.trim();

    if (
      !effectiveCrop ||
      !effectiveCondition ||
      isHealthyCondition(effectiveCondition) ||
      isNonDiagnosticCondition(effectiveCondition)
    ) {
      continue;
    }

    const key = `${effectiveCrop.toLowerCase()}:::${effectiveCondition.toLowerCase()}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        crop: effectiveCrop,
        condition: effectiveCondition,
        count: 0,
        confidenceSum: 0,
        latestMs: createdMs,
        farmers: new Set<string>(),
      };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    bucket.confidenceSum += isDisputedWithCorrection ? 1 : (scan.confidence ?? 0);
    if (createdMs > bucket.latestMs) {
      bucket.latestMs = createdMs;
    }
    if (scan.userId) {
      bucket.farmers.add(scan.userId);
    }
  }

  const signals: OutbreakSignal[] = [];
  for (const bucket of Array.from(buckets.values())) {
    if (bucket.count >= minCount) {
      signals.push({
        crop: bucket.crop,
        condition: bucket.condition,
        count: bucket.count,
        avgConfidence: Number((bucket.confidenceSum / bucket.count).toFixed(4)),
        latestAt: new Date(bucket.latestMs).toISOString(),
        uniqueFarmers: bucket.farmers.size,
      });
    }
  }

  signals.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime();
  });

  return signals;
}

export interface LatencyPercentiles {
  p50Ms: number | null;
  p95Ms: number | null;
  meanMs: number | null;
  sampleCount: number;
}

export function computeLatencyPercentiles(
  latencies: Array<number | null | undefined>
): LatencyPercentiles {
  const valid = latencies
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0)
    .sort((a, b) => a - b);

  const n = valid.length;
  if (n === 0) {
    return { p50Ms: null, p95Ms: null, meanMs: null, sampleCount: 0 };
  }

  const mid = Math.floor(n / 2);
  const rawMedian = n % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
  const p95Idx = Math.min(n - 1, Math.max(0, Math.ceil(0.95 * n) - 1));
  const rawMean = valid.reduce((acc, val) => acc + val, 0) / n;

  return {
    p50Ms: Math.round(rawMedian * 10) / 10,
    p95Ms: Math.round(valid[p95Idx] * 10) / 10,
    meanMs: Math.round(rawMean * 10) / 10,
    sampleCount: n,
  };
}

export function formatLatencyDisplay(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) {
    return "—";
  }
  if (ms >= 1000) {
    return `${(ms / 1000).toFixed(2)} s`;
  }
  return `${Math.round(ms)} ms`;
}

export interface ResolutionStageMeta {
  key:
    | "integrity_rejected"
    | "crop_mismatch"
    | "ood_rejected"
    | "cloud_overridden"
    | "cloud_verified"
    | "local_resolved";
  label: string;
  tone: "default" | "secondary" | "warning" | "destructive";
}

const REJECTION_REASON_LABELS: Record<RejectionReason, string> = {
  composite_or_collage: "Collage / Composite Image",
  multi_species_frame: "Multi-Species Frame",
  digitally_edited_or_annotated: "Digitally Edited or Annotated",
  indirect_or_synthetic_media: "Indirect / Synthetic Media",
  insufficient_leaf_quality: "Insufficient Leaf Quality",
};

/**
 * Formats a canonical `rejection_reason` code into a human-readable Admin Console label.
 */
export function formatRejectionReasonLabel(
  reason: string | null | undefined
): string {
  const normalized = normalizeRejectionReason(reason);
  if (normalized) {
    return REJECTION_REASON_LABELS[normalized];
  }
  const trimmed = typeof reason === "string" ? reason.trim() : "";
  return trimmed || "—";
}

/**
 * Resolves the canonical `verifier_mode` export/telemetry tag for a scan,
 * prioritizing `integrity_rejected` before `verifierUsed`.
 */
export function getVerifierModeValue(scan: {
  verificationStatus?: string | null;
  rejectionReason?: string | null;
  cropMismatch?: boolean;
  verifierUsed?: boolean;
}): string {
  const status = (scan.verificationStatus || "").toLowerCase();
  if (
    status === "integrity_rejected" ||
    Boolean(normalizeRejectionReason(scan.rejectionReason))
  ) {
    return "integrity_rejected";
  }
  if (status === "cloud_overridden") return "cloud_overridden";
  if (scan.cropMismatch || status === "crop_mismatch") return "crop_mismatch";
  if (scan.verifierUsed) return "cloud_verified";
  return "local_dinov3";
}

export interface ScanFarmerAttributionInput {
  userId: string | null;
  user?: {
    id?: string;
    fullName: string | null;
    email: string;
  } | null;
}

export interface ScanFarmerDisplay {
  isAnonymized: boolean;
  primaryLabel: string;
  secondaryLabel: string;
}

/**
 * Formats farmer attribution for admin scan tables and drawers, distinguishing
 * deleted/anonymized accounts (`userId === null` or missing `user`) from active
 * accounts with blank profile names.
 */
export function getScanFarmerDisplay(
  scan: ScanFarmerAttributionInput
): ScanFarmerDisplay {
  if (scan.userId === null || !scan.user) {
    return {
      isAnonymized: true,
      primaryLabel: "Anonymized Farmer",
      secondaryLabel: "Account removed",
    };
  }
  const fullName = scan.user.fullName?.trim();
  const email = scan.user.email?.trim();
  return {
    isAnonymized: false,
    primaryLabel: fullName || email || "Urban Farmer",
    secondaryLabel: email || "—",
  };
}

export function getResolutionStageMeta(scan: {
  isOod?: boolean;
  cropMismatch?: boolean;
  verifierUsed?: boolean;
  verificationStatus?: string | null;
  rejectionReason?: string | null;
}): ResolutionStageMeta {
  const status = (scan.verificationStatus || "").toLowerCase();

  if (
    status === "integrity_rejected" ||
    Boolean(normalizeRejectionReason(scan.rejectionReason))
  ) {
    return {
      key: "integrity_rejected",
      label: "Integrity Rejected",
      tone: "destructive",
    };
  }
  if (scan.cropMismatch || status === "crop_mismatch") {
    return { key: "crop_mismatch", label: "Crop Mismatch", tone: "warning" };
  }
  if (scan.isOod || status === "ood_rejected") {
    return { key: "ood_rejected", label: "Unrecognized Leaf", tone: "destructive" };
  }
  if (status === "cloud_overridden") {
    return { key: "cloud_overridden", label: "Cloud Overridden", tone: "warning" };
  }
  if (scan.verifierUsed || status === "cloud_verified" || status === "verified") {
    return { key: "cloud_verified", label: "Cloud Verified", tone: "default" };
  }
  return { key: "local_resolved", label: "Local DINOv3", tone: "secondary" };
}
