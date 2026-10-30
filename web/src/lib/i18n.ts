/**
 * CropLens V2 - Zero-Reload Bilingual Localization System (Tagalog / Filipino & English)
 * 
 * Provides calibrated botanical translations, UI copy, viewfinder directives,
 * IPM remediation tiers, and vernacular condition maps with 100% key parity.
 */

export type Language = "en" | "fil";

export interface BotanicalTaxon {
  condition: string;
  crop: "Tomato" | "Eggplant" | "Okra" | "All" | "Unknown";
  scientificName: string;
  englishTitle: string;
  tagalogVernacular: string;
}

/**
 * Authoritative Botanical Condition Vernacular Dictionary
 * Maps scientific binomial taxonomy to canonical English and Tagalog vernacular descriptions.
 */
export const BOTANICAL_TAXONOMY: Record<string, BotanicalTaxon> = {
  // Eggplant (Talong - Solanum melongena)
  "Aphids": {
    condition: "Aphids",
    crop: "Eggplant",
    scientificName: "Aphis gossypii Glover",
    englishTitle: "Cotton / Melon Aphids",
    tagalogVernacular: "Halamanong Kuto / Aphids ng Talong",
  },
  "Cercospora Leaf Spot": {
    condition: "Cercospora Leaf Spot",
    crop: "Eggplant",
    scientificName: "Cercospora melongenae Welles",
    englishTitle: "Cercospora Leaf Spot",
    tagalogVernacular: "Batik sa Dahon ng Talong (Cercospora)",
  },
  "Flea Beetles": {
    condition: "Flea Beetles",
    crop: "Eggplant",
    scientificName: "Phyllotreta striolata Fabricius",
    englishTitle: "Flea Beetles",
    tagalogVernacular: "Luksong Hanip / Flea Beetle ng Talong",
  },
  "Fresh Eggplant Leaf": {
    condition: "Fresh Eggplant Leaf",
    crop: "Eggplant",
    scientificName: "Solanum melongena L. (Healthy)",
    englishTitle: "Fresh Eggplant Leaf (Healthy)",
    tagalogVernacular: "Malusog na Dahon ng Talong (Healthy)",
  },
  "Leaf Wilt": {
    condition: "Leaf Wilt",
    crop: "Eggplant",
    scientificName: "Ralstonia solanacearum",
    englishTitle: "Bacterial Leaf Wilt",
    tagalogVernacular: "Lanta ng Dahon / Bacterial Wilt ng Talong",
  },
  "Phytophthora Blight": {
    condition: "Phytophthora Blight",
    crop: "Eggplant",
    scientificName: "Phytophthora capsici Leonian",
    englishTitle: "Phytophthora Blight",
    tagalogVernacular: "Blight ng Talong (Phytophthora)",
  },
  "Powdery Mildew": {
    condition: "Powdery Mildew",
    crop: "Eggplant",
    scientificName: "Leveillula taurica",
    englishTitle: "Powdery Mildew",
    tagalogVernacular: "Puting Amag sa Dahon ng Talong (Powdery Mildew)",
  },
  "Tobacco Mosaic Virus": {
    condition: "Tobacco Mosaic Virus",
    crop: "Eggplant",
    scientificName: "Tobacco mosaic virus (TMV)",
    englishTitle: "Tobacco Mosaic Virus (TMV)",
    tagalogVernacular: "Mosaikong Sakit ng Talong (TMV)",
  },

  // Okra (Abelmoschus esculentus)
  "Alternaria Leaf Spot": {
    condition: "Alternaria Leaf Spot",
    crop: "Okra",
    scientificName: "Alternaria alternata (Fr.) Keissl.",
    englishTitle: "Alternaria Leaf Spot",
    tagalogVernacular: "Alternaria Batik sa Okra",
  },
  "Downy Mildew": {
    condition: "Downy Mildew",
    crop: "Okra",
    scientificName: "Pseudoperonospora cubensis",
    englishTitle: "Downy Mildew",
    tagalogVernacular: "Kuping Amag / Downy Mildew sa Okra",
  },
  "Healthy": {
    condition: "Healthy",
    crop: "Okra",
    scientificName: "Abelmoschus esculentus (Healthy)",
    englishTitle: "Fresh Healthy Leaf",
    tagalogVernacular: "Malusog na Dahon (Healthy)",
  },
  "Leaf Curly Virus": {
    condition: "Leaf Curly Virus",
    crop: "Okra",
    scientificName: "Okra leaf curl virus (OLCV)",
    englishTitle: "Okra Leaf Curl Virus",
    tagalogVernacular: "Kulot sa Okra / Okra Leaf Curl Virus",
  },
  "Phyllosticta Leaf Spot": {
    condition: "Phyllosticta Leaf Spot",
    crop: "Okra",
    scientificName: "Phyllosticta hibiscina Ellis & Everh.",
    englishTitle: "Phyllosticta Leaf Spot",
    tagalogVernacular: "Phyllosticta Batik ng Okra",
  },

  // Tomato (Kamatis - Solanum lycopersicum)
  "Bacterial Spot": {
    condition: "Bacterial Spot",
    crop: "Tomato",
    scientificName: "Xanthomonas perforans Jones et al.",
    englishTitle: "Bacterial Leaf Spot",
    tagalogVernacular: "Bakteryal na Batik / Patse ng Kamatis",
  },
  "Early Blight": {
    condition: "Early Blight",
    crop: "Tomato",
    scientificName: "Alternaria solani Sorauer",
    englishTitle: "Early Blight",
    tagalogVernacular: "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
  },
  "Late Blight": {
    condition: "Late Blight",
    crop: "Tomato",
    scientificName: "Phytophthora infestans (Mont.) de Bary",
    englishTitle: "Late Blight",
    tagalogVernacular: "Huling Salot / Late Blight ng Kamatis (Phytophthora infestans)",
  },
  "Leaf Mold": {
    condition: "Leaf Mold",
    crop: "Tomato",
    scientificName: "Passalora fulva (Cooke) U. Braun",
    englishTitle: "Leaf Mold",
    tagalogVernacular: "Amag sa Dahon ng Kamatis (Passalora fulva)",
  },
  "Mosaic Virus": {
    condition: "Mosaic Virus",
    crop: "Tomato",
    scientificName: "Tomato mosaic virus (ToMV)",
    englishTitle: "Tomato Mosaic Virus (ToMV)",
    tagalogVernacular: "Mosaikong Sakit ng Kamatis (ToMV)",
  },
  "Septoria Leaf Spot": {
    condition: "Septoria Leaf Spot",
    crop: "Tomato",
    scientificName: "Septoria lycopersici Speg.",
    englishTitle: "Septoria Leaf Spot",
    tagalogVernacular: "Septoria Batik sa Dahon ng Kamatis",
  },
  "Spider Mites": {
    condition: "Spider Mites",
    crop: "Tomato",
    scientificName: "Tetranychus urticae Koch",
    englishTitle: "Two-Spotted Spider Mites",
    tagalogVernacular: "Gagamba-gagambahan / Spider Mites ng Kamatis",
  },
  "Target Spot": {
    condition: "Target Spot",
    crop: "Tomato",
    scientificName: "Corynespora cassiicola (Berk. & M.A. Curtis) C.T. Wei",
    englishTitle: "Target Spot",
    tagalogVernacular: "Target Spot ng Kamatis (Corynespora)",
  },
  "Yellow Leaf Curl Virus": {
    condition: "Yellow Leaf Curl Virus",
    crop: "Tomato",
    scientificName: "Tomato yellow leaf curl virus (TYLCV)",
    englishTitle: "Yellow Leaf Curl Virus (TYLCV)",
    tagalogVernacular: "Dilaw na Kulot ng Kamatis (TYLCV)",
  },

  // Out of Distribution / Non-Target Foliage
  "Out of Distribution / Non-Target Foliage": {
    condition: "Out of Distribution / Non-Target Foliage",
    crop: "Unknown",
    scientificName: "Non-target specimen / Unrecognized foliage",
    englishTitle: "Unrecognized Foliage / Out of Distribution",
    tagalogVernacular: "Hindi Makilalang Dahon o Bagay",
  },
};

