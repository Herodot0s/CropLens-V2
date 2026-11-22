import type {
  SpecimenAdvisoryPayload,
  StandardAdvisoryPayload,
} from "./advisory";
import { enrichStandardAdvisory } from "./advisory-server";


export interface RemediationTier {
  cultural: string;
  organic: string;
  chemical: string;
}

export interface DiagnosticCandidate {
  crop: string;
  condition: string;
  vernacular_name: string;
  scientific_name?: string;
  confidence: number;
  remediation: RemediationTier;
}

export interface ArcMarginDeltaTheta {
  radians: number;
  degrees: number;
  tier: "High Separation" | "Moderate Separation" | "Borderline Separation";
  tier_tagalog: string;
  threshold_label: string;
}

export interface BotanicalSymptoms {
  spot_diameter: string;
  chlorotic_halo: string;
  concentric_rings: string;
  sporulation: string;
  leaf_texture: string;
  [key: string]: string;
}

export interface FieldDemoSample {
  id: string;
  title: string;
  title_fil: string;
  crop: "Tomato" | "Eggplant" | "Okra";
  crop_fil: string;
  condition: string;
  scientific_name: string;
  vernacular_name: string;
  confidence: number;
  is_ood: boolean;
  image_url: string;
  description_en: string;
  description_fil: string;
  delta_theta: ArcMarginDeltaTheta;
  top_diagnoses: DiagnosticCandidate[];
  remediation: RemediationTier;
  diagnostic_rationale: string;
  diagnostic_rationale_fil?: string;
  verifier_used: boolean;
  verification_status: string;
  symptoms: BotanicalSymptoms;
  saliency_matrix?: number[][];
  advisory_source?: "specimen" | "standard";
  specimen_advisory?: SpecimenAdvisoryPayload;
  standard_advisory?: StandardAdvisoryPayload;
}

/**
 * Synthesizes an authentic 16x16 or 32x32 foliar attention grid with lesion hotspots
 * for DINOv3 ViT-B spatial activation visualization.
 * 
 * Generates Gaussian hotspot distributions representing necrotic lesion cores (>0.6),
 * surrounding chlorotic halos (0.3 - 0.6), and baseline healthy tissue (<0.3).
 */
export function generateFoliarSaliencyGrid(
  condition?: string,
  gridSize: number = 32
): number[][] {
  const size = Math.max(16, Math.min(64, gridSize));
  const cond = (condition || "").toLowerCase();

  interface Hotspot {
    cx: number;
    cy: number;
    sigma: number;
    peak: number;
  }

  let hotspots: Hotspot[] = [];

  if (cond.includes("bacterial spot")) {
    // Tomato bacterial spot: small scattered angular lesions with chlorotic halos
    hotspots = [
      { cx: 0.38, cy: 0.35, sigma: 0.08, peak: 0.94 },
      { cx: 0.62, cy: 0.28, sigma: 0.07, peak: 0.91 },
      { cx: 0.48, cy: 0.58, sigma: 0.09, peak: 0.96 },
      { cx: 0.70, cy: 0.55, sigma: 0.08, peak: 0.88 },
      { cx: 0.28, cy: 0.66, sigma: 0.07, peak: 0.85 },
      { cx: 0.55, cy: 0.78, sigma: 0.06, peak: 0.82 },
    ];
  } else if (cond.includes("septoria")) {
    // Septoria leaf spot: circular concentric lesions with dark pycnidia centers
    hotspots = [
      { cx: 0.34, cy: 0.42, sigma: 0.09, peak: 0.95 },
      { cx: 0.58, cy: 0.36, sigma: 0.10, peak: 0.93 },
      { cx: 0.45, cy: 0.68, sigma: 0.11, peak: 0.97 },
      { cx: 0.68, cy: 0.62, sigma: 0.09, peak: 0.89 },
    ];
  } else if (cond.includes("phytophthora") || cond.includes("blight") || cond.includes("wilt")) {
    // Phytophthora blight: large expanding water-soaked necrotic patches
    hotspots = [
      { cx: 0.52, cy: 0.46, sigma: 0.18, peak: 0.98 },
      { cx: 0.38, cy: 0.58, sigma: 0.14, peak: 0.92 },
      { cx: 0.64, cy: 0.36, sigma: 0.12, peak: 0.87 },
    ];
  } else if (cond.includes("healthy") || cond.includes("fresh")) {
    // Healthy foliage: minimal baseline attention, no necrotic hotspots
    hotspots = [];
  } else {
    // Generic foliar pathology: 3 characteristic focal points
    hotspots = [
      { cx: 0.42, cy: 0.40, sigma: 0.10, peak: 0.92 },
      { cx: 0.60, cy: 0.52, sigma: 0.11, peak: 0.90 },
      { cx: 0.35, cy: 0.65, sigma: 0.09, peak: 0.86 },
    ];
  }

  const grid: number[][] = [];
  for (let r = 0; r < size; r++) {
    const row: number[] = [];
    const y = r / (size - 1);
    for (let c = 0; c < size; c++) {
      const x = c / (size - 1);

      // Subtle biological baseline variation (< 0.2)
      const distFromCenter = Math.sqrt((x - 0.5) ** 2 + (y - 0.5) ** 2);
      const leafMask = Math.max(0, 1 - distFromCenter * 1.5);
      let value = 0.08 + 0.07 * leafMask;

      // Add Gaussian contributions from each lesion hotspot
      for (const spot of hotspots) {
        const dx = x - spot.cx;
        const dy = y - spot.cy;
        const distSq = dx * dx + dy * dy;
        const contribution = spot.peak * Math.exp(-distSq / (2 * spot.sigma * spot.sigma));
        value += contribution;
      }

      // Clamp between 0 and 1, rounded to 3 decimals
      row.push(Math.round(Math.min(1.0, Math.max(0.0, value)) * 1000) / 1000);
    }
    grid.push(row);
  }

  return grid;
}

