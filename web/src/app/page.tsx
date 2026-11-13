"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import {
  AccordionRoot,
  AccordionItem,
  AccordionItemTrigger,
  AccordionItemContent,
  AccordionItemIndicator,
} from "@/components/ui/accordion";
import { useLanguage } from "@/components/language-provider";
import {
  Camera,
  Leaf,
  ShieldCheck,
  Sprout,
  BookOpen,
  Layers,
} from "lucide-react";
import {
  HeroIntakeConsole,
  PhotographyDirectives,
  HerbariumSpecimenTray,
  SupportedCropsRoster,
} from "./_components";

const WORKFLOW_STEPS = [
  { step: "01", icon: Camera, titleKey: "home.ribbon.step1Title", descKey: "home.ribbon.step1Desc" },
  { step: "02", icon: Leaf, titleKey: "home.ribbon.step2Title", descKey: "home.ribbon.step2Desc" },
  { step: "03", icon: ShieldCheck, titleKey: "home.ribbon.step3Title", descKey: "home.ribbon.step3Desc" },
] as const;

const GUARANTEE_CARDS = [
  { icon: Leaf, subKey: "home.telemetry.backboneTitle", titleKey: "home.guarantees.conditionsTitle", descKey: "home.guarantees.conditionsDesc" },
  { icon: ShieldCheck, subKey: "home.telemetry.lossTitle", titleKey: "home.guarantees.freeTitle", descKey: "home.guarantees.freeDesc" },
  { icon: Sprout, subKey: "home.telemetry.cropsTitle", titleKey: "home.guarantees.organicTitle", descKey: "home.guarantees.organicDesc" },
  { icon: Layers, subKey: "home.telemetry.controlsTitle", titleKey: "home.guarantees.offlineTitle", descKey: "home.guarantees.offlineDesc" },
] as const;

const RESEARCH_CARDS = [
  { titleKey: "home.research.backboneTitle", badge: "ViT-B/16", valKey: "home.research.backboneVal", descKey: "home.research.backboneDesc" },
  { titleKey: "home.research.lossTitle", badge: "s=64, m=0.5", valKey: "home.research.lossVal", descKey: "home.research.lossDesc" },
  { titleKey: "home.research.datasetTitle", badge: "24 Classes", valKey: "home.research.datasetVal", descKey: "home.research.datasetDesc" },
  { titleKey: "home.research.ipmTitle", badge: "DA-BAR", valKey: "home.research.ipmVal", descKey: "home.research.ipmDesc" },
] as const;