/**
 * English Dictionary (Authoritative Base)
 */
export const en = {
  // Navigation copy
  "nav.home": "Home",
  "nav.scan": "Scan Leaf",
  "nav.history": "History",
  "nav.admin": "Admin",
  "nav.login": "Sign In",
  "nav.logout": "Sign Out",
  "nav.tagline": "QCU Urban Farming Diagnostic",

  // Crop species
  "crop.auto": "Auto-Detect",
  "crop.tomato": "Tomato (Kamatis)",
  "crop.eggplant": "Eggplant (Talong)",
  "crop.okra": "Okra (Lady's Finger)",

  // Scan viewfinder copy & instructions
  "scan.title": "Foliar Leaf Scanner",
  "scan.subtitle": "Diagnose leaf diseases and pest damage in campus crops with calibrated Top-3 confidence.",
  "scan.cameraInstruction": "Align the leaf blade within the frame and capture in good lighting.",
  "scan.frameLeaf": "Frame single leaf blade",
  "scan.avoidFruit": "Exclude fruit, stems, and background soil",
  "scan.lighting": "Ensure bright, even natural daylight",
  "scan.shutter": "Snap Photo",
  "scan.upload": "Upload from Gallery",

  // Photography guidelines
  "guidelines.title": "Photography Guidelines for Accurate Diagnosis",
  "guidelines.centering": "Center the primary symptomatic lesion within the circular reticle.",
  "guidelines.lighting": "Avoid direct harsh glare or deep shadows; use diffused daylight when possible.",
  "guidelines.distance": "Hold camera 10–20 cm away so the leaf fills at least 60% of the viewfinder.",
  "guidelines.singleLeaf": "Photograph a single leaf blade only. Avoid multiple leaves, whole canopy, or fingers.",
  "guidelines.singleLeafTitle": "Single Leaf Framing (Exclude Soil & Canopy)",
  "guidelines.singleLeafDesc": "Isolate a single leaf blade in the reticle. Avoid capturing multiple leaves, dense canopy, background soil, or fingers.",
  "guidelines.avoidOrgansTitle": "Non-Foliar Organ Avoidance (Exclude Fruits & Flowers)",
  "guidelines.avoidOrgansDesc": "Focus exclusively on foliar tissue. Fruits, flowers, stems, and seed pods will trigger Out-of-Distribution (OOD) rejection.",
  "guidelines.lightingDistanceTitle": "Outdoor Daylight Illumination & Distance (15–30 cm)",
  "guidelines.lightingDistanceDesc": "Hold the camera 15–30 cm away under bright, diffused daylight. Avoid dark shadows or direct solar lens flare.",

  // Viewfinder reticle prompts
  "reticle.alignPrompt": "Align leaf blade within target zone",
  "reticle.scanning": "Optical guidance active",

  // Out-of-Distribution & error handling
  "ood.title": "Unrecognized Foliage / Recapture Advised",
  "ood.subtitle": "The image does not match target crop foliage or falls below the acceptance threshold.",
  "ood.reason": "The capture may be blurry, off-target, showing non-foliar organs (fruit/stems), or heavily occluded.",
  "ood.recapture": "Retake Photo",
  "ood.tips": "Center one leaf blade of Tomato, Eggplant, or Okra in clear natural lighting.",
  "ood.checklistTitle": "Recapture Quality Checklist",
  "ood.checkSingleLeaf": "Single leaf blade centered within the elliptical reticle",
  "ood.checkNoFruit": "Excludes fruits, blossoms, stems, and background soil",
  "ood.checkLighting": "Natural outdoor daylight without harsh glare or shadow",
  "ood.checkDistance": "Optimal camera distance (15–30 cm) with sharp lesion focus",
  "ood.closeDialog": "Dismiss & Review",

  // Phased IPM Remediation headers & status
  "ipm.sanitationTitle": "Cultural & Sanitation Practice (Immediate Action)",
  "ipm.organicTitle": "Organic & Biological Solutions (Medium Urgency)",
  "ipm.chemicalTitle": "Philippine DA Registered Chemical Controls (Controlled Use)",
  "ipm.urgencyImmediate": "Immediate Action Required",
  "ipm.urgencyMedium": "Preventive / Medium Urgency",
  "ipm.urgencyControlled": "Controlled / Last Resort",

  // Prescription Card modal copy
  "rx.title": "CropLens Foliar Diagnostic Prescription Card",
  "rx.subtitle": "Official QCU Urban Farming Field Diagnostic Summary & Action Plan",
  "rx.printButton": "Print / Save PDF Prescription",
  "rx.confidenceScore": "Diagnostic Confidence",
  "rx.modelVerifier": "Cloud Verifier Rationale",
  "rx.notes": "Agronomic Field Notes & Verification Sign-Off",

  // Botanical condition vernacular titles (English canonical)
  "condition.Aphids": "Aphids",
  "condition.Cercospora Leaf Spot": "Cercospora Leaf Spot",
  "condition.Flea Beetles": "Flea Beetles",
  "condition.Fresh Eggplant Leaf": "Fresh Eggplant Leaf (Healthy)",
  "condition.Leaf Wilt": "Bacterial Leaf Wilt",
  "condition.Phytophthora Blight": "Phytophthora Blight",
  "condition.Powdery Mildew": "Powdery Mildew",
  "condition.Tobacco Mosaic Virus": "Tobacco Mosaic Virus (TMV)",
  "condition.Alternaria Leaf Spot": "Alternaria Leaf Spot",
  "condition.Downy Mildew": "Downy Mildew",
  "condition.Healthy": "Fresh Healthy Leaf",
  "condition.Leaf Curly Virus": "Okra Leaf Curl Virus",
  "condition.Phyllosticta Leaf Spot": "Phyllosticta Leaf Spot",
  "condition.Bacterial Spot": "Bacterial Spot",
  "condition.Early Blight": "Early Blight",
  "condition.Late Blight": "Late Blight",
  "condition.Leaf Mold": "Leaf Mold",
  "condition.Mosaic Virus": "Tomato Mosaic Virus (ToMV)",
  "condition.Septoria Leaf Spot": "Septoria Leaf Spot",
  "condition.Spider Mites": "Two-Spotted Spider Mites",
  "condition.Target Spot": "Target Spot",
  "condition.Yellow Leaf Curl Virus": "Yellow Leaf Curl Virus (TYLCV)",
  "condition.Out of Distribution / Non-Target Foliage": "Unrecognized Foliage / Out of Distribution",

  // Normalized snake_case botanical keys
  "condition.aphids": "Aphids",
  "condition.cercospora_leaf_spot": "Cercospora Leaf Spot",
  "condition.flea_beetles": "Flea Beetles",
  "condition.fresh_eggplant_leaf": "Fresh Eggplant Leaf (Healthy)",
  "condition.leaf_wilt": "Bacterial Leaf Wilt",
  "condition.phytophthora_blight": "Phytophthora Blight",
  "condition.powdery_mildew": "Powdery Mildew",
  "condition.tobacco_mosaic_virus": "Tobacco Mosaic Virus (TMV)",
  "condition.alternaria_leaf_spot": "Alternaria Leaf Spot",
  "condition.downy_mildew": "Downy Mildew",
  "condition.healthy": "Fresh Healthy Leaf",
  "condition.leaf_curly_virus": "Okra Leaf Curl Virus",
  "condition.phyllosticta_leaf_spot": "Phyllosticta Leaf Spot",
  "condition.bacterial_spot": "Bacterial Spot",
  "condition.early_blight": "Early Blight",
  "condition.late_blight": "Late Blight",
  "condition.leaf_mold": "Leaf Mold",
  "condition.mosaic_virus": "Tomato Mosaic Virus (ToMV)",
  "condition.septoria_leaf_spot": "Septoria Leaf Spot",
  "condition.spider_mites": "Two-Spotted Spider Mites",
  "condition.target_spot": "Target Spot",
  "condition.yellow_leaf_curl_virus": "Yellow Leaf Curl Virus (TYLCV)",
  "condition.ood": "Unrecognized Foliage / Out of Distribution",

  // Common UI labels
  "common.language": "Language",
  "common.english": "English",
  "common.filipino": "Filipino",
  "common.loading": "Loading...",
  "common.analyzing": "Analyzing leaf...",
  "common.retry": "Retry Diagnosis",
  "common.close": "Close",
  "common.cancel": "Cancel",
  "common.offline": "Offline - Queued locally",
  "common.online": "Online",

  // History page
  "history.title": "Diagnostic Scan History",
  "history.subtitle": "Review previously diagnosed foliage, differential candidates, and remediation guidance.",
  "history.filterCrop": "Crop Filter",
  "history.allCrops": "All Crops",
  "history.allCropsSub": "All Campus Plots",
  "history.tomato": "Tomato (Kamatis)",
  "history.tomatoSub": "Solanum lycopersicum",
  "history.eggplant": "Eggplant (Talong)",
  "history.eggplantSub": "Solanum melongena",
  "history.okra": "Okra (Lady's Finger)",
  "history.okraSub": "Abelmoschus esculentus",
  "history.emptyTitle": "No Diagnostic Scans Found",
  "history.emptyDesc": "You haven't scanned any crop foliage yet. Tap below to diagnose your first leaf.",
  "history.emptyFiltered": "No diagnostic records found for selected crop.",
  "history.newScan": "New Scan",
  "history.inspect": "Inspect Diagnostic Record",
  "history.details": "Details",
  "history.delete": "Delete Scan",
  "history.deleteConfirm": "Are you sure you want to delete this scan record? The associated leaf image will also be removed.",
  "history.loading": "Loading diagnostic scan records...",
  "history.cloudVerified": "Cloud Verified",
  "history.edgeResolved": "On-Device SqueezeNet",
  "history.zoomImage": "High-Resolution Leaf Zoom",
  "history.zoomIn": "Zoom 2x",
  "history.zoomOut": "Fit 1x",
  "history.highResPreview": "High-Resolution Leaf Inspection",
  "history.confidenceMeter": "Calibrated Confidence Meter",
  "history.verifierRationale": "Cloud Verifier Rationale",
  "history.phasedIpmSummary": "Phased IPM Remediation Protocol",
  "history.noRationale": "Local model resolved diagnosis with high margin; escalation threshold not triggered.",
  "history.recordsCount": "campus diagnostic examinations",

  // Admin portal
  "admin.badge": "Campus Administrator",
  "admin.title": "QCU Urban Farming Diagnostic Telemetry",
  "admin.subtitle": "Real-time aggregate pathology surveillance across campus vegetable plots.",
  "admin.exportCsv": "Export CSV (RFC 4180)",
  "admin.exporting": "Exporting...",
  "admin.openScanner": "Open Scanner",
  "admin.tabOverview": "Overview",
  "admin.tabDistribution": "Disease Distribution",
  "admin.tabRecords": "Diagnostic Records",
  "admin.totalScans": "Total Foliar Scans",
  "admin.totalScansDesc": "Processed across Tomato, Eggplant, and Okra plots",
  "admin.verifierEscalation": "Verifier Escalation Rate",
  "admin.verifierEscalationDesc": "Scans cross-validated by cloud secondary model",
  "admin.outbreakAlerts": "Outbreak Alerts",
  "admin.outbreakAlertsDesc": "High-severity pathology alerts active on campus",
  "admin.avgLatency": "Average Latency",
  "admin.avgLatencyDesc": "End-to-end edge foliar classification speed",
  "admin.urbanFarmers": "Urban Farmers",
  "admin.urbanFarmersDesc": "Active student and community farm handlers",
  "admin.accounts": "Total Accounts",
  "admin.accountsDesc": "Enrolled campus researchers and handlers",
  "admin.cropSpeciesDistribution": "Scans by Crop Species",
  "admin.cropSpeciesDesc": "Relative volume of foliar examinations per target crop.",
  "admin.prevalentConditions": "Prevalent Foliar Pathologies",
  "admin.prevalentConditionsDesc": "Most frequently detected fungal, bacterial, and pest conditions.",
  "admin.recordsTitle": "Campus Diagnostic Records",
  "admin.recordsDesc": "Comprehensive audit log of campus leaf examinations with filtering.",
  "admin.searchPlaceholder": "Filter by condition, crop, or farmer...",
  "admin.filterAll": "All Crops",
  "admin.colImage": "Leaf",
  "admin.colId": "Scan ID",
  "admin.colDate": "Timestamp",
  "admin.colFarmer": "Farmer / Handler",
  "admin.colCrop": "Crop",
  "admin.colCondition": "Condition",
  "admin.colConfidence": "Confidence",
  "admin.colVerifier": "Verifier Mode",
  "admin.colOod": "OOD Status",
  "admin.accessDenied": "Access Denied: Your account does not have campus administrator privileges.",
  "admin.returnScanner": "Return to Leaf Scanner",
  "admin.noRecords": "No diagnostic records match the search filter.",
  "admin.filterCrop": "Filter Crop",
  "admin.exportSuccess": "Telemetry CSV exported successfully.",

  // Strand-Style Diagnostic Command Center & Field Demo Tray (Ticket #25)
  "home.badge": "Quezon City University ⁝ Urban Farming Initiative",
  "home.headline": "The Foliar Diagnostic Layer for Urban Agriculture",
  "home.subheadline": "High-density foliar pathology diagnostics for urban crops. Powered by DINOv3 ViT-B deep vision representation with Sub-Center ArcMargin metric projection.",
  "home.ribbon.step1Title": "1. Optical Alignment",
  "home.ribbon.step1Desc": "Elliptical reticle framing a single leaf blade.",
  "home.ribbon.step2Title": "2. DINOv3 ViT-B Representation",
  "home.ribbon.step2Desc": "512x512 resolution with Sub-Center ArcMargin metric projection.",
  "home.ribbon.step3Title": "3. Phased IPM Remediation",
  "home.ribbon.step3Desc": "Tiered Cultural, Organic, and DA-registered Chemical controls.",
  "home.console.title": "Diagnostic Command Console",
  "home.console.subtitle": "Drag-and-drop foliar imagery or trigger live optical camera viewfinder.",
  "home.console.launchCamera": "Launch Camera Viewfinder",
  "home.console.uploadPhoto": "Upload Leaf Photo",
  "home.console.dropPrompt": "Drop leaf image here or click to browse",
  "home.console.dropHelp": "Automated 512x512 normalization & inference",
  "home.demo.title": "One-Click Field Leaf Demo Tray",
  "home.demo.subtitle": "Instant diagnostic demonstration with pre-packaged field specimens and telemetry.",
  "home.demo.loading": "Loading Field Specimen...",
  "home.demo.tomatoBacterial": "Tomato Bacterial Spot",
  "home.demo.tomatoBacterialDesc": "Solanum lycopersicum with halo lesions",
  "home.demo.tomatoSeptoria": "Tomato Septoria Leaf Spot",
  "home.demo.tomatoSeptoriaDesc": "Solanum lycopersicum with dark concentric rings",
  "home.demo.eggplantPhytophthora": "Eggplant Phytophthora Blight",
  "home.demo.eggplantPhytophthoraDesc": "Solanum melongena with water-soaked margins",
  "home.demo.run": "Instant Diagnose",
  "home.crops.title": "Supported Urban Crops",
  "home.crops.subtitle": "Hierarchical species gating guarantees 0% cross-species confusion between crops.",
  "home.telemetry.badge": "Telemetry & System Architecture",
  "home.telemetry.backboneTitle": "Vision Backbone",
  "home.telemetry.backboneVal": "DINOv3 ViT-B/16 @ 512px",
  "home.telemetry.lossTitle": "Metric Projection",
  "home.telemetry.lossVal": "Sub-Center ArcMargin (s=64, m=0.5)",
  "home.telemetry.cropsTitle": "Taxonomic Classes",
  "home.telemetry.cropsVal": "24 Pathological Classes Across 3 Crops",
  "home.telemetry.controlsTitle": "Remediation Framework",
  "home.telemetry.controlsVal": "Philippine DA-BAR IPM 3-Tier Protocol",
  "scan.demoBannerTitle": "Field Leaf Demo Session Loaded",
  "scan.demoBannerSubtitle": "Pre-packaged telemetry active. Click 'Reset Scan' or choose a different photo to run fresh inference.",
  "scan.demoBadge": "Demo Specimen",

  // Foliar Saliency Curtain & Activation Heatmap (Ticket #26)
  "saliency.title": "Foliar Saliency & Lesion Activation Map",
  "saliency.subtitle": "Interactive DINOv3 ViT-B attention projection highlighting symptomatic foliar regions.",
  "saliency.curtainSlider": "Foliar Saliency Curtain",
  "saliency.originalLeaf": "Original Leaf",
  "saliency.heatmapOverlay": "Saliency Activation",
  "saliency.opacityLabel": "Heatmap Opacity",
  "saliency.splitRatio": "Curtain Split Ratio",
  "saliency.dragHint": "Drag slider or use Arrow keys (5% steps) to compare raw blade and activation map",
  "saliency.legendTitle": "Botanical Activation Gradient",
  "saliency.legendHealthy": "<0.3 Baseline / Healthy",
  "saliency.legendEarly": "0.3–0.6 Chlorotic Halo",
  "saliency.legendNecrotic": ">0.6 Necrotic Core",
  "saliency.resetView": "Reset 50/50 View",
  "saliency.resolutionBadge": "512x512 Spatial Alignment",

  // ArcMargin Angular Separation Meter & Telemetry (Ticket #27)
  "telemetry.arcmarginTitle": "Sub-Center ArcMargin Angular Separation (Δθ)",
  "telemetry.arcmarginSubtitle": "Geodesic hypersphere distance between primary and secondary disease cluster centroids.",
  "telemetry.radians": "Radians",
  "telemetry.degrees": "Degrees",
  "telemetry.tierHigh": "High Separation",
  "telemetry.tierModerate": "Moderate Separation",
  "telemetry.tierBorderline": "Borderline Separation",
  "telemetry.descHigh": "Distinct pathological cluster (>0.25 rad). Clear diagnostic boundary.",
  "telemetry.descModerate": "Definite diagnosis with overlapping symptoms (0.15–0.25 rad).",
  "telemetry.descBorderline": "Close morphological lookalikes (<0.15 rad). Laboratory or microscopic confirmation advised.",
  "telemetry.formulaLabel": "Geodesic Metric: Δθ = arccos(cosine_sim)",
  "telemetry.hypersphereSpace": "Unit Hypersphere Projection",
  "telemetry.confidenceArc": "Angular Confidence Arc",
  "telemetry.differentialTitle": "Top-3 Differential Confidence Telemetry",
  "telemetry.differentialSubtitle": "Calibrated softmax comparison displaying binomial taxonomy and Tagalog vernacular names.",
  "telemetry.primaryCandidate": "Primary Diagnosis",
  "telemetry.differentialCandidate": "Differential Candidate",
  "telemetry.evaluatedCount": "candidates evaluated",
  "telemetry.selectToInspect": "Click a candidate to inspect remediation protocol",

  // Botanical Symptom Contrast Matrix (Ticket #27)
  "matrix.title": "Botanical Symptom Contrast Matrix",
  "matrix.subtitle": "Structured morphological comparison contrasting physical lesion traits across competing diagnoses.",
  "matrix.feature": "Physical Symptom",
  "matrix.spotDiameter": "Spot Diameter",
  "matrix.spotDiameterDesc": "Lesion diameter and geometric boundary shape",
  "matrix.chloroticHalo": "Chlorotic Halo",
  "matrix.chloroticHaloDesc": "Yellowish chlorotic boundary margin around necrotic center",
  "matrix.concentricRings": "Concentric Rings",
  "matrix.concentricRingsDesc": "Target-board or 'bullseye' concentric rings within lesions",
  "matrix.sporulation": "Sporulation / Spores",
  "matrix.sporulationDesc": "Visible fruiting bodies, fungal pycnidia, or bacterial ooze",
  "matrix.leafTexture": "Leaf Texture",
  "matrix.leafTextureDesc": "Lamina surface texture (water-soaked, leathery, raised, or papery)",

  // 100k-Lux Sunlight Contrast Mode & Dual-Mode Shell (Ticket #28)
  "sunlight.toggleLabel": "Toggle Sunlight Mode",
  "sunlight.enable": "Enable 100k-Lux Sunlight Mode",
  "sunlight.disable": "Disable Sunlight Mode",
  "sunlight.activeTitle": "100k-Lux Sunlight Contrast Mode Active",
  "sunlight.inactiveTitle": "Switch to 100k-Lux Sunlight Contrast Mode",
  "sunlight.shortLabel": "Sunlight",
  "sunlight.description": "High-contrast borders and surfaces for outdoor direct sunlight",
  "dock.shutter": "Camera Shutter",
  "dock.scan": "Scan Leaf",
  "dock.history": "History",
  "dock.guidelines": "Guidelines",
  "dock.desktopWorkstation": "Desktop Workstation",
  "dock.mobileSheetTitle": "Diagnostic Outcomes & IPM Guidance",
  "dock.viewOutcomes": "View Diagnostic Outcomes",
  "dock.closeSheet": "Close Outcomes Sheet",
};

