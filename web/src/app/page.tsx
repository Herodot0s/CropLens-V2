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
  WifiOff,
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
  { icon: WifiOff, subKey: "home.telemetry.controlsTitle", titleKey: "home.guarantees.offlineTitle", descKey: "home.guarantees.offlineDesc" },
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
      {/* Band 1: Hero & Field Diagnostic Intake */}
      <HeroIntakeConsole />

      {/* =========================================================================
          BAND 2: Diagnostic Pipeline Ribbon (01-02-03)
          Rung 1 on Botanical Neutral Ladder: bg-canvas, py-12, border-b border-hairline
          ========================================================================= */}
      <section aria-label="Diagnostic Pipeline" className="w-full bg-canvas py-12 border-b border-hairline">
        <div className="container max-w-5xl mx-auto px-4">
          <div className="rounded-md border border-hairline bg-canvas-soft shadow-none overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-divider">
            {WORKFLOW_STEPS.map(({ step, icon: Icon, titleKey, descKey }) => (
              <div key={step} className="p-6 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl font-mono font-bold text-ink/80">{step}</span>
                  <div className="p-2.5 rounded-xs bg-canvas text-ink border border-hairline shadow-none">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h2 className="text-base font-bold text-ink mb-2">
                  {t(titleKey).replace(/^\d+\.\s*/, "")}
                </h2>
                <p className="text-xs sm:text-sm text-ink/75 leading-relaxed">{t(descKey)}</p>
              </div>
            ))}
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
        <div className="container max-w-5xl mx-auto px-4">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="h-5 w-5 text-accent-gold shrink-0" />
              <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white">{t("home.guarantees.title")}</h2>
            </div>
            <p className="text-sm text-white/80 max-w-2xl leading-relaxed">{t("home.guarantees.subtitle")}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
        <div className="container max-w-5xl mx-auto px-4">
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
