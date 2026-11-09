export type AdvisorySource = "specimen" | "standard" | "pending" | "none";

/**
 * Resolves the advisory source for a scan record.
 * Legacy records where advisorySource is null or undefined are treated as "standard".
 */
export function resolveAdvisorySource(scan: { advisorySource?: string | null }): string {
  return scan.advisorySource ?? "standard";
}