/**
 * Filipino / Tagalog Dictionary (100% Key Parity with English)
 */
export const fil: Record<keyof typeof en, string> = {
  // Navigation copy
  "nav.home": "Tahanan",
  "nav.scan": "I-scan ang Dahon",
  "nav.history": "Kasaysayan",
  "nav.admin": "Tagapangasiwa",
  "nav.login": "Mag-sign In",
  "nav.logout": "Mag-sign Out",
  "nav.tagline": "Pagsusuri sa Sakit ng Halaman sa QCU",

  // Crop species
  "crop.auto": "Awtomatiko",
  "crop.tomato": "Kamatis (Tomato)",
  "crop.eggplant": "Talong (Eggplant)",
  "crop.okra": "Okra (Lady's Finger)",

  // Scan viewfinder copy & instructions
  "scan.title": "Pansuri ng Dahon ng Halaman",
  "scan.subtitle": "Suriin ang mga sakit sa dahon at pinsala ng peste sa pananim ng kampus na may tiyak na kumpiyansa ng Nangungunang 3.",
  "scan.cameraInstruction": "Itapat ang dahon sa loob ng frame at kumuha sa maayos na liwanag.",
  "scan.frameLeaf": "Itapat ang iisang dahon",
  "scan.avoidFruit": "Iwasang isama ang bunga, tangkay, at lupa sa likod",
  "scan.lighting": "Siguraduhing maliwanag at pantay ang natural na sikat ng araw",
  "scan.shutter": "Kumuha ng Larawan",
  "scan.upload": "Mag-upload mula sa Gallery",

  // Photography guidelines
  "guidelines.title": "Gabay sa Pagkuha ng Larawan para sa Tumpak na Pagsusuri",
  "guidelines.centering": "Igitna ang pangunahing bahaging may sakit o pinsala sa loob ng bilog na reticle.",
  "guidelines.lighting": "Iwasan ang labis na nakasisilaw na araw o madilim na anino; gumamit ng banayad na liwanag kung maaari.",
  "guidelines.distance": "Hawakan ang camera nang 10–20 cm ang layo upang sakupin ng dahon ang di-baba sa 60% ng frame.",
  "guidelines.singleLeaf": "Kumuha lamang ng iisang dahon. Iwasan ang maraming dahon, buong halaman, o daliri.",
  "guidelines.singleLeafTitle": "Iisang Dahon Lamang (Ihiwalay ang Lupa at Halaman)",
  "guidelines.singleLeafDesc": "Ihiwalay ang iisang dahon sa reticle. Iwasang isama ang maraming dahon, buong halaman, lupa sa likod, o mga daliri.",
  "guidelines.avoidOrgansTitle": "Iwasan ang Bunga at Bulaklak (Dahon Lamang)",
  "guidelines.avoidOrgansDesc": "Tumutok lamang sa dahon. Ang mga bunga, bulaklak, tangkay, at supot ng binhi ay magdudulot ng Out-of-Distribution (OOD) rejection.",
  "guidelines.lightingDistanceTitle": "Natural na Liwanag sa Bukid at Distansya (15–30 cm)",
  "guidelines.lightingDistanceDesc": "Hawakan ang camera sa layong 15–30 cm sa ilalim ng maliwanag at banayad na liwanag. Iwasan ang madilim na anino o matinding silaw ng araw.",

  // Viewfinder reticle prompts
  "reticle.alignPrompt": "Igitna ang dahon sa target zone",
  "reticle.scanning": "Aktibo ang gabay sa optikal",

  // Out-of-Distribution & error handling
  "ood.title": "Hindi Makilalang Dahon / Pinapayuhan ang Muling Pagkuha",
  "ood.subtitle": "Ang larawan ay hindi tumutugma sa target na dahon o mas mababa sa pamantayan ng kumpiyansa.",
  "ood.reason": "Maaaring malabo ang kuha, malayo sa paksa, nagpapakita ng bunga/tangkay sa halip na dahon, o nahaharangan.",
  "ood.recapture": "Kumuha Muli ng Larawan",
  "ood.tips": "Igitna ang iisang dahon ng Kamatis, Talong, o Okra sa malinaw na natural na liwanag.",
  "ood.checklistTitle": "Listahan ng Wastong Pagkuha",
  "ood.checkSingleLeaf": "Iisang dahon na nakagitna sa loob ng elliptical reticle",
  "ood.checkNoFruit": "Walang kasamang bunga, bulaklak, tangkay, o lupa",
  "ood.checkLighting": "Natural na liwanag sa labas nang walang matinding silaw o anino",
  "ood.checkDistance": "Tamang layo ng camera (15–30 cm) na may malinaw na tutok sa sira",
  "ood.closeDialog": "Isara at Suriin",

  // Phased IPM Remediation headers & status
  "ipm.sanitationTitle": "Kasanayan sa Kalinisan at Pag-aalaga (Agarang Hakbang)",
  "ipm.organicTitle": "Organiko at Biyolohikal na Lunas (Katamtamang Pangangailangan)",
  "ipm.chemicalTitle": "Mga Rehistradong Kemikal ng Kagawaran ng Pagsasaka (Kontroladong Paggamit)",
  "ipm.urgencyImmediate": "Kinakailangan ng Agarang Aksyon",
  "ipm.urgencyMedium": "Pang-iwas / Katamtamang Pangangailangan",
  "ipm.urgencyControlled": "Kontrolado / Huling Paraan",

  // Prescription Card modal copy
  "rx.title": "Reseta ng Pagsusuri sa Dahon ng CropLens",
  "rx.subtitle": "Opisyal na Buod ng Pagsusuri sa Bukid at Plano ng Aksyon ng QCU Urban Farming",
  "rx.printButton": "I-print / I-save bilang PDF",
  "rx.confidenceScore": "Kumpiyansa sa Pagsusuri",
  "rx.modelVerifier": "Paliwanag ng Pagsusuri sa Cloud",
  "rx.notes": "Mga Tala sa Bukid at Pagpapatunay ng Agronomo",

  // Botanical condition vernacular titles (Tagalog vernacular)
  "condition.Aphids": "Halamanong Kuto / Aphids ng Talong",
  "condition.Cercospora Leaf Spot": "Batik sa Dahon ng Talong (Cercospora)",
  "condition.Flea Beetles": "Luksong Hanip / Flea Beetle ng Talong",
  "condition.Fresh Eggplant Leaf": "Malusog na Dahon ng Talong (Healthy)",
  "condition.Leaf Wilt": "Lanta ng Dahon / Bacterial Wilt ng Talong",
  "condition.Phytophthora Blight": "Blight ng Talong (Phytophthora)",
  "condition.Powdery Mildew": "Puting Amag sa Dahon ng Talong (Powdery Mildew)",
  "condition.Tobacco Mosaic Virus": "Mosaikong Sakit ng Talong (TMV)",
  "condition.Alternaria Leaf Spot": "Alternaria Batik sa Okra",
  "condition.Downy Mildew": "Kuping Amag / Downy Mildew sa Okra",
  "condition.Healthy": "Malusog na Dahon (Healthy)",
  "condition.Leaf Curly Virus": "Kulot sa Okra / Okra Leaf Curl Virus",
  "condition.Phyllosticta Leaf Spot": "Phyllosticta Batik ng Okra",
  "condition.Bacterial Spot": "Bakteryal na Batik / Patse ng Kamatis",
  "condition.Early Blight": "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
  "condition.Late Blight": "Huling Salot / Late Blight ng Kamatis (Phytophthora infestans)",
  "condition.Leaf Mold": "Amag sa Dahon ng Kamatis (Passalora fulva)",
  "condition.Mosaic Virus": "Mosaikong Sakit ng Kamatis (ToMV)",
  "condition.Septoria Leaf Spot": "Septoria Batik sa Dahon ng Kamatis",
  "condition.Spider Mites": "Gagamba-gagambahan / Spider Mites ng Kamatis",
  "condition.Target Spot": "Target Spot ng Kamatis (Corynespora)",
  "condition.Yellow Leaf Curl Virus": "Dilaw na Kulot ng Kamatis (TYLCV)",
  "condition.Out of Distribution / Non-Target Foliage": "Hindi Makilalang Dahon o Bagay",

  // Normalized snake_case botanical keys
  "condition.aphids": "Halamanong Kuto / Aphids ng Talong",
  "condition.cercospora_leaf_spot": "Batik sa Dahon ng Talong (Cercospora)",
  "condition.flea_beetles": "Luksong Hanip / Flea Beetle ng Talong",
  "condition.fresh_eggplant_leaf": "Malusog na Dahon ng Talong (Healthy)",
  "condition.leaf_wilt": "Lanta ng Dahon / Bacterial Wilt ng Talong",
  "condition.phytophthora_blight": "Blight ng Talong (Phytophthora)",
  "condition.powdery_mildew": "Puting Amag sa Dahon ng Talong (Powdery Mildew)",
  "condition.tobacco_mosaic_virus": "Mosaikong Sakit ng Talong (TMV)",
  "condition.alternaria_leaf_spot": "Alternaria Batik sa Okra",
  "condition.downy_mildew": "Kuping Amag / Downy Mildew sa Okra",
  "condition.healthy": "Malusog na Dahon (Healthy)",
  "condition.leaf_curly_virus": "Kulot sa Okra / Okra Leaf Curl Virus",
  "condition.phyllosticta_leaf_spot": "Phyllosticta Batik ng Okra",
  "condition.bacterial_spot": "Bakteryal na Batik / Patse ng Kamatis",
  "condition.early_blight": "Maagang Salot / Early Blight ng Kamatis (Alternaria)",
  "condition.late_blight": "Huling Salot / Late Blight ng Kamatis (Phytophthora infestans)",
  "condition.leaf_mold": "Amag sa Dahon ng Kamatis (Passalora fulva)",
  "condition.mosaic_virus": "Mosaikong Sakit ng Kamatis (ToMV)",
  "condition.septoria_leaf_spot": "Septoria Batik sa Dahon ng Kamatis",
  "condition.spider_mites": "Gagamba-gagambahan / Spider Mites ng Kamatis",
  "condition.target_spot": "Target Spot ng Kamatis (Corynespora)",
  "condition.yellow_leaf_curl_virus": "Dilaw na Kulot ng Kamatis (TYLCV)",
  "condition.ood": "Hindi Makilalang Dahon o Bagay",

  // Common UI labels
  "common.language": "Wika",
  "common.english": "Ingles",
  "common.filipino": "Filipino",
  "common.loading": "Naglo-load...",
  "common.analyzing": "Sinusuri ang dahon...",
  "common.retry": "Subukan Muli ang Pagsusuri",
  "common.close": "Isara",
  "common.cancel": "Kanselahin",
  "common.offline": "Offline - Naka-pila nang lokal",
  "common.online": "Online",

  // Kasaysayan (History page)
  "history.title": "Kasaysayan ng Pagsusuri",
  "history.subtitle": "Suriin ang mga nakaraang pagsusuri ng dahon, alternatibong diagnosis, at gabay sa paggamot.",
  "history.filterCrop": "Salain ang Pananim",
  "history.allCrops": "Lahat ng Pananim",
  "history.allCropsSub": "Lahat ng Plot sa Kampus",
  "history.tomato": "Kamatis (Tomato)",
  "history.tomatoSub": "Solanum lycopersicum",
  "history.eggplant": "Talong (Eggplant)",
  "history.eggplantSub": "Solanum melongena",
  "history.okra": "Okra (Lady's Finger)",
  "history.okraSub": "Abelmoschus esculentus",
  "history.emptyTitle": "Walang Nahanap na Scan",
  "history.emptyDesc": "Wala ka pang na-scan na dahon. Pindutin sa ibaba upang simulan ang iyong unang pagsusuri.",
  "history.emptyFiltered": "Walang nahanap na tala ng pagsusuri para sa napiling pananim.",
  "history.newScan": "Bagong Scan",
  "history.inspect": "Suriin ang Tala ng Pagsusuri",
  "history.details": "Detalye",
  "history.delete": "Burahin ang Scan",
  "history.deleteConfirm": "Sigurado ka bang nais mong burahin ang talang ito ng pagsusuri? Ang nauugnay na larawan ay aalisin din.",
  "history.loading": "Kinukuha ang mga tala ng pagsusuri...",
  "history.cloudVerified": "Beripikado sa Cloud",
  "history.edgeResolved": "Sa-Device na SqueezeNet",
  "history.zoomImage": "Palakihin ang Larawan ng Dahon",
  "history.zoomIn": "Palakihin 2x",
  "history.zoomOut": "Ibalik 1x",
  "history.highResPreview": "Mataas na Kalidad ng Pagsusuri ng Dahon",
  "history.confidenceMeter": "Sukat ng Kumpiyansa",
  "history.verifierRationale": "Paliwanag ng Cloud Verifier",
  "history.phasedIpmSummary": "Protokol ng Phased IPM Remediation",
  "history.noRationale": "Nalutas ng lokal na modelo ang diagnosis na may mataas na margin; hindi kinailangan ang cloud escalation.",
  "history.recordsCount": "mga pagsusuri sa kampus",

  // Tagapangasiwa (Admin portal)
  "admin.badge": "Tagapangasiwa ng Kampus",
  "admin.title": "Telemetriya ng Pagsusuri sa QCU Urban Farming",
  "admin.subtitle": "Real-time na pagsubaybay sa sakit ng halaman sa mga taniman ng kampus.",
  "admin.exportCsv": "I-export ang CSV (RFC 4180)",
  "admin.exporting": "Iniluluwas...",
  "admin.openScanner": "Buksan ang Scanner",
  "admin.tabOverview": "Pangkalahatan",
  "admin.tabDistribution": "Distribusyon ng Sakit",
  "admin.tabRecords": "Talaan ng Pagsusuri",
  "admin.totalScans": "Kabuuan ng mga Scan",
  "admin.totalScansDesc": "Naproseso sa mga taniman ng Kamatis, Talong, at Okra",
  "admin.verifierEscalation": "Bilis ng Pag-akyat sa Verifier",
  "admin.verifierEscalationDesc": "Mga scan na naberipika ng sekundaryang modelo sa cloud",
  "admin.outbreakAlerts": "Alerto ng Pagsiklab ng Sakit",
  "admin.outbreakAlertsDesc": "Mga aktibong babala ng malubhang sakit sa kampus",
  "admin.avgLatency": "Karaniwang Tagal",
  "admin.avgLatencyDesc": "Bilis ng pag-uuri ng dahon mula dulo hanggang dulo",
  "admin.urbanFarmers": "Mga Magsasaka sa Lungsod",
  "admin.urbanFarmersDesc": "Mga aktibong mag-aaral at komunidad sa pagsasaka",
  "admin.accounts": "Kabuuan ng mga Account",
  "admin.accountsDesc": "Mga nakatalang mananaliksik at tagapamahala sa kampus",
  "admin.cropSpeciesDistribution": "Mga Scan Ayon sa Uri ng Pananim",
  "admin.cropSpeciesDesc": "Dami ng pagsusuri ng dahon sa bawat target na pananim.",
  "admin.prevalentConditions": "Mga Karaniwang Sakit sa Dahon",
  "admin.prevalentConditionsDesc": "Mga pinakamadalas makitang fungal, bakteryal, at peste.",
  "admin.recordsTitle": "Campus Diagnostic Records",
  "admin.recordsDesc": "Kumpletong talaan ng mga pagsusuri ng dahon sa kampus na may pagsasala.",
  "admin.searchPlaceholder": "Salain ayon sa sakit, pananim, o magsasaka...",
  "admin.filterAll": "Lahat ng Pananim",
  "admin.colImage": "Dahon",
  "admin.colId": "ID ng Scan",
  "admin.colDate": "Petsa at Oras",
  "admin.colFarmer": "Magsasaka / Handler",
  "admin.colCrop": "Pananim",
  "admin.colCondition": "Kondisyon",
  "admin.colConfidence": "Kumpiyansa",
  "admin.colVerifier": "Paraan ng Verifier",
  "admin.colOod": "Katayuan ng OOD",
  "admin.accessDenied": "Hindi Pinahintulutan: Ang iyong account ay walang pribilehiyo ng tagapangasiwa ng kampus.",
  "admin.returnScanner": "Bumalik sa Pansuri ng Dahon",
  "admin.noRecords": "Walang nahanap na tala na tumutugma sa pagsasala.",
  "admin.filterCrop": "Salain ang Pananim",
  "admin.exportSuccess": "Matagumpay na na-export ang Telemetry CSV.",

  // Strand-Style Diagnostic Command Center & Field Demo Tray (Ticket #25)
  "home.badge": "Pamantasan ng Lungsod Quezon ⁝ Inisyatiba sa Pagsasaka sa Lungsod",
  "home.headline": "Ang Antas ng Pagsusuri sa Dahon para sa Pagsasaka sa Lungsod",
  "home.subheadline": "Mataas na densidad na pagsusuri sa sakit ng dahon para sa pananim sa lungsod. Pinapagana ng DINOv3 ViT-B deep vision representation at Sub-Center ArcMargin metric projection.",
  "home.ribbon.step1Title": "1. Pag-aakma ng Paningin",
  "home.ribbon.step1Desc": "Elliptical reticle na nagkukulong sa iisang dahon.",
  "home.ribbon.step2Title": "2. Representasyon ng DINOv3 ViT-B",
  "home.ribbon.step2Desc": "512x512 resolusyon na may proyeksiyong metriko ng Sub-Center ArcMargin.",
  "home.ribbon.step3Title": "3. Yugto-yugtong Lunas ng IPM",
  "home.ribbon.step3Desc": "Naka-antas na Kultural, Organiko, at DA-rehistradong Kemikal na pangkontrol.",
  "home.console.title": "Command Console ng Pagsusuri",
  "home.console.subtitle": "I-drag at i-drop ang larawan ng dahon o buksan ang live camera viewfinder.",
  "home.console.launchCamera": "Buksan ang Viewfinder ng Camera",
  "home.console.uploadPhoto": "Mag-upload ng Larawan ng Dahon",
  "home.console.dropPrompt": "I-drop ang larawan ng dahon dito o pumili ng file",
  "home.console.dropHelp": "Awtomatikong normalisasyon at pagsusuri sa 512x512",
  "home.demo.title": "Isang-Pindot na Demo Tray ng Dahon",
  "home.demo.subtitle": "Mabilisang pagsusuri gamit ang mga nakahandang halimbawa mula sa bukid at telemetry.",
  "home.demo.loading": "Kinakarga ang Halimbawang Dahon...",
  "home.demo.tomatoBacterial": "Bakteryal na Batik ng Kamatis",
  "home.demo.tomatoBacterialDesc": "Kamatis (Solanum lycopersicum) na may mga sugat na may halo",
  "home.demo.tomatoSeptoria": "Septoria Batik ng Kamatis",
  "home.demo.tomatoSeptoriaDesc": "Kamatis (Solanum lycopersicum) na may maiitim na bilog",
  "home.demo.eggplantPhytophthora": "Phytophthora Blight ng Talong",
  "home.demo.eggplantPhytophthoraDesc": "Talong (Solanum melongena) na may basang gilid",
  "home.demo.run": "Agarang Pagsusuri",
  "home.crops.title": "Mga Suportadong Pananim sa Lungsod",
  "home.crops.subtitle": "Tinitiyak ng taxonomic species gating ang 0% pagkalito sa pagitan ng mga pananim.",
  "home.telemetry.badge": "Telemetry at Arkitektura ng Sistema",
  "home.telemetry.backboneTitle": "Pangunahing Vision Backbone",
  "home.telemetry.backboneVal": "DINOv3 ViT-B/16 @ 512px (CPU/Edge)",
  "home.telemetry.lossTitle": "Metrikong Proyeksyon",
  "home.telemetry.lossVal": "Pormulang Sub-Center ArcMargin (s=64, m=0.5)",
  "home.telemetry.cropsTitle": "Mga Klase ng Patolohiya",
  "home.telemetry.cropsVal": "24 na Klase ng Sakit sa 3 Pananim",
  "home.telemetry.controlsTitle": "Balangkas ng Remediation",
  "home.telemetry.controlsVal": "Protokol ng Philippine DA-BAR IPM 3-Antas",
  "scan.demoBannerTitle": "Nakahandang Demo Session ng Dahon",
  "scan.demoBannerSubtitle": "Aktibo ang pre-packaged telemetry. Pindutin ang 'Reset' o pumili ng ibang larawan para sa bagong pagsusuri.",
  "scan.demoBadge": "Halimbawang Demo",

  // Foliar Saliency Curtain & Activation Heatmap (Ticket #26)
  "saliency.title": "Mapa ng Saliency at Pag-aktibo ng Pinsala sa Dahon",
  "saliency.subtitle": "Interaktibong projection ng atensyon ng DINOv3 ViT-B na nagpapakita ng may sakit na bahagi.",
  "saliency.curtainSlider": "Kurtina ng Saliency sa Dahon",
  "saliency.originalLeaf": "Orihinal na Dahon",
  "saliency.heatmapOverlay": "Pag-aktibo ng Saliency",
  "saliency.opacityLabel": "Kalabuan ng Heatmap",
  "saliency.splitRatio": "Hati ng Kurtina",
  "saliency.dragHint": "I-drag ang slider o gumamit ng Arrow keys (5% bawat hakbang) upang ihambing ang dahon",
  "saliency.legendTitle": "Antas ng Pag-aktibo sa Dahon",
  "saliency.legendHealthy": "<0.3 Malusog / Karaniwan",
  "saliency.legendEarly": "0.3–0.6 Dilaw na Gilid (Halo)",
  "saliency.legendNecrotic": ">0.6 Patay na Bahagi (Necrotic)",
  "saliency.resetView": "Ibalik sa 50/50 Hati",
  "saliency.resolutionBadge": "512x512 Pagkakatugma ng Espasyo",

  // ArcMargin Angular Separation Meter & Telemetry (Ticket #27)
  "telemetry.arcmarginTitle": "Anggular na Pagkahiwalay ng ArcMargin (Δθ)",
  "telemetry.arcmarginSubtitle": "Agwat ng geodesic sa hypersphere sa pagitan ng pangunahin at pangalawang kumpol ng sakit.",
  "telemetry.radians": "Yunit ng Radians",
  "telemetry.degrees": "Digri (°)",
  "telemetry.tierHigh": "Mataas na Pagkahiwalay",
  "telemetry.tierModerate": "Katamtamang Pagkahiwalay",
  "telemetry.tierBorderline": "Alanganing Pagkahiwalay",
  "telemetry.descHigh": "Malinaw na hiwalay na kumpol ng sakit (>0.25 rad). Tiyak ang hangganan ng diagnosis.",
  "telemetry.descModerate": "Tiyak na pagsusuri ngunit may magkakatulad na sintomas (0.15–0.25 rad).",
  "telemetry.descBorderline": "Masyadong magkamukha (<0.15 rad). Ipinapayo ang kumpirmasyon sa laboratoryo o mikroskopyo.",
  "telemetry.formulaLabel": "Pormula ng Geodesic: Δθ = arccos(cosine_sim)",
  "telemetry.hypersphereSpace": "Proyeksyon sa Unit Hypersphere",
  "telemetry.confidenceArc": "Arc ng Kumpiyansang Anggular",
  "telemetry.differentialTitle": "Telemetry ng Kumpiyansa ng Nangungunang 3",
  "telemetry.differentialSubtitle": "Naka-calibrate na softmax na nagpapakita ng siyentipikong binomial at pangalang Tagalog.",
  "telemetry.primaryCandidate": "Pangunahing Pagsusuri",
  "telemetry.differentialCandidate": "Kandidatong Pagkakaiba",
  "telemetry.evaluatedCount": "kandidatong sinuri",
  "telemetry.selectToInspect": "Pindutin ang kandidato upang suriin ang gabay sa remediation",

  // Botanical Symptom Contrast Matrix (Ticket #27)
  "matrix.title": "Talahanayan ng Pagkukumpara ng mga Sintomas",
  "matrix.subtitle": "Paghahambing ng mga pisikal na katangian ng sugat sa mga pinagpipiliang pagsusuri.",
  "matrix.feature": "Pisikal na Sintomas",
  "matrix.spotDiameter": "Laki ng Batik",
  "matrix.spotDiameterDesc": "Laki ng sugat at hugis ng hangganan",
  "matrix.chloroticHalo": "Dilaw na Gilid (Halo)",
  "matrix.chloroticHaloDesc": "Naninilaw na gilid sa paligid ng patay na tissue",
  "matrix.concentricRings": "Pabilog na Guhit",
  "matrix.concentricRingsDesc": "Pabilog na anyong target o 'bullseye' sa loob ng sugat",
  "matrix.sporulation": "Paglikha ng Spores / Amag",
  "matrix.sporulationDesc": "Nakikitang amag, fungal pycnidia, o katas ng bakterya",
  "matrix.leafTexture": "Tekstura ng Dahon",
  "matrix.leafTextureDesc": "Hitsura at pakiramdam ng dahon (basa, makunat, umbok, o parang papel)",

  // 100k-Lux Sunlight Contrast Mode & Dual-Mode Shell (Ticket #28)
  "sunlight.toggleLabel": "I-toggle ang Sunlight Mode",
  "sunlight.enable": "Paganahin ang 100k-Lux Mode ng Araw",
  "sunlight.disable": "I-disable ang Sunlight Mode",
  "sunlight.activeTitle": "Aktibo ang 100k-Lux Mode ng Araw",
  "sunlight.inactiveTitle": "Lumipat sa 100k-Lux Mode ng Araw",
  "sunlight.shortLabel": "Sikat ng Araw",
  "sunlight.description": "Mataas na contrast na gilid at background para sa sikat ng araw",
  "dock.shutter": "Kumuha ng Larawan",
  "dock.scan": "I-scan ang Dahon",
  "dock.history": "Kasaysayan",
  "dock.guidelines": "Gabay sa Pagkuha",
  "dock.desktopWorkstation": "Istasyon ng Trabaho sa Desktop",
  "dock.mobileSheetTitle": "Mga Resulta ng Pagsusuri at Gabay sa IPM",
  "dock.viewOutcomes": "Tingnan ang Resulta ng Pagsusuri",
  "dock.closeSheet": "Isara ang Sheet ng Resulta",
};

