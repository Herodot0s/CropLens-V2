"use client";

import React from "react";
import { SymptomContrastMatrix } from "@/components/symptom-contrast-matrix";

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
}

export function SymptomMatrixSection({
  candidates,
  primaryCondition,
  crop,
  symptomProfile,
  advisorySource,
}: SymptomMatrixSectionProps) {
  return (
    <section aria-label="Botanical Physical Symptom Profile" className="space-y-4">
      {/* Physical botanical symptom contrast matrix comparing morphological markers (lesion size, concentric rings, chlorotic halo) */}
      <SymptomContrastMatrix
        candidates={candidates}
        primaryCondition={primaryCondition}
        crop={crop}
        symptomProfile={symptomProfile}
        advisorySource={advisorySource}
      />
    </section>
  );
}

export default SymptomMatrixSection;
