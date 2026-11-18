"use client";

import React from "react";
import { Leaf } from "lucide-react";
import {
  Card,
  CardHeader,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { SegmentGroup } from "@/components/ui/segment-group";
import { useLanguage } from "@/components/language-provider";

export type CropChoice = "tomato" | "eggplant" | "okra";

export interface CropSelectorCardProps {
  selectedCrop: CropChoice | null;
  onCropChange: (crop: CropChoice) => void;
  disabled?: boolean;
}

export function CropSelectorCard({
  selectedCrop,
  onCropChange,
  disabled = false,
}: CropSelectorCardProps) {
  const { t } = useLanguage();

  const cropChoices: Array<{ id: CropChoice; label: string; sub: string }> = [
    { id: "tomato", label: t("crop.tomato", "Tomato"), sub: "Solanum lycopersicum" },
    { id: "eggplant", label: t("crop.eggplant", "Eggplant"), sub: "Solanum melongena" },
    { id: "okra", label: t("crop.okra", "Okra"), sub: "Abelmoschus esculentus" },
  ];

  return (
    <Card className="border border-hairline bg-canvas rounded-md shadow-none">
      <CardHeader className="p-6 pb-2 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center bg-canvas-warm border border-hairline text-ink font-mono text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs">
            STEP 01
          </span>
          <span className="text-[11px] font-mono text-ink/60 uppercase tracking-wider">
            Taxonomic Filter
          </span>
        </div>
        <h2 className="text-base sm:text-lg font-bold font-serif flex items-center gap-2 leading-none tracking-tight text-ink">
          <Leaf className="h-4 w-4 text-ink" />
          <span>Step 1: Select Target Crop</span>
        </h2>
        <CardDescription className="text-xs text-ink/70">
          Pinning the crop conditions the model to that species and eliminates cross-crop false positives.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-2">
        <SegmentGroup
          value={selectedCrop ?? ""}
          disabled={disabled}
          onValueChange={(details) => {
            if (details.value) {
              onCropChange(details.value as CropChoice);
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full bg-canvas-soft p-1.5 rounded-xs border border-hairline"
        >
          <SegmentGroup.Indicator />
          {cropChoices.map((item) => (
            <SegmentGroup.Item
              key={item.id}
              value={item.id}
              className="relative group field-touch-target min-h-[48px] sm:min-h-[56px] px-3 py-2 flex flex-col items-center justify-center text-center rounded-xs border border-hairline bg-canvas text-ink data-[state=checked]:border-[#2a2e2a] data-[state=checked]:bg-[#2a2e2a] data-[state=checked]:text-white shadow-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-accent-gold-soft opacity-0 group-data-[state=checked]:opacity-100 transition-opacity" />
              <SegmentGroup.ItemText className="flex flex-col items-center leading-tight">
                <span className="text-xs sm:text-sm font-bold">{item.label}</span>
                <span className="font-serif italic text-[11px] opacity-80 mt-0.5">{item.sub}</span>
              </SegmentGroup.ItemText>
              <SegmentGroup.ItemControl />
            </SegmentGroup.Item>
          ))}
        </SegmentGroup>
        {!selectedCrop && (
          <div
            data-testid="step1-crop-required-prompt"
            className="mt-3 flex items-center gap-2 p-2.5 rounded-xs border border-accent-gold/50 bg-accent-gold/10 text-xs text-ink font-medium"
          >
            <Leaf className="h-4 w-4 text-accent-gold shrink-0" />
            <span>{t("crop.selectPrompt", "Please select a target crop above (Tomato, Eggplant, or Okra) to begin foliar inspection.")}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default CropSelectorCard;