export const TOMATO_BACTERIAL_SAMPLE: FieldDemoSample = {
    id: "tomato-bacterial-spot",
    title: "Tomato Bacterial Spot",
    title_fil: "Bacterial Spot sa Kamatis",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Bacterial Spot",
    scientific_name: "Solanum lycopersicum (Xanthomonas perforans)",
    vernacular_name: "Bacterial Spot sa Kamatis",
    confidence: 0.942,
    is_ood: false,
    image_url: "/samples/tomato-bacterial-spot.jpg",
    description_en: "Angular lesions with yellow chlorotic halos",
    description_fil: "Maliliit na kanto-kantong spots na may dilaw na gilid sa dahon",
    delta_theta: {
      radians: 0.328,
      degrees: 18.79,
      tier: "High Separation",
      tier_tagalog: "Malinaw ang Agwat",
      threshold_label: ">0.25 rad",
    },
    top_diagnoses: [
      {
        crop: "Tomato",
        condition: "Bacterial Spot",
        vernacular_name: "Bacterial Spot sa Kamatis",
        scientific_name: "Xanthomonas perforans",
        confidence: 0.942,
        remediation: {
          cultural: "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
          organic: "Apply copper hydroxide / copper sulfate sprays early in the morning.",
          chemical: "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold.",
        },
      },
      {
        crop: "Tomato",
        condition: "Septoria Leaf Spot",
        vernacular_name: "Septoria Leaf Spot sa Kamatis",
        scientific_name: "Septoria lycopersici",
        confidence: 0.041,
        remediation: {
          cultural: "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
          organic: "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
          chemical: "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers.",
        },
      },
      {
        crop: "Tomato",
        condition: "Early Blight",
        vernacular_name: "Early Blight sa Kamatis",
        scientific_name: "Alternaria solani",
        confidence: 0.012,
        remediation: {
          cultural: "Stake tomato vines off the ground; mulch bed surface with rice straw; strip lower 30cm of foliage.",
          organic: "Apply preventive Bacillus subtilis or copper soap sprays.",
          chemical: "Rotate azoxystrobin, difenoconazole, and mancozeb to prevent fungal resistance.",
        },
      },
    ],
    remediation: {
      cultural: "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
      organic: "Apply copper hydroxide / copper sulfate sprays early in the morning.",
      chemical: "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold.",
    },
    diagnostic_rationale: "DINOv3 foliar feature vectors reveal distinct dark angular lesions with yellow chlorotic halos typical of Xanthomonas perforans on Solanum lycopersicum.",
    diagnostic_rationale_fil: "Nakita sa dahon ang maliliit at maitim na kanto-kantong spots na may dilaw na gilid, na karaniwang sintomas ng Xanthomonas perforans sa kamatis.",
    verifier_used: true,
    verification_status: "local_resolved",
    symptoms: {
      spot_diameter: "1-3mm angular lesions",
      chlorotic_halo: "Prominent yellow halo",
      concentric_rings: "Absent",
      sporulation: "Water-soaked lesions on underside",
      leaf_texture: "Scab-like spots slightly raised",
    },
    saliency_matrix: generateFoliarSaliencyGrid("Bacterial Spot", 32),
    advisory_source: "specimen",
    specimen_advisory: {
      foliar_severity_pct: 22.0,
      disease_stage: "early",
      prioritised_tier: "cultural",
      en: {
        clinical_description: "Early localized bacterial speckling and water-soaked lesions across the leaf margins.",
        symptom_profile: {
          spot_diameter: "1–3 mm small angular lesions",
          chlorotic_halo: "Prominent yellowish halo margin",
          concentric_rings: "Absent (irregular/angular)",
          sporulation: "Water-soaked lesions on abaxial surface",
          leaf_texture: "Scab-like spots slightly raised, greasy",
        },
        lesion_distribution: "Localized along leaf margins and lower lamina",
        remediation: {
          cultural: [
            "Prune and bury severely infected lower leaves",
            "Avoid overhead sprinkler irrigation",
            "Sanitize trellises and shears with 10% bleach solution",
          ],
          organic: [
            "Apply copper hydroxide or copper sulfate sprays early in the morning",
          ],
          chemical: [
            "Use DA-registered copper + mancozeb combination sprays strictly per product label. Consult municipal agriculturist for dosage.",
          ],
        },
      },
      fil: {
        clinical_description: "Maagang bacterial spots at parang basang patches malapit sa gilid ng dahon.",
        symptom_profile: {
          spot_diameter: "1–3 mm maliliit at kanto-kantong spots",
          chlorotic_halo: "Matingkad na dilaw na gilid sa paligid ng spots",
          concentric_rings: "Wala (irregular at kanto-kanto)",
          sporulation: "Parang basang spot sa ilalim ng dahon",
          leaf_texture: "Parang langib na medyo nakaumbok at mamantika",
        },
        lesion_distribution: "Nasa gilid at dulo ng mga ibabang dahon",
        remediation: {
          cultural: [
            "Putulin at ibaon ang mga malalang infected na dahon sa ibaba",
            "Iwasan ang overhead sprinkler kapag nagdidilig",
            "I-sanitize ang mga tools at trellis gamit ang 10% bleach",
          ],
          organic: [
            "Mag-spray ng copper hydroxide o copper sulfate sa umagang-umaga",
          ],
          chemical: [
            "Gumamit ng DA-registered copper + mancozeb spray kung kumakalat na; sundin ang label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat.",
          ],
        },
      },
    },
    standard_advisory:
      enrichStandardAdvisory(
        {
          crop: "Tomato",
          crop_fil: "Kamatis",
          condition: "Bacterial Spot",
          condition_en: "Bacterial Leaf Spot",
          condition_fil: "Bacterial Spot sa Kamatis",
          vernacular_name: "Bacterial Spot sa Kamatis",
          scientific_name: "Xanthomonas perforans Jones et al.",
          en: {
            title: "Bacterial Leaf Spot",
            scientific_name: "Xanthomonas perforans Jones et al.",
            clinical_description: "Small (1-3mm), dark brown, water-soaked angular lesions with prominent bright yellow halos; lesions turn black, scab-like, greasy, and tear easily under heavy rain-splashing.",
            symptom_profile: {
              spot_diameter: "1-3mm angular water-soaked lesions",
              chlorotic_halo: "Prominent bright yellow chlorotic halo",
              concentric_rings: "Absent",
              sporulation: "Water-soaked greasy bacterial exudate under damp conditions",
              leaf_texture: "Scab-like, raised, rough, greasy, and ragged",
            },
            remediation: {
              cultural: [
                "Prune and bury severely infected lower leaves",
                "avoid overhead sprinkler irrigation",
                "sanitize trellises.",
              ],
              organic: [
                "Apply copper hydroxide / copper sulfate sprays early in the morning",
                "spray Bacillus subtilis inoculants.",
              ],
              chemical: [
                "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold. Follow the product label or consult your municipal agriculturist for dosage.",
              ],
            },
          },
          fil: {
            title: "Bacterial Spot sa Kamatis",
            scientific_name: "Xanthomonas perforans Jones et al.",
            clinical_description: "Maliliit (1-3mm) na dark brown at parang basang kanto-kantong spots na may matingkad na dilaw na gilid; nagiging itim, parang langib, mamantika, at madaling mapunit kapag malakas ang ulan.",
            symptom_profile: {
              spot_diameter: "1-3mm na kanto-kantong parang basang spots",
              chlorotic_halo: "Kitang-kitang matingkad na dilaw na gilid sa paligid ng spots",
              concentric_rings: "Wala",
              sporulation: "Parang basa at mamantikang katas ng bacteria kapag maulan",
              leaf_texture: "Parang langib, medyo nakaumbok, mamantika, at magaspang",
            },
            remediation: {
              cultural: [
                "I-prune at ibaon ang mga malalang dahon sa ibaba",
                "Iwasan ang overhead sprinkler kapag nagdidilig",
                "Linisin at i-sanitize ang mga balag at tulos.",
              ],
              organic: [
                "Mag-spray ng copper hydroxide o copper sulfate sa umaga",
                "Pwede ring mag-spray ng Bacillus subtilis.",
              ],
              chemical: [
                "Gumamit ng DA-registered copper hydroxide, copper sulfate, o mancozeb spray at sundin ang tamang sukat sa label ng produkto o magtanong sa municipal agriculturist kung mabilis nang kumakalat sa mga dahon.",
              ],
            },
          },
        },
        "Tomato",
        "Bacterial Spot"
      ) ?? undefined,
};

