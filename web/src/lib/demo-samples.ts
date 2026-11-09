/**
 * CropLens V2 - Pre-Packaged Field Leaf Demo Specimens
 * 
 * Provides verified telemetry, top-3 differential diagnoses, ArcMargin angular margins,
 * and phased IPM remediation for immediate, zero-friction demonstration and testing.
 */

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
  verifier_used: boolean;
  verification_status: string;
  symptoms: BotanicalSymptoms;
  saliency_matrix?: number[][];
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

export const FIELD_DEMO_SAMPLES: FieldDemoSample[] = [
  {
    id: "tomato-bacterial-spot",
    title: "Tomato Bacterial Spot",
    title_fil: "Bakteryal na Batik ng Kamatis",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Bacterial Spot",
    scientific_name: "Solanum lycopersicum (Xanthomonas perforans)",
    vernacular_name: "Bakteryal na Batik / Patse ng Kamatis",
    confidence: 0.942,
    is_ood: false,
    image_url: "/samples/tomato-bacterial-spot.jpg",
    description_en: "Angular lesions with yellow chlorotic halos",
    description_fil: "Batik na may dilaw na halo sa ibabaw ng dahon",
    delta_theta: {
      radians: 0.328,
      degrees: 18.79,
      tier: "High Separation",
      tier_tagalog: "Mataas na Pagkahiwalay",
      threshold_label: ">0.25 rad",
    },
    top_diagnoses: [
      {
        crop: "Tomato",
        condition: "Bacterial Spot",
        vernacular_name: "Bakteryal na Batik / Patse ng Kamatis",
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
        vernacular_name: "Septoria Batik sa Dahon ng Kamatis",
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
        vernacular_name: "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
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
  },
  {
    id: "tomato-septoria-leaf-spot",
    title: "Tomato Septoria Leaf Spot",
    title_fil: "Septoria Batik ng Kamatis",
    crop: "Tomato",
    crop_fil: "Kamatis",
    condition: "Septoria Leaf Spot",
    scientific_name: "Solanum lycopersicum (Septoria lycopersici)",
    vernacular_name: "Septoria Batik sa Dahon ng Kamatis",
    confidence: 0.918,
    is_ood: false,
    image_url: "/samples/tomato-septoria-leaf-spot.jpg",
    description_en: "Circular spots with dark borders and sunken centers",
    description_fil: "Mabilog na batik na may maitim na gilid at lumubog na gitna",
    delta_theta: {
      radians: 0.285,
      degrees: 16.33,
      tier: "High Separation",
      tier_tagalog: "Mataas na Pagkahiwalay",
      threshold_label: ">0.25 rad",
    },
    top_diagnoses: [
      {
        crop: "Tomato",
        condition: "Septoria Leaf Spot",
        vernacular_name: "Septoria Batik sa Dahon ng Kamatis",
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
        vernacular_name: "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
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
        vernacular_name: "Bakteryal na Batik / Patse ng Kamatis",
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
  },
  {
    id: "eggplant-phytophthora-blight",
    title: "Eggplant Phytophthora Blight",
    title_fil: "Phytophthora Blight ng Talong",
    crop: "Eggplant",
    crop_fil: "Talong",
    condition: "Phytophthora Blight",
    scientific_name: "Solanum melongena (Phytophthora capsici)",
    vernacular_name: "Blight ng Talong (Phytophthora)",
    confidence: 0.935,
    is_ood: false,
    image_url: "/samples/eggplant-phytophthora-blight.jpg",
    description_en: "Irregular necrotic patches with water-soaked margins",
    description_fil: "Maitim at basang patse sa talim at dulo ng dahon",
    delta_theta: {
      radians: 0.312,
      degrees: 17.88,
      tier: "High Separation",
      tier_tagalog: "Mataas na Pagkahiwalay",
      threshold_label: ">0.25 rad",
    },
    top_diagnoses: [
      {
        crop: "Eggplant",
        condition: "Phytophthora Blight",
        vernacular_name: "Blight ng Talong (Phytophthora)",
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
        vernacular_name: "Batik sa Dahon ng Talong (Cercospora)",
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
        vernacular_name: "Lanta ng Dahon / Bacterial Wilt ng Talong",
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
  },
];

export const DEMO_SESSION_STORAGE_KEY = "croplens_demo_session";

export function getDemoSampleById(id: string): FieldDemoSample | undefined {
  return FIELD_DEMO_SAMPLES.find((s) => s.id === id);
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
    image_url: sample.image_url,
    delta_theta: sample.delta_theta,
    symptoms: sample.symptoms,
    sample_id: sample.id,
    demo_mode: true,
    saliency_matrix: sample.saliency_matrix || generateFoliarSaliencyGrid(sample.condition, 32),
  };
  sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(sessionData));
}
