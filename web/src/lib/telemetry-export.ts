/**
 * CropLens V2 - RFC 4180 Telemetry & Ground-Truth CSV Export Engine
 *
 * Generates structured, compliant RFC 4180 CSV exports for campus diagnostic
 * telemetry, epidemiological research, and ADR-0027 field ground-truth curation.
 */

export interface TelemetryExportRow {
  scan_id: string;
  timestamp: string;
  crop: string;
  condition: string;
  confidence: number | string;
  verifier_mode: string;
  is_ood: boolean | string;
  latency_ms?: number | string | null;
  review_verdict?: string | null;
  corrected_crop?: string | null;
  corrected_condition?: string | null;
  rejection_reason?: string | null;
}

export interface ReviewedManifestExportRow {
  image_path: string;
  crop: string;
  class_name: string;
  split: string;
  scan_id: string;
  review_verdict: string;
  original_prediction: string;
  original_confidence: number | string;
  reviewer_notes: string;
  reviewed_at: string;
}

/**
 * Escapes an individual field value according to RFC 4180:
 * - If value is null or undefined, returns empty string.
 * - If value contains double-quotes, commas, line feeds, or carriage returns:
 *   - Encloses field in double-quotes ("...").
 *   - Any embedded double-quote is escaped with an additional double-quote ("").
 * - Otherwise, returns the field unmodified.
 */
export function escapeRfc4180(field: unknown): string {
  if (field === null || field === undefined) return "";
  const str = String(field);
  if (str.includes('"') || str.includes(",") || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Formats diagnostic telemetry records into an RFC 4180 compliant CSV string.
 * Uses CRLF line endings (\r\n) as specified by Section 2.1 of RFC 4180.
 * Header columns: scan_id,timestamp,crop,condition,confidence,verifier_mode,is_ood
 * (plus optional audit/latency columns when supplied on rows).
 */
export function formatTelemetryCsv(rows: TelemetryExportRow[]): string {
  const hasExtendedFields = rows.some(
    (r) =>
      r.latency_ms !== undefined ||
      r.review_verdict !== undefined ||
      r.corrected_crop !== undefined ||
      r.corrected_condition !== undefined ||
      r.rejection_reason !== undefined
  );

  const headers = [
    "scan_id",
    "timestamp",
    "crop",
    "condition",
    "confidence",
    "verifier_mode",
    "is_ood",
    ...(hasExtendedFields
      ? [
          "latency_ms",
          "review_verdict",
          "corrected_crop",
          "corrected_condition",
          "rejection_reason",
        ]
      : []),
  ];

  const lines = [headers.join(",")];
  for (const row of rows) {
    const formattedConfidence =
      typeof row.confidence === "number"
        ? row.confidence.toFixed(4)
        : String(row.confidence);

    const formattedIsOod =
      typeof row.is_ood === "boolean" ? String(row.is_ood) : String(row.is_ood);

    const values = [
      escapeRfc4180(row.scan_id),
      escapeRfc4180(row.timestamp),
      escapeRfc4180(row.crop),
      escapeRfc4180(row.condition),
      escapeRfc4180(formattedConfidence),
      escapeRfc4180(row.verifier_mode),
      escapeRfc4180(formattedIsOod),
    ];

    if (hasExtendedFields) {
      values.push(
        escapeRfc4180(row.latency_ms ?? ""),
        escapeRfc4180(row.review_verdict ?? ""),
        escapeRfc4180(row.corrected_crop ?? ""),
        escapeRfc4180(row.corrected_condition ?? ""),
        escapeRfc4180(row.rejection_reason ?? "")
      );
    }

    lines.push(values.join(","));
  }

  return lines.join("\r\n");
}

/**
 * Formats Admin-reviewed campus scans into canonical manifest-compatible CSV
 * for ADR-0027 field evaluation and domain adaptation.
 */
export function formatReviewedManifestCsv(rows: ReviewedManifestExportRow[]): string {
  const headers = [
    "image_path",
    "crop",
    "class_name",
    "split",
    "scan_id",
    "review_verdict",
    "original_prediction",
    "original_confidence",
    "reviewer_notes",
    "reviewed_at",
  ];

  const lines = [headers.join(",")];
  for (const row of rows) {
    const formattedConfidence =
      typeof row.original_confidence === "number"
        ? row.original_confidence.toFixed(4)
        : String(row.original_confidence);

    const values = [
      escapeRfc4180(row.image_path),
      escapeRfc4180(row.crop),
      escapeRfc4180(row.class_name),
      escapeRfc4180(row.split),
      escapeRfc4180(row.scan_id),
      escapeRfc4180(row.review_verdict),
      escapeRfc4180(row.original_prediction),
      escapeRfc4180(formattedConfidence),
      escapeRfc4180(row.reviewer_notes),
      escapeRfc4180(row.reviewed_at),
    ];
    lines.push(values.join(","));
  }

  return lines.join("\r\n");
}

/**
 * Formats a given Date into the canonical export filename:
 * croplens-telemetry-<date>.csv (e.g. croplens-telemetry-2026-10-31.csv)
 */
export function getTelemetryFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `croplens-telemetry-${yyyy}-${mm}-${dd}.csv`;
}

/**
 * Formats a given Date into the canonical reviewed ground-truth filename:
 * croplens-field-ground-truth-<date>.csv
 */
export function getReviewedManifestFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `croplens-field-ground-truth-${yyyy}-${mm}-${dd}.csv`;
}

/**
 * Triggers an instant client-side download of the CSV payload.
 */
export function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
