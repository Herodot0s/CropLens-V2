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
}

export function SymptomMatrixSection({
  candidates,
  primaryCondition,
  crop,
}: SymptomMatrixSectionProps) {
  return (
    <section aria-label="Symptom Contrast Matrix" className="space-y-4">
      {/* Physical botanical symptom contrast matrix comparing morphological markers (lesion size, concentric rings, chlorotic halo) */}
      <SymptomContrastMatrix
        candidates={candidates}
        primaryCondition={primaryCondition}
        crop={crop}
      />
    </section>
  );
}

export default SymptomMatrixSection;