export const TOMATO_SEPTORIA_SAMPLE: FieldDemoSample = {
  id: "tomato-septoria-leaf-spot",
    title: "Tomato Septoria Leaf Spot",
    title_fil: "Septoria Leaf Spot sa Kamatis",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Septoria Leaf Spot",
    scientific_name: "Solanum lycopersicum (Septoria lycopersici)",
    vernacular_name: "Septoria Leaf Spot sa Kamatis",
    confidence: 0.918,
    is_ood: false,
    image_url: "/samples/tomato-septoria-leaf-spot.jpg",
    description_en: "Circular spots with dark borders and sunken centers",
    description_fil: "Bilog na gray spots na may dark brown na gilid at maliliit na itim na tuldok sa gitna",
    delta_theta: {
      radians: 0.285,
      degrees: 16.33,
      tier: "High Separation",
      tier_tagalog: "Malinaw ang Agwat",
      threshold_label: ">0.25 rad",
    },
    top_diagnoses: [
      {
        crop: "Tomato",
        condition: "Septoria Leaf Spot",
        vernacular_name: "Septoria Leaf Spot sa Kamatis",
        scientific_name: "Septoria lycopersici",
        confidence: 0.918,
        remediation: {
          cultural: "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
          organic: "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
          chemical: "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers.",
        },
      },
      {
        crop: "Tomato",
        condition: "Early Blight",
        vernacular_name: "Early Blight sa Kamatis",
        scientific_name: "Alternaria solani",
        confidence: 0.053,
        remediation: {
          cultural: "Stake tomato vines off the ground; mulch bed surface with rice straw; strip lower 30cm of foliage.",
          organic: "Apply preventive Bacillus subtilis or copper soap sprays.",
          chemical: "Rotate azoxystrobin, difenoconazole, and mancozeb to prevent fungal resistance.",
        },
      },
      {
        crop: "Tomato",
        condition: "Bacterial Spot",
        vernacular_name: "Bacterial Spot sa Kamatis",
        scientific_name: "Xanthomonas perforans",
        confidence: 0.024,
        remediation: {
          cultural: "Prune and bury severely infected lower leaves; avoid overhead sprinkler irrigation; sanitize trellises.",
          organic: "Apply copper hydroxide / copper sulfate sprays early in the morning.",
          chemical: "Use DA-registered copper + mancozeb combination sprays or bactericides if canopy infection exceeds threshold.",
        },
      },
    ],
    remediation: {
      cultural: "Never work in wet tomato plots; pick off bottom infected leaves promptly; rotate fields for at least 2 seasons.",
      organic: "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
      chemical: "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers.",
    },
    diagnostic_rationale: "Circular foliar lesions with light gray centers and dark brown margins showing visible black pycnidia fungal fruiting bodies.",
    diagnostic_rationale_fil: "Mga bilog na spots sa dahon na gray ang gitna at dark brown ang gilid, at may maliliit na itim na tuldok na parang paminta sa loob.",
    verifier_used: true,
    verification_status: "local_resolved",
    symptoms: {
      spot_diameter: "2-5mm circular spots",
      chlorotic_halo: "Narrow chlorotic margin",
      concentric_rings: "Concentric rings around gray center",
      sporulation: "Dark speckling (pycnidia) in center",
      leaf_texture: "Dry, papery centers",
    },
    saliency_matrix: generateFoliarSaliencyGrid("Septoria Leaf Spot", 32),
    advisory_source: "specimen",
    specimen_advisory: {
      foliar_severity_pct: 15.4,
      disease_stage: "early",
      prioritised_tier: "cultural",
      en: {
        clinical_description: "Circular foliar lesions with light gray centers and dark brown margins showing black pycnidia.",
        symptom_profile: {
          spot_diameter: "2–5 mm circular lesions",
          chlorotic_halo: "Narrow or absent yellow halo",
          concentric_rings: "Concentric rings around grayish center",
          sporulation: "Dark speckling (pycnidia) in center",
          leaf_texture: "Dry, papery centers that may perforate",
        },
        lesion_distribution: "Confined to lower basal tomato foliage",
        remediation: {
          cultural: [
            "Never work in wet tomato plots",
            "Pick off bottom infected leaves promptly",
            "Rotate fields for at least 2 seasons",
          ],
          organic: [
            "Apply bio-rational copper fungicides or Serenade (Bacillus subtilis)",
          ],
          chemical: [
            "Spray chlorothalonil or tebuconazole per label rate. Consult municipal agriculturist for dosage.",
          ],
        },
      },
      fil: {
        clinical_description: "Bilog na spots na may gray na gitna at maliliit na itim na tuldok na parang paminta sa loob.",
        symptom_profile: {
          spot_diameter: "2–5 mm na bilog na spots",
          chlorotic_halo: "Manipis o walang dilaw na gilid",
          concentric_rings: "Pabilog na guhit sa paligid ng gray na gitna",
          sporulation: "Maliliit na itim na tuldok na parang paminta sa gitna",
          leaf_texture: "Tuyo at parang papel ang gitna na pwedeng mabutas",
        },
        lesion_distribution: "Nasa mga ibabang dahon lang ng halaman",
        remediation: {
          cultural: [
            "Huwag magtrabaho sa taniman kapag basa ang mga dahon",
            "Tanggalin agad ang infected na dahon sa ibaba",
            "Mag-crop rotation nang 2 taon",
          ],
          organic: [
            "Mag-spray ng copper fungicide o Bacillus subtilis",
          ],
          chemical: [
            "Mag-spray ng chlorothalonil o tebuconazole agad kapag may nakitang spots na may itim na tuldok, at sundin ang label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat.",
          ],
        },
      },
    },
    standard_advisory:
      enrichStandardAdvisory(
        {
          crop: "Tomato",
          crop_fil: "Kamatis",
          condition: "Septoria Leaf Spot",
          condition_en: "Septoria Leaf Spot",
          condition_fil: "Septoria Leaf Spot sa Kamatis",
          vernacular_name: "Septoria Leaf Spot sa Kamatis",
          scientific_name: "Septoria lycopersici Speg.",
          en: {
            title: "Septoria Leaf Spot",
            scientific_name: "Septoria lycopersici Speg.",
            clinical_description: "Numerous small (2-5mm) circular spots with light gray or tan centers and sharp dark brown margins; distinct black speck-like pycnidia fruiting bodies embedded within lesion centers on lower foliage.",
            symptom_profile: {
              spot_diameter: "2-5mm distinct circular spots",
              chlorotic_halo: "Narrow chlorotic yellow margin around dark brown border",
              concentric_rings: "Absent or very faint ring",
              sporulation: "Visible black pepper-like pycnidia specks in center",
              leaf_texture: "Brittle, paper-like centers, premature chlorotic drop",
            },
            remediation: {
              cultural: [
                "Never work in wet tomato plots",
                "pick off bottom infected leaves promptly",
                "rotate fields for at least 2 seasons.",
              ],
              organic: [
                "Apply bio-rational copper fungicides or bio-fungicide Serenade (Bacillus subtilis).",
              ],
              chemical: [
                "Spray chlorothalonil or tebuconazole immediately after spotting circular lesions with dark pycnidia centers. Follow the product label or consult your municipal agriculturist for dosage.",
              ],
            },
          },
          fil: {
            title: "Septoria Leaf Spot sa Kamatis",
            scientific_name: "Septoria lycopersici Speg.",
            clinical_description: "Maraming maliliit (2-5mm) na bilog na spots na gray ang gitna at dark brown ang gilid; may maliliit na itim na tuldok na parang paminta sa loob ng spots, kadalasang nakikita sa ibabang mga dahon.",
            symptom_profile: {
              spot_diameter: "2-5mm na bilog na spots",
              chlorotic_halo: "Manipis na dilaw na gilid sa paligid ng dark brown na spots",
              concentric_rings: "Wala o sobrang labo ng guhit",
              sporulation: "Kitang-kitang maliliit na itim na tuldok na parang paminta sa gitna ng spots",
              leaf_texture: "Malutong, parang papel ang gitna, at maagang naninilaw at nalalagas",
            },
            remediation: {
              cultural: [
                "Huwag magtrabaho sa taniman kapag basa ang mga dahon",
                "Tanggalin agad ang may sakit na dahon sa ibaba",
                "Mag-crop rotation nang 2 taon.",
              ],
              organic: [
                "Mag-spray ng copper fungicide o bio-fungicide na may Bacillus subtilis.",
              ],
              chemical: [
                "Mag-spray ng chlorothalonil, tebuconazole, o mancozeb agad kapag nakita na ang bilog na spots na may itim na tuldok sa gitna, at sundin ang tamang sukat sa label ng produkto o magtanong sa municipal agriculturist.",
              ],
            },
          },
        },
        "Tomato",
        "Septoria Leaf Spot"
      ) ?? undefined,
};

