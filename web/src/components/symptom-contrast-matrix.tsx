"use client";

import React, { useMemo } from "react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { BOTANICAL_TAXONOMY, getScientificName, getVernacularTitle, Language } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  Table as TableIcon,
  Ruler,
  SunMedium,
  Target,
  CircleDot,
  Fingerprint,
  Info,
} from "lucide-react";

export type SymptomKey =
  | "spot_diameter"
  | "chlorotic_halo"
  | "concentric_rings"
  | "sporulation"
  | "leaf_texture";

export interface SymptomDefinition {
  key: SymptomKey;
  labelEn: string;
  labelFil: string;
  descEn: string;
  descFil: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SYMPTOM_DEFINITIONS: SymptomDefinition[] = [
  {
    key: "spot_diameter",
    labelEn: "Spot Diameter",
    labelFil: "Laki ng Batik (Spot Diameter)",
    descEn: "Lesion diameter and geometric boundary shape",
    descFil: "Laki ng sugat at hugis ng hangganan",
    icon: Ruler,
  },
  {
    key: "chlorotic_halo",
    labelEn: "Chlorotic Halo",
    labelFil: "Dilaw na Halo (Chlorotic Halo)",
    descEn: "Yellowish chlorotic boundary margin around necrotic center",
    descFil: "Naninilaw na gilid sa paligid ng patay na tissue",
    icon: SunMedium,
  },
  {
    key: "concentric_rings",
    labelEn: "Concentric Rings",
    labelFil: "Pabilog na Guhit (Concentric Rings)",
    descEn: "Target-board or 'bullseye' concentric rings within lesions",
    descFil: "Pabilog na anyong target o 'bullseye' sa loob ng sugat",
    icon: Target,
  },
  {
    key: "sporulation",
    labelEn: "Sporulation",
    labelFil: "Paglikha ng Spores / Amag (Sporulation)",
    descEn: "Visible fruiting bodies, fungal pycnidia, or bacterial ooze",
    descFil: "Nakikitang amag, fungal pycnidia, o katas ng bakterya",
    icon: CircleDot,
  },
  {
    key: "leaf_texture",
    labelEn: "Leaf Texture",
    labelFil: "Tekstura ng Dahon (Leaf Texture)",
    descEn: "Lamina surface texture (water-soaked, leathery, raised, or papery)",
    descFil: "Hitsura at pakiramdam ng dahon (basa, makunat, umbok, o parang papel)",
    icon: Fingerprint,
  },
];

export interface BotanicalSymptomValues {
  spot_diameter: string;
  chlorotic_halo: string;
  concentric_rings: string;
  sporulation: string;
  leaf_texture: string;
}

/**
 * Authoritative botanical physical symptom profiles for diagnostic candidates.
 * Differentiates lesion geometry, halos, rings, spores, and texture across foliar pathologies.
 */
export const BOTANICAL_SYMPTOM_CATALOG: Record<
  string,
  { en: BotanicalSymptomValues; fil: BotanicalSymptomValues }
> = {
  // Tomato Pathologies
  "Bacterial Spot": {
    en: {
      spot_diameter: "1–3 mm small angular lesions",
      chlorotic_halo: "Prominent yellowish halo margin",
      concentric_rings: "Absent (irregular/angular)",
      sporulation: "Water-soaked lesions on abaxial surface",
      leaf_texture: "Scab-like spots slightly raised, greasy",
    },
    fil: {
      spot_diameter: "1–3 mm maliliit na angular na patse",
      chlorotic_halo: "Matingkad na naninilaw na halo",
      concentric_rings: "Wala (di-regular at angular)",
      sporulation: "Basang patse sa ilalim ng dahon",
      leaf_texture: "Parang langib na bahagyang nakaumbok, mamantika",
    },
  },
  "Septoria Leaf Spot": {
    en: {
      spot_diameter: "2–5 mm circular lesions",
      chlorotic_halo: "Narrow or absent yellow halo",
      concentric_rings: "Concentric rings around grayish center",
      sporulation: "Dark speckling (pycnidia) in center",
      leaf_texture: "Dry, papery centers that may perforate",
    },
    fil: {
      spot_diameter: "2–5 mm pabilog na mga batik",
      chlorotic_halo: "Makitid o walang dilaw na halo",
      concentric_rings: "Pabilog na guhit sa paligid ng abong sentro",
      sporulation: "Maiitim na tuldok (pycnidia) sa gitna",
      leaf_texture: "Tuyo at parang papel na gitna na maaaring mabutas",
    },
  },
  "Early Blight": {
    en: {
      spot_diameter: "6–12 mm large expanding lesions",
      chlorotic_halo: "Broad chlorotic yellow advancing margin",
      concentric_rings: "Pronounced concentric 'bullseye' ridges",
      sporulation: "Velvety dark brown fungal conidia",
      leaf_texture: "Leathery, brittle necrotic tissue",
    },
    fil: {
      spot_diameter: "6–12 mm malalaking lumalawak na patse",
      chlorotic_halo: "Malapad na naninilaw na gilid",
      concentric_rings: "Malinaw na pabilog na 'bullseye' ridges",
      sporulation: "Makinis na maitim na kayumangging spores",
      leaf_texture: "Makunat at malutong na patay na balat ng dahon",
    },
  },
  "Late Blight": {
    en: {
      spot_diameter: "Large irregular lesions (>15 mm)",
      chlorotic_halo: "Pale chlorotic halo advancing border",
      concentric_rings: "Absent",
      sporulation: "White cottony downy mildew underneath in humidity",
      leaf_texture: "Water-soaked, rapidly blighted and greasy",
    },
    fil: {
      spot_diameter: "Malalaking di-regular na patse (>15 mm)",
      chlorotic_halo: "Maputlang naninilaw na gilid",
      concentric_rings: "Wala",
      sporulation: "Puting parang bulak na amag sa ilalim kapag mahalumigmig",
      leaf_texture: "Basang-basa, mabilis matuyot at mamantika",
    },
  },
  "Leaf Mold": {
    en: {
      spot_diameter: "Indefinite pale yellow chlorotic patches",
      chlorotic_halo: "Diffuse chlorotic margin without sharp edge",
      concentric_rings: "Absent",
      sporulation: "Olive-green to velvety brown mold on leaf underside",
      leaf_texture: "Soft, curled, withering foliage",
    },
    fil: {
      spot_diameter: "Malalabong manilaw-nilaw na patse sa ibabaw",
      chlorotic_halo: "Kumakalat na walang tiyak na hangganan",
      concentric_rings: "Wala",
      sporulation: "Olive-berde hanggang kayumangging amag sa ilalim",
      leaf_texture: "Malambot, nakatiklop, at nalalantang dahon",
    },
  },
  "Target Spot": {
    en: {
      spot_diameter: "4–10 mm pinpoint to zonate spots",
      chlorotic_halo: "Faint chlorotic yellow border",
      concentric_rings: "Fine concentric laminations",
      sporulation: "Dark grayish spore layer in humid canopy",
      leaf_texture: "Dry, brittle necrotic lesion centers",
    },
    fil: {
      spot_diameter: "4–10 mm tuldok hanggang lumalaking batik",
      chlorotic_halo: "Malamlam na dilaw na halo",
      concentric_rings: "Pinong pabilog na guhit sa sentro",
      sporulation: "Abo-abong patong ng spores sa mahalumigmig na sanga",
      leaf_texture: "Tuyo at malutong na sentro ng batik",
    },
  },
  "Mosaic Virus": {
    en: {
      spot_diameter: "Mottled mosaic patches without necrosis",
      chlorotic_halo: "Alternating light and dark green areas",
      concentric_rings: "Absent",
      sporulation: "Absent (systemic viral infection)",
      leaf_texture: "Blistered, puckered, shoestring distortion",
    },
    fil: {
      spot_diameter: "Tagpi-tagping kulay na walang patay na tissue",
      chlorotic_halo: "Nagsasalit-salit na maputla at madilim na berde",
      concentric_rings: "Wala",
      sporulation: "Wala (impeksyong dulot ng virus)",
      leaf_texture: "Pintig-pintig, kulubot, at makitid na parang sintas",
    },
  },
  "Yellow Leaf Curl Virus": {
    en: {
      spot_diameter: "No discrete spots (systemic chlorosis)",
      chlorotic_halo: "Interveinal yellowing with green veins",
      concentric_rings: "Absent",
      sporulation: "Absent (viral pathogen transmitted by whiteflies)",
      leaf_texture: "Cupped upwards, thickened, brittle, stunted",
    },
    fil: {
      spot_diameter: "Walang batik (paninilaw sa buong dahon)",
      chlorotic_halo: "Paninilaw sa pagitan ng mga ugat ng dahon",
      concentric_rings: "Wala",
      sporulation: "Wala (virus na dala ng puting langaw)",
      leaf_texture: "Nakatupi paitaas, makapal, malutong, at bansot",
    },
  },
  "Spider Mites": {
    en: {
      spot_diameter: "Fine stippled yellow flecks (<0.5 mm)",
      chlorotic_halo: "Absent (dense speckling coalesces)",
      concentric_rings: "Absent",
      sporulation: "Fine silken webbing on abaxial surface",
      leaf_texture: "Bronzed, dry, dusty, sand-dusted appearance",
    },
    fil: {
      spot_diameter: "Pinong dilaw na tuldok-tuldok (<0.5 mm)",
      chlorotic_halo: "Wala (nagsasama-samang tuldok)",
      concentric_rings: "Wala",
      sporulation: "Pinong bahay-gagamba sa ilalim ng dahon",
      leaf_texture: "Mala-tanso, tuyo, maalikabok ang hitsura",
    },
  },

  // Eggplant Pathologies
  "Phytophthora Blight": {
    en: {
      spot_diameter: "Irregular expanding patches (>10 mm)",
      chlorotic_halo: "Diffuse chlorotic advancing edge",
      concentric_rings: "Absent",
      sporulation: "White fungal-like downy growth in humid air",
      leaf_texture: "Water-soaked, rapidly blighted and collapsed",
    },
    fil: {
      spot_diameter: "Di-regular na lumalaking patse (>10 mm)",
      chlorotic_halo: "Kumakalat na naninilaw na gilid",
      concentric_rings: "Wala",
      sporulation: "Puting pinong amag sa mahalumigmig na hangin",
      leaf_texture: "Basang-basa at mabilis na nalulusaw",
    },
  },
  "Cercospora Leaf Spot": {
    en: {
      spot_diameter: "3–8 mm circular to oval spots",
      chlorotic_halo: "Light yellowish halo",
      concentric_rings: "Zonate concentric rings with tan center",
      sporulation: "Dark grayish tufts of conidia in lesion center",
      leaf_texture: "Papery, center may drop out (shot-hole effect)",
    },
    fil: {
      spot_diameter: "3–8 mm pabilog o biluhabang batik",
      chlorotic_halo: "Maliwanag na dilaw na halo",
      concentric_rings: "Pabilog na guhit na may kayumangging gitna",
      sporulation: "Madilim na abong tuldok ng conidiophores",
      leaf_texture: "Parang papel; nabubutas ang gitna (shot-hole)",
    },
  },
  "Leaf Wilt": {
    en: {
      spot_diameter: "Systemic wilting without discrete leaf spots",
      chlorotic_halo: "Foliage turns dull green to yellow",
      concentric_rings: "Absent",
      sporulation: "Bacterial stream from cut vascular bundle",
      leaf_texture: "Flaccid, drooping, green-wilted leaves",
    },
    fil: {
      spot_diameter: "Pagkalanta ng buong halaman nang walang batik",
      chlorotic_halo: "Pamumutla hanggang paninilaw ng dahon",
      concentric_rings: "Wala",
      sporulation: "Tuloy-tuloy na katas ng bakterya mula sa tangkay",
      leaf_texture: "Lanta at laylay kahit berde pa",
    },
  },
  "Powdery Mildew": {
    en: {
      spot_diameter: "Superficial white powdery patches (variable)",
      chlorotic_halo: "Yellowish chlorotic blotches on upper leaf surface",
      concentric_rings: "Absent",
      sporulation: "Abundant white talcum-like conidiophores",
      leaf_texture: "Dusty, curled, senescing foliage",
    },
    fil: {
      spot_diameter: "Puting parang pulbos na patse (iba-ibang laki)",
      chlorotic_halo: "Naninilaw na patse sa ibabaw ng dahon",
      concentric_rings: "Wala",
      sporulation: "Masaganang puting pulbos na conidia",
      leaf_texture: "Maalikabok, nakabaluktot, at natutuyong dahon",
    },
  },
  "Aphids": {
    en: {
      spot_diameter: "No primary lesions (piercing-sucking punctures)",
      chlorotic_halo: "Mottled yellowing and premature leaf drop",
      concentric_rings: "Absent",
      sporulation: "Sticky honeydew with black sooty mold fungus",
      leaf_texture: "Distorted, crinkled, downward curled leaves",
    },
    fil: {
      spot_diameter: "Walang sugat (tusok-tusok ng kuto)",
      chlorotic_halo: "Paninilaw at maagang pagkalagas ng dahon",
      concentric_rings: "Wala",
      sporulation: "Malagkit na dumi na may maitim na amag (sooty mold)",
      leaf_texture: "Kulubot, baluktot, at nakatiklop pababa ang dahon",
    },
  },
  "Flea Beetles": {
    en: {
      spot_diameter: "1–2 mm round 'shot-holes' chewed through lamina",
      chlorotic_halo: "Thin necrotic brown edge, no halo",
      concentric_rings: "Absent",
      sporulation: "Absent (insect mechanical chewing)",
      leaf_texture: "Perforated sieve-like lamina",
    },
    fil: {
      spot_diameter: "1–2 mm pabilog na butas (shot-holes) sa dahon",
      chlorotic_halo: "Manipis na kayumangging gilid, walang halo",
      concentric_rings: "Wala",
      sporulation: "Wala (ngatngat ng kulisap)",
      leaf_texture: "Mala-salaang butas-butas na dahon",
    },
  },
  "Tobacco Mosaic Virus": {
    en: {
      spot_diameter: "Diffuse chlorotic mottle without necrosis",
      chlorotic_halo: "Contrasting dark and light green patterns",
      concentric_rings: "Absent",
      sporulation: "Absent (viral pathogen)",
      leaf_texture: "Rugose, leathery, raised blisters",
    },
    fil: {
      spot_diameter: "Malamlam na paninilaw na walang patay na tissue",
      chlorotic_halo: "Nagsasalit-salit na madilim at maputlang berde",
      concentric_rings: "Wala",
      sporulation: "Wala (impeksyong dulot ng virus)",
      leaf_texture: "Mabukol, makunat, at may umbok na paltos",
    },
  },
  "Fresh Eggplant Leaf": {
    en: {
      spot_diameter: "None (asymptomatic healthy specimen)",
      chlorotic_halo: "Absent",
      concentric_rings: "Absent",
      sporulation: "Absent",
      leaf_texture: "Turgid, velvety pubescence, vibrant green",
    },
    fil: {
      spot_diameter: "Wala (malusog at walang sakit)",
      chlorotic_halo: "Wala",
      concentric_rings: "Wala",
      sporulation: "Wala",
      leaf_texture: "Sariwa, mabalahibo, at malusog na berde",
    },
  },

  // Okra Pathologies
  "Alternaria Leaf Spot": {
    en: {
      spot_diameter: "3–8 mm concentric circular spots",
      chlorotic_halo: "Distinct chlorotic halo border",
      concentric_rings: "Concentric target rings evident",
      sporulation: "Brownish-black spore dust in center",
      leaf_texture: "Crinkled, dry necrotic center",
    },
    fil: {
      spot_diameter: "3–8 mm pabilog na batik",
      chlorotic_halo: "Matingkad na dilaw na halo sa gilid",
      concentric_rings: "Kitang-kita ang pabilog na 'target' rings",
      sporulation: "Kulay-tsokolateng maitim na alikabok ng spores",
      leaf_texture: "Kulubot at tuyong patay na tissue sa gitna",
    },
  },
  "Downy Mildew": {
    en: {
      spot_diameter: "Angular chlorotic lesions bounded by veins",
      chlorotic_halo: "Sharp vein-delimited angular boundaries",
      concentric_rings: "Absent",
      sporulation: "Purplish-gray downy mildew on abaxial surface",
      leaf_texture: "Soft upper surface, fuzzy underside",
    },
    fil: {
      spot_diameter: "Angular na naninilaw na batik na nahaharang ng ugat",
      chlorotic_halo: "Matalas na gilid na sumusunod sa ugat ng dahon",
      concentric_rings: "Wala",
      sporulation: "Lila-abong pinong amag sa ilalim ng dahon",
      leaf_texture: "Malambot sa ibabaw, mabalahibo sa ilalim",
    },
  },
  "Phyllosticta Leaf Spot": {
    en: {
      spot_diameter: "2–6 mm circular to irregular spots",
      chlorotic_halo: "Narrow chlorotic halo",
      concentric_rings: "Indistinct concentric zones",
      sporulation: "Tiny black dot pycnidia in lesion center",
      leaf_texture: "Brittle, centers may crack and drop out",
    },
    fil: {
      spot_diameter: "2–6 mm pabilog hanggang di-regular na batik",
      chlorotic_halo: "Makitid na dilaw na halo",
      concentric_rings: "Malamlam na pabilog na guhit",
      sporulation: "Maliliit na itim na tuldok (pycnidia) sa gitna",
      leaf_texture: "Malutong, maaaring mabiyak at mabutas",
    },
  },
  "Leaf Curly Virus": {
    en: {
      spot_diameter: "No discrete spots (severe vein clearing)",
      chlorotic_halo: "Vein enations and yellow-green mottling",
      concentric_rings: "Absent",
      sporulation: "Absent (begomovirus infection)",
      leaf_texture: "Severely crinkled, upward-cupped, dwarfed",
    },
    fil: {
      spot_diameter: "Walang batik (paninilaw ng mga ugat)",
      chlorotic_halo: "Paninilaw sa ugat at kulay-berdeng mantsa",
      concentric_rings: "Wala",
      sporulation: "Wala (virus na dala ng insekto)",
      leaf_texture: "Lubhang kulubot, nakabaluktot paitaas, at bansot",
    },
  },
  "Healthy": {
    en: {
      spot_diameter: "None (asymptomatic healthy lamina)",
      chlorotic_halo: "Absent",
      concentric_rings: "Absent",
      sporulation: "Absent",
      leaf_texture: "Smooth, turgid, vibrant photosynthetic tissue",
    },
    fil: {
      spot_diameter: "Wala (malusog na dahon)",
      chlorotic_halo: "Wala",
      concentric_rings: "Wala",
      sporulation: "Wala",
      leaf_texture: "Makinis, buo, at sariwang berdeng dahon",
    },
  },
};

/**
 * Resolves localized botanical symptoms for any condition name.
 */
export function getBotanicalSymptoms(
  condition: string,
  lang: Language = "en",
  customSymptoms?: Partial<BotanicalSymptomValues>
): BotanicalSymptomValues {
  // If custom overrides are provided, use them
  const fallback = BOTANICAL_SYMPTOM_CATALOG[condition] ||
    BOTANICAL_SYMPTOM_CATALOG["Bacterial Spot"];

  const base = fallback[lang] || fallback.en;

  if (!customSymptoms) return base;

  return {
    spot_diameter: customSymptoms.spot_diameter || base.spot_diameter,
    chlorotic_halo: customSymptoms.chlorotic_halo || base.chlorotic_halo,
    concentric_rings: customSymptoms.concentric_rings || base.concentric_rings,
    sporulation: customSymptoms.sporulation || base.sporulation,
    leaf_texture: customSymptoms.leaf_texture || base.leaf_texture,
  };
}

export interface CandidateForMatrix {
  condition: string;
  crop?: string;
  confidence?: number;
  scientific_name?: string;
  vernacular_name?: string;
  symptoms?: Partial<BotanicalSymptomValues>;
}

export interface SymptomContrastMatrixProps {
  candidates?: CandidateForMatrix[];
  primaryCondition?: string;
  className?: string;
  crop?: string;
  symptomProfile?: Record<string, string>;
  advisorySource?: string;
}

/**
 * Botanical Physical Symptom Profile (ADR-0024)
 * 
 * Structured single-diagnosis physical symptom card detailing five morphological markers
 * (Spot Diameter, Chlorotic Halo, Concentric Rings, Sporulation, Leaf Texture) specific
 * to the primary confirmed condition. High-contrast, sunlight-legible layout.
 */
export function SymptomContrastMatrix({
  candidates,
  primaryCondition,
  className,
  crop,
  symptomProfile,
  advisorySource,
}: SymptomContrastMatrixProps) {
  const { t, language } = useLanguage();

  const soleCandidate = useMemo(() => {
    if (candidates && candidates.length > 0) {
      return candidates[0];
    }
    return {
      condition: primaryCondition || "Healthy",
      confidence: 1.0,
      crop: crop,
    };
  }, [candidates, primaryCondition, crop]);

  const activeCondition = soleCandidate.condition;
  const symptoms = useMemo(() => {
    if (symptomProfile && Object.keys(symptomProfile).length > 0) {
      return getBotanicalSymptoms(
        activeCondition,
        language,
        symptomProfile as Partial<BotanicalSymptomValues>
      );
    }
    return getBotanicalSymptoms(activeCondition, language, soleCandidate.symptoms);
  }, [activeCondition, language, symptomProfile, soleCandidate.symptoms]);

  const binomial = useMemo(() => {
    return (
      soleCandidate.scientific_name ||
      getScientificName(activeCondition) ||
      BOTANICAL_TAXONOMY[activeCondition]?.scientificName ||
      activeCondition
    );
  }, [soleCandidate, activeCondition]);

  const vernacular = useMemo(() => {
    return (
      soleCandidate.vernacular_name ||
      getVernacularTitle(activeCondition, language) ||
      activeCondition
    );
  }, [soleCandidate, activeCondition, language]);

  return (
    <div
      data-testid="symptom-contrast-matrix"
      className={cn(
        "rounded-md border border-hairline bg-canvas p-4 sm:p-5 shadow-none space-y-3.5",
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <h4 className="text-xs sm:text-sm font-extrabold text-ink flex items-center gap-2 uppercase tracking-wider">
            <TableIcon className="h-4 w-4 text-brand-mark" />
            <span>
              {language === "fil"
                ? "Pisikal na Sintomas ng Sakit"
                : t("matrix.title", "Botanical Physical Symptom Profile")}
            </span>
          </h4>
          <p className="text-xs text-ink/75 font-medium mt-0.5">
            {t(
              "matrix.subtitle",
              "Authoritative physical morphological markers and diagnostic field characteristics for confirmed pathology."
            )}
          </p>
        </div>

        <Badge variant="success" className="text-[10px] uppercase font-bold tracking-wider self-start sm:self-auto shadow-none">
          {activeCondition}
        </Badge>
      </div>

      {/* Accessible Responsive Physical Symptom Profile Table */}
      <div className="overflow-x-auto rounded-xs border border-hairline shadow-none">
        <table
          role="table"
          aria-label={
            language === "fil"
              ? "Pisikal na Sintomas ng Sakit"
              : "Botanical Physical Symptom Profile"
          }
          className="w-full text-left text-xs border-collapse"
        >
          <thead>
            <tr className="bg-canvas-soft border-b border-hairline">
              {/* Feature Header */}
              <th
                scope="col"
                className="p-3.5 sm:p-4 font-extrabold text-ink w-[38%] min-w-[160px] border-r border-hairline"
              >
                <span className="uppercase text-[11px] tracking-wider text-ink/80 block font-bold">
                  {t("matrix.feature", "Physical Symptom")}
                </span>
              </th>

              {/* Sole Confirmed Diagnosis Column */}
              <th
                scope="col"
                className="p-3.5 sm:p-4 font-semibold align-top bg-canvas-warm/40 border-b border-hairline text-ink"
              >
                <div className="flex items-center gap-2 mb-1">
                  <Badge
                    variant="success"
                    className="text-[9px] font-black uppercase px-2 py-0.5 tracking-wide shadow-none"
                  >
                    {t("telemetry.primaryCandidate", "Confirmed Diagnosis")}
                  </Badge>
                  {soleCandidate.confidence !== undefined && (
                    <span className="text-xs font-mono font-extrabold text-ink tabular-nums">
                      {Math.round(soleCandidate.confidence * 100)}%
                    </span>
                  )}
                </div>

                <p className="font-extrabold text-xs sm:text-sm text-ink line-clamp-1">
                  {activeCondition}
                </p>
                <p className="font-serif italic text-[11px] text-ink/80 truncate">
                  {binomial}
                </p>
                {vernacular && (
                  <p className="text-[11px] text-link font-semibold truncate mt-0.5">
                    {vernacular}
                  </p>
                )}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-hairline">
            {SYMPTOM_DEFINITIONS.map((def) => {
              const Icon = def.icon;
              const featureLabel = language === "fil" ? def.labelFil : def.labelEn;
              const featureDesc = language === "fil" ? def.descFil : def.descEn;
              const value = symptoms[def.key];

              return (
                <tr
                  key={def.key}
                  className="hover:bg-canvas-soft/70 transition-colors"
                >
                  {/* Feature Label Cell */}
                  <th
                    scope="row"
                    className="p-3.5 sm:p-4 font-medium text-ink bg-canvas-soft/50 border-r border-hairline align-top"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs bg-canvas-warm text-ink border border-hairline mt-0.5">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="font-extrabold text-xs sm:text-sm text-ink block tracking-tight">
                          {featureLabel}
                        </span>
                        <span className="text-[11px] text-ink/75 font-medium leading-snug block mt-0.5">
                          {featureDesc}
                        </span>
                      </div>
                    </div>
                  </th>

                  {/* Sole Diagnosis Morphological Trait */}
                  <td className="p-3.5 sm:p-4 align-top leading-relaxed bg-canvas-warm/20 font-semibold text-ink">
                    <span className="text-xs sm:text-sm font-semibold text-ink block leading-relaxed">
                      {value}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const BotanicalSymptomProfile = SymptomContrastMatrix;

export default SymptomContrastMatrix;
