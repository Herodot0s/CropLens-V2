"use client";

import React from "react";
import { Leaf } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SegmentGroup } from "@/components/ui/segment-group";
import { useLanguage } from "@/components/language-provider";
import { cn } from "@/lib/utils";

export type CropChoice = "tomato" | "eggplant" | "okra";

export interface CropSelectorCardProps {
  selectedCrop: CropChoice | null;
  onCropChange: (crop: CropChoice) => void;
  disabled?: boolean;
  hasStagedImage?: boolean;
  embedded?: boolean;
}

export function CropSelectorCard({
  selectedCrop,
  onCropChange,
  disabled = false,
  hasStagedImage = false,
  embedded = false,
}: CropSelectorCardProps) {
  const { tDiagnostic, diagnosticLanguage } = useLanguage();

  const cropChoices: Array<{ id: CropChoice; label: string }> = [
    { id: "tomato", label: tDiagnostic("crop.tomato", "Tomato") },
    { id: "eggplant", label: tDiagnostic("crop.eggplant", "Eggplant") },
    { id: "okra", label: tDiagnostic("crop.okra", "Okra") },
  ];

  const content = (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm sm:text-base font-bold font-serif flex items-center gap-2 leading-none tracking-tight text-ink">
          <Leaf className="h-4 w-4 text-ink shrink-0" />
          <span>{diagnosticLanguage === "fil" ? "Piliin ang Pananim" : "Select Crop"}</span>
        </h2>
        <span className="text-xs text-ink/70">
          {diagnosticLanguage === "fil"
            ? "I-tap ang Kamatis, Talong, o Okra"
            : "Tap Tomato, Eggplant, or Okra"}
        </span>
      </div>

      <SegmentGroup
        value={selectedCrop ?? ""}
        disabled={disabled}
        onValueChange={(details) => {
          if (details.value) {
            onCropChange(details.value as CropChoice);
          }
        }}
        className={cn(
          "grid grid-cols-3 gap-2 w-full bg-canvas-soft p-1.5 rounded-xs border border-hairline transition-colors",
          hasStagedImage && !selectedCrop && "border-accent-gold ring-2 ring-accent-gold/40"
        )}
      >
        {cropChoices.map((item) => (
          <SegmentGroup.Item
            key={item.id}
            value={item.id}
            className="relative group field-touch-target min-h-[48px] px-2 sm:px-3 py-2 flex items-center justify-center text-center whitespace-normal rounded-xs border border-hairline bg-canvas text-ink data-[state=checked]:border-[#2a2e2a] data-[state=checked]:bg-[#2a2e2a] data-[state=checked]:text-white data-[state=checked]:hover:text-white shadow-none transition-colors cursor-pointer focus-within:ring-0 focus-within:ring-offset-0 data-[focus-visible]:ring-2 data-[focus-visible]:ring-focus focus-visible:outline-none"
          >
            <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-accent-gold-soft opacity-0 group-data-[state=checked]:opacity-100 transition-opacity" />
            <SegmentGroup.ItemText className="text-xs sm:text-sm font-bold leading-tight">
              {item.label}
            </SegmentGroup.ItemText>
            <SegmentGroup.ItemControl />
          </SegmentGroup.Item>
        ))}
      </SegmentGroup>

      {!selectedCrop && (
        <div
          data-testid="step1-crop-required-prompt"
          className={cn(
            "flex items-center gap-2 p-2.5 rounded-xs border text-xs text-ink transition-colors",
            hasStagedImage
              ? "border-accent-gold bg-accent-gold/20 font-semibold"
              : "border-accent-gold/50 bg-accent-gold/10 font-medium"
          )}
        >
          <Leaf className="h-4 w-4 text-accent-gold shrink-0" />
          <span>
            {tDiagnostic(
              "crop.selectPrompt",
              "Tap Tomato, Eggplant, or Okra above to analyze this leaf."
            )}
          </span>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <Card className="border border-hairline bg-canvas rounded-md shadow-none">
      <CardContent className="p-4 sm:p-6">{content}</CardContent>
    </Card>
  );
}

export default CropSelectorCard;