export const EGGPLANT_PHYTOPHTHORA_SAMPLE: FieldDemoSample = {
  id: "eggplant-phytophthora-blight",
    title: "Eggplant Phytophthora Blight",
    title_fil: "Phytophthora Blight sa Talong",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Phytophthora Blight",
    scientific_name: "Solanum melongena (Phytophthora capsici)",
    vernacular_name: "Phytophthora Blight sa Talong",
    confidence: 0.935,
    is_ood: false,
    image_url: "/samples/eggplant-phytophthora-blight.jpg",
    description_en: "Irregular necrotic patches with water-soaked margins",
    description_fil: "Mabilis kumalat na maitim at parang basang patches sa gilid at dulo ng dahon",
    delta_theta: {
      radians: 0.312,
      degrees: 17.88,
      tier: "High Separation",
      tier_tagalog: "Malinaw ang Agwat",
      threshold_label: ">0.25 rad",
    },
    top_diagnoses: [
      {
        crop: "Eggplant",
        condition: "Phytophthora Blight",
        vernacular_name: "Phytophthora Blight sa Talong",
        scientific_name: "Phytophthora capsici",
        confidence: 0.935,
        remediation: {
          cultural: "Raise planting beds; avoid furrow flooding; mulch with dry rice straw to prevent rain-splash transmission.",
          organic: "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions.",
          chemical: "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance.",
        },
      },
      {
        crop: "Eggplant",
        condition: "Cercospora Leaf Spot",
        vernacular_name: "Cercospora Leaf Spot sa Talong",
        scientific_name: "Cercospora melongenae",
        confidence: 0.042,
        remediation: {
          cultural: "Practice crop rotation with non-solanaceous crops; maintain wide plant spacing for airflow; burn crop residues after harvest.",
          organic: "Apply copper fungicide or sulfur dusting preventively during cloudy, humid weather.",
          chemical: "Spray registered fungicides containing azoxystrobin or mancozeb according to Philippine DA label rates.",
        },
      },
      {
        crop: "Eggplant",
        condition: "Leaf Wilt",
        vernacular_name: "Bacterial Wilt sa Talong",
        scientific_name: "Ralstonia solanacearum",
        confidence: 0.018,
        remediation: {
          cultural: "Rogue out and destroy wilted plants immediately; avoid waterlogging; solarize beds before transplanting.",
          organic: "Drench root zones with beneficial Trichoderma harzianum or Bacillus subtilis inoculants.",
          chemical: "No curative chemical spray exists for vascular wilt; use DA-certified resistant varieties and sanitize tools with bleach.",
        },
      },
    ],
    remediation: {
      cultural: "Raise planting beds; avoid furrow flooding; mulch with dry rice straw to prevent rain-splash transmission.",
      organic: "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions.",
      chemical: "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance.",
    },
    diagnostic_rationale: "Rapidly expanding water-soaked necrotic lesions with irregular margins across the Solanum melongena lamina.",
    diagnostic_rationale_fil: "Mabilis lumaking maitim at parang basang patches na irregular ang gilid sa dahon ng talong.",
    verifier_used: true,
    verification_status: "local_resolved",
    symptoms: {
      spot_diameter: "Irregular expanding patches (>10mm)",
      chlorotic_halo: "Diffuse chlorotic advancing edge",
      concentric_rings: "Absent",
      sporulation: "White fungal-like downy growth in humid air",
      leaf_texture: "Water-soaked, rapidly blighted and collapsed",
    },
    saliency_matrix: generateFoliarSaliencyGrid("Phytophthora Blight", 32),
    advisory_source: "specimen",
    specimen_advisory: {
      foliar_severity_pct: 35.8,
      disease_stage: "mid",
      prioritised_tier: "cultural",
      en: {
        clinical_description: "Expanding dark water-soaked necrotic patches progressing inward from the lamina margins.",
        symptom_profile: {
          spot_diameter: "Irregular expanding patches (>10mm)",
          chlorotic_halo: "Diffuse chlorotic advancing edge",
          concentric_rings: "Absent",
          sporulation: "White fungal-like downy growth in humid air",
          leaf_texture: "Water-soaked, rapidly blighted and collapsed",
        },
        lesion_distribution: "Rapidly spreading across mid and lower foliage canopy",
        remediation: {
          cultural: [
            "Raise planting beds and improve drainage",
            "Mulch with dry rice straw to prevent rain-splash",
            "Rogue out severely collapsed leaves",
          ],
          organic: [
            "Spray Bordeaux mixture or copper octanoate at the first sign of water-soaking",
          ],
          chemical: [
            "Apply metalaxyl + mancozeb or dimethomorph strictly per DA label rates. Consult municipal agriculturist for dosage.",
          ],
        },
      },
      fil: {
        clinical_description: "Mabilis lumaking maitim at parang basang patches mula sa gilid ng dahon.",
        symptom_profile: {
          spot_diameter: "Irregular na lumalaking patches (>10mm)",
          chlorotic_halo: "Kupas na dilaw na gilid sa paligid ng patches",
          concentric_rings: "Wala",
          sporulation: "Puting parang bulak na amag kapag sobrang humid",
          leaf_texture: "Parang basa, mabilis lumambot, at mabulok",
        },
        lesion_distribution: "Kumakalat sa gitna at ibabang mga dahon",
        remediation: {
          cultural: [
            "Itaas ang mga taniman o gumamit ng raised beds at ayusin ang drainage",
            "Maglagay ng tuyong dayami para hindi tumalsik ang lupa kapag umuulan",
            "Tanggalin at itapon agad ang mga sobrang lantang dahon",
          ],
          organic: [
            "Mag-spray ng Bordeaux mixture o copper octanoate",
          ],
          chemical: [
            "Sundin ang label ng produkto o magtanong sa municipal agriculturist para sa tamang sukat.",
          ],
        },
      },
    },
    standard_advisory:
      enrichStandardAdvisory(
        {
          crop: "Eggplant",
          crop_fil: "Talong",
          condition: "Phytophthora Blight",
          condition_en: "Phytophthora Blight",
          condition_fil: "Phytophthora Blight sa Talong",
          vernacular_name: "Phytophthora Blight sa Talong",
          scientific_name: "Phytophthora capsici Leonian",
          en: {
            title: "Phytophthora Blight",
            scientific_name: "Phytophthora capsici Leonian",
            clinical_description: "Rapidly coalescing dark water-soaked lesions on leaves and stems; infected tissues collapse into dark brown or black necrosis; accompanied by stem girdling and severe fruit mummification during heavy rains.",
            symptom_profile: {
              spot_diameter: "Large irregular spreading patches (>20mm)",
              chlorotic_halo: "Pale water-soaked expanding margin",
              concentric_rings: "Absent",
              sporulation: "White sporangial downy growth on abaxial surface under 95%+ RH",
              leaf_texture: "Water-soaked, greasy, collapsing into slimy necrosis",
            },
            remediation: {
              cultural: [
                "Raise planting beds",
                "avoid furrow flooding",
                "mulch with dry rice straw to prevent rain-splash transmission.",
              ],
              organic: [
                "Spray Bordeaux mixture or copper octanoate at the first sign of dark water-soaked lesions",
                "improve drainage.",
              ],
              chemical: [
                "Apply metalaxyl + mancozeb or dimethomorph fungicides in rotation to prevent resistance. Follow the product label or consult your municipal agriculturist for dosage.",
              ],
            },
          },
          fil: {
            title: "Phytophthora Blight sa Talong",
            scientific_name: "Phytophthora capsici Leonian",
            clinical_description: "Mabilis kumalat na maitim, malambot, at parang basang patches sa dahon at tangkay na nagiging dark brown o itim; madalas mabulok ang sanga at bunga kapag malakas ang ulan.",
            symptom_profile: {
              spot_diameter: "Malalaki at kalat na parang basang patches (>20mm)",
              chlorotic_halo: "Maputla at parang basang gilid sa palibot ng patches",
              concentric_rings: "Wala",
              sporulation: "Manipis na puting amag sa ilalim ng dahon kapag sobrang humid",
              leaf_texture: "Parang basa at madulas na mabilis mabulok",
            },
            remediation: {
              cultural: [
                "Itaas ang mga taniman o gumamit ng raised beds",
                "Iwasan ang pagbaha sa taniman",
                "Maglagay ng tuyong dayami o rice straw mulch para hindi tumalsik ang lupa kapag umuulan.",
              ],
              organic: [
                "Mag-spray ng Bordeaux mixture o copper octanoate pagkakita pa lang ng basang patches",
                "Ayusin agad ang drainage ng tubig.",
              ],
              chemical: [
                "Mag-spray ng DA-registered protective fungicide na may mancozeb at sundin ang tamang sukat sa label ng produkto o magtanong sa municipal agriculturist para mapigilan ang pagkalat.",
              ],
            },
          },
        },
        "Eggplant",
        "Phytophthora Blight"
      ) ?? undefined,
};

