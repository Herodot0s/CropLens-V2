/**
 * Canonical Specimen Integrity Rejection taxonomy and normalization helpers (ADR-0036).
 */

export const REJECTION_REASONS = [
  "composite_or_collage",
  "multi_species_frame",
  "digitally_edited_or_annotated",
  "indirect_or_synthetic_media",
  "insufficient_leaf_quality",
] as const;

export type RejectionReason = (typeof REJECTION_REASONS)[number];

const REJECTION_REASON_SET = new Set<string>(REJECTION_REASONS);

/**
 * Type guard checking whether `value` is one of the 5 canonical rejection reasons.
 */
export function isRejectionReason(value: unknown): value is RejectionReason {
  return typeof value === "string" && REJECTION_REASON_SET.has(value);
}

/**
 * Normalizes an incoming rejection reason string to a canonical `RejectionReason`
 * or `null` when absent, blank, or unrecognized.
 */
export function normalizeRejectionReason(value: unknown): RejectionReason | null {
  if (typeof value !== "string") {
    return null;
  }
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (!cleaned || cleaned === "none" || cleaned === "null") {
    return null;
  }

  return isRejectionReason(cleaned) ? cleaned : null;
}

export interface IntegrityRejectedScanLike {
  verificationStatus?: string | null;
  rejectionReason?: string | null;
  rejection_reason?: string | null;
}

/**
 * Returns `true` when a scan record represents a Specimen Integrity Rejection
 * via either `verificationStatus === "integrity_rejected"` or a canonical `rejectionReason`.
 */
export function isIntegrityRejectedScan(
  scan: IntegrityRejectedScanLike | null | undefined
): boolean {
  if (!scan) {
    return false;
  }
  const status = (scan.verificationStatus || "").trim().toLowerCase();
  if (status === "integrity_rejected") {
    return true;
  }
  const rawReason = scan.rejectionReason ?? scan.rejection_reason ?? null;
  return normalizeRejectionReason(rawReason) !== null;
}