export type TranslationKey = keyof typeof en;

export const dictionaries: Record<Language, Record<TranslationKey, string>> = {
  en,
  fil,
};

/**
 * Pure translation lookup with automatic fallback to English and key name.
 */
export function translate(
  key: TranslationKey | string,
  lang: Language = "en",
  fallback?: string
): string {
  const dict = dictionaries[lang] || dictionaries.en;
  if (key in dict) {
    return (dict as any)[key];
  }
  if (key in dictionaries.en) {
    return (dictionaries.en as any)[key];
  }
  return fallback ?? key;
}

/**
 * Retrieve botanical vernacular title based on condition name and selected language.
 * Always preserves scientific taxonomy while presenting Tagalog or English vernacular.
 */
export function getVernacularTitle(condition: string, lang: Language = "fil"): string {
  // Direct dictionary lookup first
  const conditionKey = `condition.${condition}`;
  if (conditionKey in dictionaries[lang]) {
    return translate(conditionKey, lang);
  }

  // Fallback to BOTANICAL_TAXONOMY
  const taxon = BOTANICAL_TAXONOMY[condition];
  if (taxon) {
    return lang === "fil" ? taxon.tagalogVernacular : taxon.englishTitle;
  }

  return condition;
}

/**
 * Retrieve scientific binomial taxon name for a recognized condition.
 */
export function getScientificName(condition: string): string {
  const taxon = BOTANICAL_TAXONOMY[condition];
  return taxon?.scientificName || "Taxon unverified";
}