export default function HomePage() {
  const { tDiagnostic } = useLanguage();
  const t = tDiagnostic;

  return (
    <div className="relative min-h-screen bg-canvas text-ink antialiased selection:bg-accent-gold-soft selection:text-ink">
      {/* =========================================================================
          BAND 1: Asymmetric 2-Column Hero & Field Diagnostic Intake (Above-the-fold)
          Rung 4 on Botanical Neutral Ladder: bg-canvas-warm, py-8 sm:py-10 lg:py-14, border-b border-hairline
          ========================================================================= */}
      <section aria-label="Field Diagnostic Intake" className="w-full bg-canvas-warm py-8 sm:py-10 lg:py-14 border-b border-hairline">
        <div className="container max-w-[1140px] mx-auto px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_auto] gap-8 xl:gap-12 items-start">
            {/* Left Column Part 1: Headline Block (Row 1 on Desktop, 1st on Mobile) */}
            <div className="col-span-1 lg:col-span-5 lg:col-start-1 lg:row-start-1 order-1 space-y-4 text-left">
              {/* QCU Urban Agriculture Eyebrow */}
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xs bg-canvas-soft border border-hairline text-ink text-xs font-mono font-medium shadow-none">
                <Leaf className="h-3.5 w-3.5 text-brand-mark shrink-0" />
                <span>{t("home.badge")}</span>
              </div>

              {/* Georgia display serif headline */}
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-4xl xl:text-[42px] font-normal text-ink leading-[1.18] tracking-tight">
                {t("home.headline")}
              </h1>

              {/* 40x4px Harvest Gold rule directly under the headline */}
              <div
                className="w-10 h-1 bg-accent-gold rounded-none my-4 hero-eyebrow-rule"
                aria-hidden="true"
              />

              {/* Grounded subheadline in text-ink/80 */}
              <p className="text-sm sm:text-base text-ink/80 leading-relaxed max-w-xl">
                {t("home.subheadline")}
              </p>
            </div>

            {/* Right Column: Hero Intake Console at eye level (Spans Rows 1 & 2 on Desktop, 2nd on Mobile) */}
            <div className="col-span-1 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 order-2 w-full max-w-[640px] xl:max-w-[680px] lg:ml-auto">
              <HeroIntakeConsole />
            </div>

            {/* Left Column Part 2: Vertically Stacked 01 -> 02 -> 03 Diagnostic Pipeline Stepper */}
            {/* Sits below headline in left column (Row 2 on Desktop, 3rd on Mobile) */}
            <div className="col-span-1 lg:col-span-5 lg:col-start-1 lg:row-start-2 order-3 space-y-3 pt-2">
              <div className="text-[11px] font-mono uppercase tracking-widest text-ink/60 font-semibold mb-1">
                Diagnostic Pipeline
              </div>
              <div className="space-y-2.5">
                {WORKFLOW_STEPS.map(({ step, icon: Icon, titleKey, descKey }) => (
                  <div
                    key={step}
                    className="p-3.5 sm:p-4 rounded-md border border-hairline bg-canvas-soft shadow-none flex items-start gap-3.5 transition-colors hover:bg-canvas-tint"
                  >
                    <div className="flex flex-col items-center shrink-0">
                      <span className="text-xs font-mono font-bold text-ink/60 leading-none">{step}</span>
                      <div className="mt-1.5 p-2 rounded-xs bg-canvas text-ink border border-hairline shadow-none">
                        <Icon className="h-4 w-4 text-ink" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h2 className="text-sm sm:text-base font-bold text-ink mb-1">
                        {t(titleKey).replace(/^\d+\.\s*/, "")}
                      </h2>
                      <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">{t(descKey)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: Field Photography Directives */}
      <PhotographyDirectives />

      {/* Band 4: Daylight Specimen Herbarium Tray */}
      <HerbariumSpecimenTray />

      {/* Band 5: Supported Urban Crops */}
      <SupportedCropsRoster />

      {/* =========================================================================
          BAND 6: Four Field-Tested Guarantees for QC Urban Farmers
          Band Forest: bg-band-forest text-white, py-12, border-b border-hairline
          ========================================================================= */}
      <section aria-label={t("home.guarantees.title")} className="w-full bg-band-forest text-white py-12 border-b border-hairline">
        <div className="container max-w-[1140px] mx-auto px-6 sm:px-8">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="h-5 w-5 text-accent-gold shrink-0" />
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white">{t("home.guarantees.title")}</h2>
            </div>
            <p className="text-sm text-white/80 max-w-2xl leading-relaxed">{t("home.guarantees.subtitle")}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {GUARANTEE_CARDS.map(({ icon: Icon, subKey, titleKey, descKey }) => (
              <div key={titleKey} className="rounded-md border border-white/15 bg-white/5 p-5 space-y-2.5 hover:bg-white/10 transition-colors shadow-none">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xs bg-white/10 text-accent-gold shadow-none">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-mono text-accent-gold uppercase tracking-wider font-semibold">
                    {t(subKey)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white">{t(titleKey)}</h3>
                <p className="text-xs text-white/80 leading-relaxed">{t(descKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================================
          BAND 7: Research & Methodology Drawer
          Rung 3 on Botanical Neutral Ladder: bg-canvas-tint, py-12, border-b border-hairline
          ========================================================================= */}
      <section aria-label={t("home.research.title")} className="w-full bg-canvas-tint py-12 border-b border-hairline">
        <div className="container max-w-[1140px] mx-auto px-6 sm:px-8">
          <AccordionRoot defaultValue={[]} multiple collapsible className="border border-hairline bg-canvas rounded-md shadow-none overflow-hidden divide-y divide-hairline">
            <AccordionItem value="methodology" className="border-none">
              <AccordionItemTrigger className="px-5 py-4 hover:bg-canvas-soft transition-colors">
                <div className="flex items-center gap-3.5 text-left">
                  <div className="p-2.5 rounded-xs bg-canvas-soft text-ink border border-hairline shrink-0 shadow-none">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-ink">{t("home.research.title")}</h3>
                    <p className="text-xs text-ink/70 mt-0.5">{t("home.research.badge")}</p>
                  </div>
                </div>
                <AccordionItemIndicator />
              </AccordionItemTrigger>

              <AccordionItemContent className="px-5 pb-6 pt-4 border-t border-hairline bg-canvas-soft">
                <p className="text-xs text-ink/75 mb-4 leading-relaxed">{t("home.research.subtitle")}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {RESEARCH_CARDS.map(({ titleKey, badge, valKey, descKey }) => (
                    <div key={titleKey} className="rounded-md border border-hairline bg-canvas p-4 space-y-1 shadow-none">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">{t(titleKey)}</span>
                        <Badge variant="outline" className="font-mono text-xs bg-canvas-soft border-hairline text-ink rounded-xs">
                          {badge}
                        </Badge>
                      </div>
                      <p className="text-xs font-mono font-bold text-ink">{t(valKey)}</p>
                      <p className="text-xs text-ink/75 leading-normal pt-1">{t(descKey)}</p>
                    </div>
                  ))}
                </div>
              </AccordionItemContent>
            </AccordionItem>
          </AccordionRoot>
        </div>
      </section>
    </div>
  );
}
