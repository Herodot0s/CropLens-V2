"use client";

import React from "react";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";
import type { ProvenanceKind, SymptomTraitEntry } from "@/lib/advisory";

export interface SymptomMatrixSectionProps {
  candidates: Array<{
    crop: string;
    condition: string;
    vernacular_name?: string;
    confidence: number;
    symptoms?: Record<string, string>;
  }>;
  primaryCondition: string;
  crop: string;
  symptomProfile?: Record<string, string>;
  advisorySource?: string;
  symptomRows?: SymptomTraitEntry[];
  absentTraits?: SymptomTraitEntry[];
  provenance?: ProvenanceKind;
}

export function SymptomMatrixSection({
  candidates,
  primaryCondition,
  crop,
  symptomProfile,
  advisorySource,
  symptomRows,
  absentTraits,
  provenance,
}: SymptomMatrixSectionProps) {
  return (
    <section aria-label="Botanical Physical Symptom Profile" className="space-y-4">
      {/* Physical botanical symptom profile displaying morphological markers and collapsed absent traits */}
      <SymptomContrastMatrix
        candidates={candidates}
        primaryCondition={primaryCondition}
        crop={crop}
        symptomProfile={symptomProfile}
        advisorySource={advisorySource}
        symptomRows={symptomRows}
        absentTraits={absentTraits}
        provenance={provenance}
      />
    </section>
  );
}

export default SymptomMatrixSection;