export const OKRA_ALTERNARIA_SAMPLE: FieldDemoSample = {
  id: "okra-alternaria-leaf-spot",
  title: "Okra Alternaria Leaf Spot",
  title_fil: "Alternaria Leaf Spot sa Okra",
  crop: "Okra",
  crop_fil: "Okra",
  condition: "Alternaria Leaf Spot",
  scientific_name: "Abelmoschus esculentus (Alternaria alternata)",
  vernacular_name: "Alternaria Leaf Spot sa Okra",
  confidence: 0.928,
  is_ood: false,
  image_url: "/samples/okra-alternaria-leaf-spot.jpg",
  description_en: "Concentric brown target-board lesions with yellow chlorotic borders",
  description_fil: "Bilog na brown spots na may target rings at dilaw na gilid",
  delta_theta: {
    radians: 0.296,
    degrees: 16.96,
    tier: "High Separation",
    tier_tagalog: "Malinaw ang Agwat",
    threshold_label: ">0.25 rad",
  },
  top_diagnoses: [
    {
      crop: "Okra",
      condition: "Alternaria Leaf Spot",
      vernacular_name: "Alternaria Leaf Spot sa Okra",
      scientific_name: "Alternaria alternata",
      confidence: 0.928,
      remediation: {
        cultural: "Remove lower diseased foliage; avoid overhead watering; rotate with legumes or sweet corn.",
        organic: "Spray copper oxychloride or bio-fungicide Bacillus amyloliquefaciens; drench with aerated compost tea.",
        chemical: "Use DA-registered chlorothalonil or difenoconazole according to pre-harvest intervals.",
      },
    },
    {
      crop: "Okra",
      condition: "Cercospora Leaf Spot",
      vernacular_name: "Cercospora Leaf Spot sa Okra",
      scientific_name: "Cercospora abelmoschi",
      confidence: 0.049,
      remediation: {
        cultural: "Collect and compost or burn fallen infected leaves; optimize plant density for morning dew drying.",
        organic: "Apply neem seed extract or preventive copper hydroxide at initial signs of abaxial sooty mold.",
        chemical: "Apply mancozeb or propiconazole at canopy closure if spore lesions spread upward.",
      },
    },
    {
      crop: "Okra",
      condition: "Downy Mildew",
      vernacular_name: "Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)",
      scientific_name: "Pseudoperonospora cubensis",
      confidence: 0.017,
      remediation: {
        cultural: "Ensure well-drained soil; orient crop rows with prevailing wind; eliminate volunteer okra and malvaceous weeds.",
        organic: "Spray bio-fungicides or aerated compost tea; prune lower branches touching wet soil.",
        chemical: "Apply systemic oomycete-targeted fungicides such as metalaxyl or fosetyl-aluminum.",
      },
    },
  ],
  remediation: {
    cultural: "Remove lower diseased foliage; avoid overhead watering; rotate with legumes or sweet corn.",
    organic: "Spray copper oxychloride or bio-fungicide Bacillus amyloliquefaciens; drench with aerated compost tea.",
    chemical: "Use DA-registered chlorothalonil or difenoconazole according to pre-harvest intervals.",
  },
  diagnostic_rationale: "Circular to irregular dark brown necrotic lesions exhibiting distinct target-board concentric zonation and chlorotic margins on Abelmoschus esculentus lamina.",
  diagnostic_rationale_fil: "Bilog hanggang irregular na dark brown spots na may malinaw na target rings at dilaw na gilid sa dahon ng okra.",
  verifier_used: true,
  verification_status: "local_resolved",
  symptoms: {
    spot_diameter: "4-12mm circular target-shaped lesions",
    chlorotic_halo: "Definite yellow chlorotic border around dark rim",
    concentric_rings: "Prominent concentric zonation rings",
    sporulation: "Dark olivaceous-black conidial dusting in center",
    leaf_texture: "Brittle, cracked, papery centers dropping out",
  },
  saliency_matrix: generateFoliarSaliencyGrid("Alternaria Leaf Spot", 44),
  advisory_source: "specimen",
  specimen_advisory: {
    foliar_severity_pct: 29.4,
    disease_stage: "mid",
    prioritised_tier: "organic",
    en: {
      clinical_description: "Concentric brown target-board lesions bounded by pale yellow chlorotic halos across mature okra foliage.",
      symptom_profile: {
        spot_diameter: "4-12mm circular target-shaped lesions",
        chlorotic_halo: "Definite yellow chlorotic border around dark rim",
        concentric_rings: "Prominent concentric zonation rings",
        sporulation: "Dark olivaceous-black conidial dusting in center",
        leaf_texture: "Brittle, cracked, papery centers dropping out",
      },
      lesion_distribution: "Concentrated along older lower leaves and interveinal margins",
      remediation: {
        cultural: [
          "Remove lower diseased foliage to reduce inoculum load",
          "Avoid overhead irrigation during humid afternoons",
          "Rotate fields with legumes or sweet corn after harvest",
        ],
        organic: [
          "Spray copper oxychloride or bio-fungicide Bacillus amyloliquefaciens",
          "Drench root zone with aerated compost tea",
        ],
        chemical: [
          "Use DA-registered chlorothalonil or difenoconazole strictly following pre-harvest intervals. Consult municipal agriculturist for dosage.",
        ],
      },
    },
    fil: {
      clinical_description: "Bilog na brown spots na may malinaw na target rings at dilaw na gilid sa dahon ng okra.",
      symptom_profile: {
        spot_diameter: "4-12mm na bilog na spots na parang target",
        chlorotic_halo: "Malinaw na dilaw na gilid sa paligid ng maitim na spots",
        concentric_rings: "Kitang-kitang target rings sa loob ng spot",
        sporulation: "Maitim at parang pulbos na amag sa gitna ng spot",
        leaf_texture: "Malutong, bitak-bitak, at parang papel ang gitna",
      },
      lesion_distribution: "Nagsisimula sa lumang dahon sa ibaba at malapit sa gilid",
      remediation: {
        cultural: [
          "Tanggalin ang mga may sakit na dahon sa ibaba",
          "Iwasang basain ang dahon kapag nagdidilig",
          "Mag-crop rotation gamit ang munggo o sweet corn",
        ],
        organic: [
          "Mag-spray ng copper oxychloride o bio-fungicide na Bacillus amyloliquefaciens",
          "Magdilig ng aerated compost tea sa puno",
        ],
        chemical: [
          "Gumamit ng DA-registered chlorothalonil o difenoconazole at sundin ang pre-harvest interval sa label. Magtanong sa municipal agriculturist para sa tamang sukat.",
        ],
      },
    },
  },
  standard_advisory:
    enrichStandardAdvisory(
      {
        crop: "Okra",
        crop_fil: "Okra",
        condition: "Alternaria Leaf Spot",
        condition_en: "Alternaria Leaf Spot",
        condition_fil: "Alternaria Leaf Spot sa Okra",
        vernacular_name: "Alternaria Leaf Spot sa Okra",
        scientific_name: "Alternaria alternata (Fr.) Keissl.",
        en: {
          title: "Alternaria Leaf Spot",
          scientific_name: "Alternaria alternata (Fr.) Keissl.",
          clinical_description: "Circular to irregular brown necrotic spots showing distinct concentric target-board rings surrounded by pale yellow halos; spots coalesce and cause premature leaf shedding under warm humid tropical conditions.",
          symptom_profile: {
            spot_diameter: "4-12mm circular target-shaped lesions",
            chlorotic_halo: "Definite yellow chlorotic border around dark rim",
            concentric_rings: "Prominent concentric zonation rings",
            sporulation: "Dark olivaceous-black conidial dusting in center",
            leaf_texture: "Brittle, cracked, papery centers dropping out",
          },
          remediation: {
            cultural: [
              "Remove lower diseased foliage",
              "avoid overhead watering",
              "rotate with legumes or sweet corn.",
            ],
            organic: [
              "Spray copper oxychloride or bio-fungicide Bacillus amyloliquefaciens",
              "drench with aerated compost tea.",
            ],
            chemical: [
              "Use DA-registered chlorothalonil or difenoconazole according to pre-harvest intervals. Follow the product label or consult your municipal agriculturist for dosage.",
            ],
          },
        },
        fil: {
          title: "Alternaria Leaf Spot sa Okra",
          scientific_name: "Alternaria alternata (Fr.) Keissl.",
          clinical_description: "Brown hanggang itim na bilog na spots na may malinaw na target rings sa loob at dilaw na gilid; natutuyo, nabibiyak, at nabubutas ang gitna ng spots.",
          symptom_profile: {
            spot_diameter: "4-12mm na bilog na spots na parang target",
            chlorotic_halo: "Malinaw na dilaw na gilid sa paligid ng maitim na spots",
            concentric_rings: "Kitang-kita ang bilog-bilog na target rings sa loob ng spots",
            sporulation: "Maitim at parang pulbos na amag sa gitna ng spots",
            leaf_texture: "Malutong, nabibiyak, at parang papel na nabubutas sa gitna",
          },
          remediation: {
            cultural: [
              "Tanggalin ang mga may sakit na dahon sa ibaba",
              "Iwasang basain ang dahon kapag nagdidilig",
              "Mag-crop rotation gamit ang sitaw, munggo, o mais.",
            ],
            organic: [
              "Mag-spray ng copper oxychloride o bio-fungicide na Bacillus amyloliquefaciens",
              "Diligan ng compost tea.",
            ],
            chemical: [
              "Gumamit ng DA-registered chlorothalonil at sundin ang tamang sukat at waiting period bago mag-ani sa label ng produkto, o magtanong sa municipal agriculturist.",
            ],
          },
        },
      },
      "Okra",
      "Alternaria Leaf Spot"
    ) ?? undefined,
};

export const FIELD_DEMO_SAMPLES: FieldDemoSample[] = [
  TOMATO_BACTERIAL_SAMPLE,
  EGGPLANT_PHYTOPHTHORA_SAMPLE,
  OKRA_ALTERNARIA_SAMPLE,
];

export const ALL_DEMO_SAMPLES: FieldDemoSample[] = [
  TOMATO_BACTERIAL_SAMPLE,
  TOMATO_SEPTORIA_SAMPLE,
  EGGPLANT_PHYTOPHTHORA_SAMPLE,
  OKRA_ALTERNARIA_SAMPLE,
];

export const DEMO_SESSION_STORAGE_KEY = "croplens_demo_session";

export function getDemoSampleById(id: string): FieldDemoSample | undefined {
  return ALL_DEMO_SAMPLES.find((s) => s.id === id);
}

export function saveDemoSession(sample: FieldDemoSample): void {
  if (typeof window === "undefined") return;
  const sessionData = {
    crop: sample.crop,
    condition: sample.condition,
    vernacular_name: sample.vernacular_name,
    confidence: sample.confidence,
    is_ood: sample.is_ood,
    remediation: sample.remediation,
    top_diagnoses: sample.top_diagnoses,
    verifier_used: sample.verifier_used,
    verification_status: sample.verification_status,
    diagnostic_rationale: sample.diagnostic_rationale,
    diagnostic_rationale_fil: sample.diagnostic_rationale_fil,
    image_url: sample.image_url,
    delta_theta: sample.delta_theta,
    symptoms: sample.symptoms,
    sample_id: sample.id,
    demo_mode: true,
    advisory_source: sample.advisory_source || "specimen",
    specimen_advisory: sample.specimen_advisory,
    standard_advisory: sample.standard_advisory,
    saliency_matrix: sample.saliency_matrix || generateFoliarSaliencyGrid(sample.condition, 32),
  };
  sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(sessionData));
}
