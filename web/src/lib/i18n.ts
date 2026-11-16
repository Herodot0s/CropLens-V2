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
    tagalogVernacular: "Aphids sa Talong (Kuto sa Halaman)",
  },
  "Cercospora Leaf Spot": {
    condition: "Cercospora Leaf Spot",
    crop: "Eggplant",
    scientificName: "Cercospora melongenae Welles",
    englishTitle: "Cercospora Leaf Spot",
    tagalogVernacular: "Cercospora Leaf Spot sa Talong (Batik sa Dahon)",
  },
  "Flea Beetles": {
    condition: "Flea Beetles",
    crop: "Eggplant",
    scientificName: "Phyllotreta striolata Fabricius",
    englishTitle: "Flea Beetles",
    tagalogVernacular: "Flea Beetles sa Talong (Butas-butas na Dahon)",
  },
  "Fresh Eggplant Leaf": {
    condition: "Fresh Eggplant Leaf",
    crop: "Eggplant",
    scientificName: "Solanum melongena L. (Healthy)",
    englishTitle: "Fresh Eggplant Leaf (Healthy)",
    tagalogVernacular: "Healthy na Dahon ng Talong",
  },
  "Leaf Wilt": {
    condition: "Leaf Wilt",
    crop: "Eggplant",
    scientificName: "Ralstonia solanacearum",
    englishTitle: "Bacterial Leaf Wilt",
    tagalogVernacular: "Bacterial Wilt sa Talong (Pagkalanta ng Dahon)",
  },
  "Phytophthora Blight": {
    condition: "Phytophthora Blight",
    crop: "Eggplant",
    scientificName: "Phytophthora capsici Leonian",
    englishTitle: "Phytophthora Blight",
    tagalogVernacular: "Phytophthora Blight sa Talong",
  },
  "Powdery Mildew": {
    condition: "Powdery Mildew",
    crop: "Eggplant",
    scientificName: "Leveillula taurica",
    englishTitle: "Powdery Mildew",
    tagalogVernacular: "Powdery Mildew sa Talong (Puting Amag)",
  },
  "Tobacco Mosaic Virus": {
    condition: "Tobacco Mosaic Virus",
    crop: "Eggplant",
    scientificName: "Tobacco mosaic virus (TMV)",
    englishTitle: "Tobacco Mosaic Virus (TMV)",
    tagalogVernacular: "Tobacco Mosaic Virus sa Talong (TMV)",
  },

  // Okra (Abelmoschus esculentus)
  "Alternaria Leaf Spot": {
    condition: "Alternaria Leaf Spot",
    crop: "Okra",
    scientificName: "Alternaria alternata (Fr.) Keissl.",
    englishTitle: "Alternaria Leaf Spot",
    tagalogVernacular: "Alternaria Leaf Spot sa Okra",
  },
  "Downy Mildew": {
    condition: "Downy Mildew",
    crop: "Okra",
    scientificName: "Pseudoperonospora cubensis",
    englishTitle: "Downy Mildew",
    tagalogVernacular: "Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)",
  },
  "Healthy": {
    condition: "Healthy",
    crop: "Okra",
    scientificName: "Abelmoschus esculentus (Healthy)",
    englishTitle: "Fresh Healthy Leaf",
    tagalogVernacular: "Healthy na Dahon (Walang Sakit)",
  },
  "Leaf Curly Virus": {
    condition: "Leaf Curly Virus",
    crop: "Okra",
    scientificName: "Okra leaf curl virus (OLCV)",
    englishTitle: "Okra Leaf Curl Virus",
    tagalogVernacular: "Leaf Curl Virus sa Okra (Kulot na Dahon)",
  },
  "Phyllosticta Leaf Spot": {
    condition: "Phyllosticta Leaf Spot",
    crop: "Okra",
    scientificName: "Phyllosticta hibiscina Ellis & Everh.",
    englishTitle: "Phyllosticta Leaf Spot",
    tagalogVernacular: "Phyllosticta Leaf Spot sa Okra",
  },

  // Tomato (Kamatis - Solanum lycopersicum)
  "Bacterial Spot": {
    condition: "Bacterial Spot",
    crop: "Tomato",
    scientificName: "Xanthomonas perforans Jones et al.",
    englishTitle: "Bacterial Leaf Spot",
    tagalogVernacular: "Bacterial Spot sa Kamatis",
  },
  "Early Blight": {
    condition: "Early Blight",
    crop: "Tomato",
    scientificName: "Alternaria solani Sorauer",
    englishTitle: "Early Blight",
    tagalogVernacular: "Early Blight sa Kamatis",
  },
  "Late Blight": {
    condition: "Late Blight",
    crop: "Tomato",
    scientificName: "Phytophthora infestans (Mont.) de Bary",
    englishTitle: "Late Blight",
    tagalogVernacular: "Late Blight sa Kamatis",
  },
  "Leaf Mold": {
    condition: "Leaf Mold",
    crop: "Tomato",
    scientificName: "Passalora fulva (Cooke) U. Braun",
    englishTitle: "Leaf Mold",
    tagalogVernacular: "Leaf Mold sa Kamatis (Amag sa Dahon)",
  },
  "Mosaic Virus": {
    condition: "Mosaic Virus",
    crop: "Tomato",
    scientificName: "Tomato mosaic virus (ToMV)",
    englishTitle: "Tomato Mosaic Virus (ToMV)",
    tagalogVernacular: "Tomato Mosaic Virus sa Kamatis (ToMV)",
  },
  "Septoria Leaf Spot": {
    condition: "Septoria Leaf Spot",
    crop: "Tomato",
    scientificName: "Septoria lycopersici Speg.",
    englishTitle: "Septoria Leaf Spot",
    tagalogVernacular: "Septoria Leaf Spot sa Kamatis",
  },
  "Spider Mites": {
    condition: "Spider Mites",
    crop: "Tomato",
    scientificName: "Tetranychus urticae Koch",
    englishTitle: "Two-Spotted Spider Mites",
    tagalogVernacular: "Spider Mites sa Kamatis",
  },
  "Target Spot": {
    condition: "Target Spot",
    crop: "Tomato",
    scientificName: "Corynespora cassiicola (Berk. & M.A. Curtis) C.T. Wei",
    englishTitle: "Target Spot",
    tagalogVernacular: "Target Spot sa Kamatis",
  },
  "Yellow Leaf Curl Virus": {
    condition: "Yellow Leaf Curl Virus",
    crop: "Tomato",
    scientificName: "Tomato yellow leaf curl virus (TYLCV)",
    englishTitle: "Yellow Leaf Curl Virus (TYLCV)",
    tagalogVernacular: "Yellow Leaf Curl Virus sa Kamatis (TYLCV / Kulot)",
  },

  // Out of Distribution / Non-Target Foliage
  "Out of Distribution / Non-Target Foliage": {
    condition: "Out of Distribution / Non-Target Foliage",
    crop: "Unknown",
    scientificName: "Non-target specimen / Unrecognized foliage",
    englishTitle: "Unrecognized Foliage / Out of Distribution",
    tagalogVernacular: "Hindi Ma-recognize na Dahon o Bagay",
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
  "nav.classes": "Classes",
  "nav.soon": "Soon",
  "nav.scanCta": "SCAN",

  // Crop species
  "crop.auto": "Auto-Detect",
  "crop.tomato": "Tomato (Kamatis)",
  "crop.eggplant": "Eggplant (Talong)",
  "crop.okra": "Okra (Lady's Finger)",
  "crop.selectPrompt": "Please select a target crop above (Tomato, Eggplant, or Okra) to begin foliar inspection.",
  "crop.step2Prompt": "Select Tomato, Eggplant, or Okra in Step 1 first to enable camera capture and leaf photo upload.",

  // Scan viewfinder copy & instructions
  "scan.title": "Foliar Leaf Scanner",
  "scan.subtitle": "Diagnose foliar diseases and pest damage in campus crops with calibrated confidence and actionable Philippine IPM remediation.",
  "scan.cameraInstruction": "Align the leaf blade within the frame and capture in good lighting.",
  "scan.frameLeaf": "Frame single leaf blade",
  "scan.avoidFruit": "Exclude fruit, stems, and background soil",
  "scan.lighting": "Ensure bright, even natural daylight",
  "scan.shutter": "Snap Photo",
  "scan.upload": "Upload from Gallery",
  "scan.subnavTriage": "Foliar Triage",
  "scan.subnavDifferential": "Differential Diagnosis",
  "scan.subnavRemediation": "IPM Remediation",
  "scan.subnavGuide": "Field Guide",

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

  // Crop Mismatch Alert copy
  "mismatch.title": "Crop Mismatch Detected",
  "mismatch.subtitle": "The photographed leaf does not match the target crop selected in Step 1.",
  "mismatch.explanationTemplate": "You selected {selectedCrop\u007D, but this leaf appears to be {detectedCrop\u007D.",
  "mismatch.switchButtonTemplate": "Switch to {detectedCrop\u007D & Diagnose",
  "mismatch.retake": "Retake Photo",
  "mismatch.advice": "To prevent misdiagnosis, switch to the detected crop or retake a photo of the intended plant.",

  // Phased IPM Remediation headers & status
  "ipm.heading": "Suggested IPM Actions",
  "ipm.ladderInstruction": "Start with Step 1; move to the next step only if symptoms keep spreading.",
  "ipm.disclaimer": "CropLens is decision support, not a guaranteed diagnosis or cure.",
  "ipm.healthyBanner": "No disease detected — keep routine monitoring",
  "ipm.chemicalWithheldHealthy": "No chemical needed — keep routine monitoring and preventive upkeep.",
  "ipm.chemicalWithheldLowConfidence": "Chemical suggestions are withheld because confidence is low — retake the photo in better light or consult your municipal agriculturist before any chemical.",
  "ipm.sanitationTitle": "Cultural & Sanitation Practice",
  "ipm.organicTitle": "Organic & Biological Options",
  "ipm.chemicalTitle": "Chemical Controls (Last Resort)",
  "ipm.urgencyImmediate": "Step 1 · Cultural",
  "ipm.urgencyMedium": "Step 2 · Organic",
  "ipm.urgencyControlled": "Step 3 · Chemical (last resort)",
  "ipm.prioritisedTier": "Prioritised Tier",
  "ipm.chemicalBadge": "Check FPA Registration • Last Resort",
  "ipm.safetyCautionLabel": "Safety Caution",
  "ipm.ppeCaution": "Personal Protective Equipment (PPE) required per FPA safety guidelines.",
  "ipm.chemicalEscalation": "Confirm with your municipal agriculturist or DA Regional Field Office and check the product\u0027s FPA registration before use.",

  // Diagnostic Summary Card modal copy
  "rx.title": "Diagnostic Summary Card",
  "rx.subtitle": "Official QCU Urban Farming Field Diagnostic Summary & Action Plan",
  "rx.printButton": "Print / Save PDF Summary",
  "rx.confidenceScore": "Diagnostic Confidence",
  "rx.mostLikelyCondition": "Most Likely Condition",
  "rx.primaryDiagnosis": "Primary Diagnosis",
  "rx.confidenceBandHigh": "High Confidence",
  "rx.confidenceBandModerate": "Moderate Confidence",
  "rx.confidenceBandLow": "Low Confidence",
  "rx.confidenceGuidanceHigh": "Clear match with reference profile.",
  "rx.confidenceGuidanceModerate": "Consider retaking the photo in better light for a clearer result.",
  "rx.confidenceGuidanceLow": "Low certainty — retake the photo or consult your municipal agriculturist.",
  "rx.provenanceSpecimen": "Seen on your leaf · AI estimate",
  "rx.provenanceStandard": "Typical for this disease · Curated reference",
  "rx.modelVerifier": "Cloud Verifier Rationale",
  "rx.notes": "CropLens is decision support, not a guaranteed diagnosis or cure.",
  "rx.standardAdvisory": "Standard advisory",
  "rx.specimenAdvisory": "Specimen Advisory",
  "rx.cloudVerifierReviewed": "Cloud Verifier Reviewed",
  "rx.cropSpeciesLabel": "Crop Specimen / Species",
  "rx.advisorySourceLabel": "Advisory Source",
  "rx.clinicalDescription": "Clinical Description",
  "rx.fieldPlotLabel": "Field Plot Location",
  "rx.foliarSampleImage": "Foliar Sample Image",
  "rx.inspectorSignOff": "Agronomic Review & Field Record Sign-Off",
  "rx.signatureLine": "Agronomist / Field Inspector Signature",
  "rx.signatureRole": "Authorized Field Inspector / Extension Agronomist",
  "rx.dateSealLine": "Date & Field Record Seal",
  "rx.dateSealRole": "QCU Urban Agriculture Center Seal & Timestamp",
  "rx.advisoryGenerating": "Advisory Generating...",
  "rx.severityLabel": "Severity:",
  "rx.leafBladeAffected": "% of leaf blade (visual estimate)",
  "rx.stageLabel": "Stage:",
  "rx.lesionDistributionLabel": "Lesion distribution:",
  "rx.stageEarly": "Early",
  "rx.stageMid": "Mid",
  "rx.stageLate": "Late",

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

  // Advisory Sources & Review section (ADR-0030)
  "sources.title": "Sources & Review",
  "sources.referenceBasis": "Reference basis",
  "sources.curatedReferences": "Curated references",
  "sources.countSingular": "1 source",
  "sources.countPlural": "{count\u007D sources",
  "sources.pendingReviewBadge": "Pending review",
  "sources.reviewedBadge": "Reviewed",
  "sources.reviewedByOn": "Reviewed by {reviewedBy\u007D on {reviewedAt\u007D",
  "sources.reviewedByOnly": "Reviewed by {reviewedBy\u007D",
  "sources.pendingReview": "Compiled by the CropLens team — pending agronomist review",
  "sources.provenanceSpecimen": "AI-generated from the curated corpus",
  "sources.provenanceStandard": "Curated reference",
  "sources.tierPhilippine": "Philippine Authority",
  "sources.tierInternational": "International Reference",
  "sources.noReferences": "No curated references attached yet for this condition.",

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

  // Backend degradation and offline recovery
  "error.backendUnavailableTitle": "Diagnostic Engine Offline / Unreachable",
  "error.backendUnavailableDesc": "The inference backend is currently offline or warming up. Test with a verified demo specimen instead.",
  "error.backendTimeoutTitle": "Diagnostic Engine Cold-Starting",
  "error.backendTimeoutDesc": "The diagnostic backend timed out while starting up. Test with a verified demo specimen instead.",
  "error.loadDemoFallback": "Test with Demo Leaf Instead",

  // History page
  "history.archiveEyebrow": "Herbarium Diagnostic Archives",
  "history.title": "Diagnostic Scan History",
  "history.subtitle": "Review previously diagnosed foliage, advisory sources, and suggested IPM guidance.",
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
  "history.edgeResolved": "On-Device DINOv3",
  "history.zoomImage": "High-Resolution Leaf Zoom",
  "history.zoomIn": "Zoom 2x",
  "history.zoomOut": "Fit 1x",
  "history.highResPreview": "High-Resolution Leaf Inspection",
  "history.confidenceMeter": "Calibrated Confidence Meter",
  "history.verifierRationale": "Cloud Verifier Rationale",
  "history.phasedIpmSummary": "Suggested IPM Actions",
  "history.noRationale": "Local model resolved diagnosis with high margin; escalation threshold not triggered.",
  "history.recordsCount": "campus diagnostic examinations",

  // Admin Console (English-only shell per ADR-0025 & ADR-0028)
  "admin.badge": "Admin Console",
  "admin.title": "QCU Urban Farming Admin Console",
  "admin.subtitle": "Campus-wide foliar disease surveillance, scan review, model health, and user governance.",
  "admin.accessDeniedSubtitle": "This console is restricted to active QCU urban agriculture administrators.",
  "admin.exportCsv": "Export Telemetry CSV",
  "admin.exportReviewedCsv": "Export Reviewed Ground-Truth CSV",
  "admin.exporting": "Exporting...",
  "admin.openScanner": "Open Scanner",
  "admin.tabOverview": "Overview",
  "admin.tabDistribution": "Disease Distribution",
  "admin.tabRecords": "Diagnostic Records",
  "admin.totalScans": "Total Campus Scans",
  "admin.totalScansDesc": "Processed across Tomato, Eggplant, and Okra plots",
  "admin.verifierEscalation": "Cloud Verifier Escalations",
  "admin.verifierEscalationDesc": "Scans escalated to multimodal cloud verification",
  "admin.outbreakAlerts": "Outbreak Signals (7d)",
  "admin.outbreakAlertsDesc": "Conditions with 3+ confirmed campus scans in the past 7 days",
  "admin.avgLatency": "Median Inference Speed",
  "admin.avgLatencyDesc": "Measured p50 / p95 diagnostic response time",
  "admin.urbanFarmers": "Urban Farmers",
  "admin.urbanFarmersDesc": "Active student and community farm handlers",
  "admin.accounts": "Total Accounts",
  "admin.accountsDesc": "Enrolled campus researchers and handlers",
  "admin.cropSpeciesDistribution": "Scans by Crop Species",
  "admin.cropSpeciesDesc": "Share of campus leaf examinations by crop species.",
  "admin.prevalentConditions": "Prevalent Foliar Pathologies",
  "admin.prevalentConditionsDesc": "Most frequently detected diseases, pests, and healthy leaves.",
  "admin.recordsTitle": "Campus Diagnostic Records",
  "admin.recordsDesc": "Audit log of campus leaf examinations with server-side filters and review status.",
  "admin.searchPlaceholder": "Filter by condition, farmer, or scan ID...",
  "admin.filterAll": "All Crops",
  "admin.colImage": "Leaf",
  "admin.colId": "Scan ID",
  "admin.colDate": "Timestamp",
  "admin.colFarmer": "Farmer",
  "admin.colCrop": "Crop",
  "admin.colCondition": "Condition",
  "admin.colConfidence": "Confidence",
  "admin.colVerifier": "Resolution",
  "admin.colOod": "Leaf Check",
  "admin.accessDenied": "Access Denied: Your account does not have active administrator privileges.",
  "admin.returnScanner": "Return to Leaf Scanner",
  "admin.noRecords": "No diagnostic records match the current filters.",
  "admin.filterCrop": "Filter Crop",
  "admin.exportSuccess": "Telemetry CSV exported successfully.",

  // Urban Agriculture Cooperative Journal — Landing Page & Field Intake
  "home.badge": "Quezon City University ⁝ Urban Agriculture",
  "home.headline": "Healthy Leaves, Resilient Harvests for QCU Urban Farms",
  "home.subheadline": "Instant foliar diagnostics and organic pest and disease remedies designed for QCU urban farming.",

  // 3-Step Botanical Value Ribbon (Practical Farmer Steps)
  "home.ribbon.step1Title": "1. Capture the Leaf",
  "home.ribbon.step1Desc": "Snap or upload a clear photo of the affected leaf in daylight.",
  "home.ribbon.step2Title": "2. Instant AI Diagnosis",
  "home.ribbon.step2Desc": "Detect 24 crop conditions across tomato, eggplant, and okra in seconds.",
  "home.ribbon.step3Title": "3. Targeted IPM Solutions",
  "home.ribbon.step3Desc": "Get cultural, organic, and DA-BAR approved treatments right away.",

  // Field Leaf Diagnostic Intake Console
  "home.console.title": "Leaf Diagnostic Intake",
  "home.console.subtitle": "Drop a leaf photograph from your garden or capture with your camera.",
  "home.console.cropScope": "Supported Crops:",
  "home.console.cropKamatis": "Kamatis (Tomato)",
  "home.console.cropTalong": "Talong (Eggplant)",
  "home.console.cropOkra": "Okra",
  "home.console.launchCamera": "Open Field Camera",
  "home.console.uploadPhoto": "Upload Leaf Photo",
  "home.console.dropPrompt": "Drop leaf image here or click to browse",
  "home.console.dropHelp": "Clear daylight shots of Tomato, Eggplant, or Okra leaves",
  "home.console.unifiedDropPrompt": "Drop leaf photo here, or click to browse",
  "home.console.unifiedDropSub": "Supports JPEG, PNG, or WebP up to 10MB",
  "home.console.browseOrLink": "browse from device",
  "home.console.compactBrowse": "or upload photo from device",
  "home.console.checklistLeaf": "1 Leaf",
  "home.console.checklistLight": "Bright Daylight",
  "home.console.checklistFrame": "Fill the Frame",
  "home.console.quickSamplePrompt": "No photo? Test with a sample leaf",
  "home.console.quickSampleSub": "Click any voucher specimen to run an instant demonstration:",
  "home.console.statusOnline": "COOPERATIVE DIAGNOSTIC ENGINE: READY",
  "home.console.selectFileCta": "Select Leaf Photo",
  "home.console.openCameraCta": "Open Camera",
  "home.console.photoTipsTitle": "Photo Tips for 95%+ Accuracy",
  "home.console.photoTipsSummary": "1 Leaf • Bright Daylight • Fill the Frame",
  "home.console.photoTipsItem1": "1 Single Leaf: Isolate one leaf blade; keep background clean",
  "home.console.photoTipsItem2": "Even Daylight: Photograph in soft natural daylight, avoid harsh flash",
  "home.console.photoTipsItem3": "Fill 70–80% Frame: Hold camera 15–30 cm away with sharp lesion focus",
  "home.console.photoTipsRule1Title": "1 Single Leaf",
  "home.console.photoTipsRule1Desc": "Isolate one leaf blade; keep background foliage out.",
  "home.console.photoTipsRule2Title": "Even Daylight",
  "home.console.photoTipsRule2Desc": "Soft natural daylight; avoid harsh direct flash or shadows.",
  "home.console.photoTipsRule3Title": "Fill 70–80% Frame",
  "home.console.photoTipsRule3Desc": "Hold 15–30 cm away; ensure disease lesions are sharp.",
  "home.console.loading": "Loading Field Specimen...",

  // Photography Guidance ("1 Leaf • Bright Daylight • Fill the Frame")
  "home.photography.badge": "Field Photography Directives",
  "home.photography.title": "Photography Directives for Clear Diagnosis",
  "home.photography.leaf": "Capture a Single Leaf",
  "home.photography.leafDesc": "Focus on a single affected leaf. Keep other leaves, background soil, and hands out of frame.",
  "home.photography.daylight": "Use Good Natural Light",
  "home.photography.daylightDesc": "Take the photo outdoors during the day in soft sunlight or shade. Avoid dark spots, strong shadows, and your camera's night flash.",
  "home.photography.frame": "Get Close and Clear",
  "home.photography.frameDesc": "Hold your camera about 6 to 12 inches away so the sick spots fill the screen, and make sure the picture is clear, not blurry.",
  "home.photography.summary": "1 Leaf • Bright Daylight • Fill the Frame",
  "home.photography.do": "DO",
  "home.photography.dont": "DON'T",
  "home.photography.leafDo": "1 isolated leaf centered in focus",
  "home.photography.leafDont": "Clustered branches, fruit, or background weeds",
  "home.photography.daylightDo": "Natural daylight with even illumination",
  "home.photography.daylightDont": "Harsh direct flash or dark indoor shadows",
  "home.photography.frameDo": "Leaf blade fills 70–80% of the viewfinder",
  "home.photography.frameDont": "Distant foliage or extreme blurry close-ups",
  "home.photography.goodLabel": "Good",
  "home.photography.avoidLabel": "Avoid",
  "home.photography.singleLeafGoodDesc": "Single isolated leaf blade on neutral background",
  "home.photography.singleLeafAvoidDesc": "Multiple overlapping leaves or clustered canopy",
  "home.photography.daylightGoodDesc": "Diffused even daylight with balanced illumination",
  "home.photography.daylightAvoidDesc": "Harsh solar glare or deep camera flash shadows",
  "home.photography.frameGoodDesc": "Leaf blade fills 70–80% of the viewfinder with sharp focus",
  "home.photography.frameAvoidDesc": "Distant whole plant or extreme blurry macro shot",
  "home.photography.tag1Leaf": "1 Leaf",
  "home.photography.tagMultiLeaf": "Multi-Leaf",
  "home.photography.tagDaylight": "Daylight",
  "home.photography.tagFlashGlare": "Flash Glare",
  "home.photography.tag7080": "70–80%",
  "home.photography.tagBlurry": "Blurry",
  "home.photography.ariaSingleLeafGood": "Good: Isolated single leaf blade on neutral ground",
  "home.photography.ariaSingleLeafAvoid": "Avoid: Cluttered canopy with overlapping foliage",
  "home.photography.ariaDaylightGood": "Good: Natural daylight with even illumination",
  "home.photography.ariaDaylightAvoid": "Avoid: Harsh glare or deep flash shadow",
  "home.photography.ariaFrameGood": "Good: Leaf blade fills 70–80% of frame with sharp focus",
  "home.photography.ariaFrameAvoid": "Avoid: Blurry or distant whole plant",

  // Supported Urban Crops Section
  "home.crops.title": "Crops in the Cooperative Roster",
  "home.crops.subtitle": "Calibrated specifically for Solanaceous and Malvaceous staples grown in Quezon City community plots.",
  "home.crops.tomatoTitle": "Kamatis (Tomato)",
  "home.crops.tomatoDesc": "Bacterial Spot, Early Blight, Late Blight, Septoria Leaf Spot, Yellow Leaf Curl, Mosaic Virus.",
  "home.crops.tomatoAction": "Diagnose Tomato",
  "home.crops.eggplantTitle": "Talong (Eggplant)",
  "home.crops.eggplantDesc": "Phytophthora Blight, Cercospora Spot, Aphids, Flea Beetles, Bacterial Wilt, Tobacco Mosaic Virus.",
  "home.crops.eggplantAction": "Diagnose Eggplant",
  "home.crops.okraTitle": "Okra (Lady's Finger)",
  "home.crops.okraDesc": "Cercospora Leaf Spot, Powdery Mildew, Downy Mildew, Leaf Curl Virus, Alternaria Spot.",
  "home.crops.okraAction": "Diagnose Okra",
  "home.crops.conditionsLabel": "Conditions:",
  "home.crops.conditionCount": "conditions",
  "home.crops.categoryFungal": "Fungal Pathologies",
  "home.crops.categoryBacterial": "Bacterial Blights",
  "home.crops.categoryViralPests": "Viral & Foliar Pests",
  "home.crops.categoryHealthy": "Healthy Baseline",
  "home.crops.showMore": "+{count\u007D more conditions",
  "home.crops.showLess": "Show Less",
  "home.crops.scanTomatoAction": "Scan Tomato Leaf ↑",
  "home.crops.scanEggplantAction": "Scan Eggplant Leaf ↑",
  "home.crops.scanOkraAction": "Scan Okra Leaf ↑",

  // Community Impact & Field Guarantees (Primary Farmer View replacing ML Telemetry Wall)
  "home.guarantees.badge": "Community Impact ⁝ Field Guarantees",
  "home.guarantees.title": "Four Field-Tested Guarantees for QC Urban Farmers",
  "home.guarantees.subtitle": "Practical, grounded foliar health protection built for community nurseries, school gardens, and barangay plots.",
  "home.guarantees.conditionsTitle": "24 Local Plant Conditions",
  "home.guarantees.conditionsDesc": "Fine-grained foliar identification across Tomato, Eggplant, and Okra pathologies common in Metro Manila.",
  "home.guarantees.freeTitle": "100% Free for QC Gardeners",
  "home.guarantees.freeDesc": "An open public service maintained by Quezon City University for barangay growers and cooperative urban farms.",
  "home.guarantees.organicTitle": "DA-BAR Organic Treatments",
  "home.guarantees.organicDesc": "Philippine Bureau of Agricultural Research approved cultural sanitation and bio-rational remedies.",
  "home.guarantees.offlineTitle": "Dual-Stage AI Verification",
  "home.guarantees.offlineDesc": "Fine-tuned DINOv3 metric classification paired with multimodal Cloud Diagnostic Verifier inspection.",

  // Legacy Telemetry Mappings (Maintained with grounded farmer copy for backwards-compatibility)
  "home.telemetry.badge": "Community Impact ⁝ Field Guarantees",
  "home.telemetry.backboneTitle": "Pathology Coverage",
  "home.telemetry.backboneVal": "24 Local Plant Conditions",
  "home.telemetry.lossTitle": "(Soon) Public Access",
  "home.telemetry.lossVal": "100% Free for QC Gardeners",
  "home.telemetry.cropsTitle": "Treatment Guidance",
  "home.telemetry.cropsVal": "DA-BAR Organic Treatments",
  "home.telemetry.controlsTitle": "Dual-Stage Verification",
  "home.telemetry.controlsVal": "Dual-Stage AI Verification",

  // Collapsible Research & Methodology Drawer (For evaluators, researchers, and agronomists)
  "home.research.badge": "Academic & Agronomic Research Notes",
  "home.research.title": "Research & ML Architecture Methodology",
  "home.research.subtitle": "Technical verification metrics and model architecture specs for academic evaluators and computer vision researchers.",
  "home.research.toggleShow": "View Research & Model Architecture Specs (DINOv3 ViT-B)",
  "home.research.toggleHide": "Hide Research & Model Architecture Specs",
  "home.research.backboneTitle": "Vision Backbone Architecture",
  "home.research.backboneVal": "DINOv3 ViT-B/16 @ 512px (CPU/Edge)",
  "home.research.backboneDesc": "Self-supervised Vision Transformer extracting high-dimensional foliar embeddings at 512×512 resolution.",
  "home.research.lossTitle": "Metric Projection Loss",
  "home.research.lossVal": "Sub-Center ArcMargin (s=64, m=0.5, K=3)",
  "home.research.lossDesc": "Enforces tight intra-class angular clusters and wide decision margins between subtle foliar lesion stages.",
  "home.research.datasetTitle": "Taxonomic Classes & Coverage",
  "home.research.datasetVal": "24 Pathological Classes Across 3 Solanaceous & Malvaceous Crops",
  "home.research.datasetDesc": "Hierarchical species gating guarantees 0% cross-species confusion across Solanum lycopersicum, Solanum melongena, and Abelmoschus esculentus.",
  "home.research.ipmTitle": "Remediation Framework",
  "home.research.ipmVal": "Philippine DA-BAR IPM 3-Tier Protocol",
  "home.research.ipmDesc": "Actionable triaged guidance from immediate cultural sanitation to organic bio-rationals and registered interventions.",
  "scan.demoBannerTitle": "Field Leaf Demo Session Loaded",
  "scan.demoBannerSubtitle": "Pre-packaged telemetry active. Click 'Reset Scan' or choose a different photo to run fresh inference.",
  "scan.demoBadge": "Demo Specimen",

  // Leaf Specimen Preview (ADR 0024)
  "specimen.title": "Field Foliar Specimen",
  "specimen.verified": "Captured",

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

  // Botanical Physical Symptom Profile (ADR-0024)
  "matrix.title": "Botanical Physical Symptom Profile",
  "matrix.subtitle": "Observed or reference physical leaf traits for the primary diagnosis.",
  "matrix.feature": "Physical Symptom",
  "matrix.observationHeader": "Observed / Reference Trait",
  "matrix.provenanceSpecimen": "Seen on your leaf · AI estimate",
  "matrix.provenanceStandard": "Typical for this disease · Curated reference",
  "matrix.notPresentPrefix": "Not present:",
  "matrix.noObservedTraits": "No physical symptom traits recorded for this profile.",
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

  "dock.shutter": "Camera Shutter",
  "dock.home": "Home",
  "dock.scan": "Scan",
  "dock.history": "History",
  "dock.classes": "Classes",
  "dock.guide": "Guide",
  "dock.guidelines": "Guidelines",
  "dock.desktopWorkstation": "Desktop Workstation",
  "dock.mobileSheetTitle": "Diagnostic Outcomes & IPM Guidance",
  "dock.viewOutcomes": "View Diagnostic Outcomes",
  "dock.closeSheet": "Close Outcomes Sheet",

  // Authentication Suite (/auth/login and /auth/register)
  "auth.signInTitle": "Sign In to CropLens",
  "auth.signInSubtitle": "Quezon City University Urban Farming Diagnostic & Research Portal",
  "auth.registerTitle": "Register Farmer Account",
  "auth.registerSubtitle": "Join Quezon City University Urban Farming Community as an Urban Farmer",
  "auth.emailLabel": "Campus Email Address",
  "auth.emailPlaceholder": "farmer@qcu.edu.ph",
  "auth.passwordLabel": "Password",
  "auth.passwordPlaceholder": "••••••••",
  "auth.passwordRegisterPlaceholder": "At least 6 characters",
  "auth.fullNameLabel": "Full Name",
  "auth.fullNamePlaceholder": "Juan Dela Cruz",
  "auth.signInButton": "Sign In",
  "auth.signingInButton": "Signing In...",
  "auth.createAccountButton": "Create Farmer Account",
  "auth.creatingAccountButton": "Creating Account...",
  "auth.noAccountPrompt": "Don't have an account yet?",
  "auth.registerLink": "Register as Urban Farmer",
  "auth.hasAccountPrompt": "Already have an account?",
  "auth.signInLink": "Sign In",
  "auth.privilegeNotice": "Registered accounts are granted Urban Farmer privileges to diagnose crops, save scans, and view historical treatments.",
  "auth.signInErrorGeneric": "Failed to sign in. Please verify your credentials.",
  "auth.registerErrorGeneric": "Failed to create account. Please try again.",
  "auth.registerSuccess": "Registration successful! Please check your email to confirm your account or sign in directly.",
  "auth.institutionalSeal": "Linnaean Research Instrument",
  "auth.campusEyebrow": "QCU Urban Agriculture",
};

/**
 * Filipino / Tagalog Dictionary
 * Scoped strictly to foliar diagnostic outcomes, botanical physical symptoms, and Philippine IPM remediation (ADR 0025).
 * Non-diagnostic web app shell strings default to English.
 */
export const fil: Partial<Record<keyof typeof en, string>> = {
  // Crop species
  "crop.auto": "Auto-Detect (Kusa)",
  "crop.tomato": "Kamatis (Tomato)",
  "crop.eggplant": "Talong (Eggplant)",
  "crop.okra": "Okra",
  "crop.selectPrompt": "Pumili ng crop sa itaas (Kamatis, Talong, o Okra) para masimulan ang leaf check.",
  "crop.step2Prompt": "Piliin muna ang Kamatis, Talong, o Okra sa Step 1 bago mag-camera o mag-upload ng photo ng dahon.",
  // Out-of-Distribution & error handling
  "ood.title": "Hindi Ma-recognize ang Dahon / Kumuha Ulit",
  "ood.subtitle": "Hindi match ang photo sa target na dahon o mababa ang confidence score.",
  "ood.reason": "Baka malabo ang kuha, masyadong malayo, bunga o tangkay ang nakuhanan imbes na dahon, o may nakaharang.",
  "ood.recapture": "Kumuha Ulit ng Photo",
  "ood.tips": "I-center ang iisang dahon ng Kamatis, Talong, o Okra sa maliwanag at natural na ilaw.",
  "ood.checklistTitle": "Checklist para sa Tamang Kuha",
  "ood.checkSingleLeaf": "Iisang dahon lang ang naka-center sa loob ng oval guide",
  "ood.checkNoFruit": "Walang kasamang bunga, bulaklak, tangkay, o lupa",
  "ood.checkLighting": "Natural na daylight sa labas nang walang matinding glare o anino",
  "ood.checkDistance": "Tamang distance ng camera (15–30 cm) at malinaw ang focus sa spots",
  "ood.closeDialog": "Isara at I-check",
  // Crop Mismatch Alert copy
  "mismatch.title": "Hindi Tugmang Crop ang Na-detect",
  "mismatch.subtitle": "Hindi match ang nakuhang dahon sa pinili mong crop sa Step 1.",
  "mismatch.explanationTemplate": "Pinili mo ang {selectedCrop\u007D, pero mukhang {detectedCrop\u007D ang dahon na ito.",
  "mismatch.switchButtonTemplate": "Lumipat sa {detectedCrop\u007D at I-scan",
  "mismatch.retake": "Kumuha Ulit ng Photo",
  "mismatch.advice": "Para iwas maling diagnosis, lumipat sa na-detect na crop o kumuha ulit ng photo ng tamang halaman.",
  // Phased IPM Remediation headers & status
  "ipm.heading": "Mga Mungkahing Hakbang",
  "ipm.ladderInstruction": "Magsimula sa Step 1; lumipat lang sa susunod na hakbang kung patuloy na kumakalat ang mga sintomas.",
  "ipm.disclaimer": "Gabay lang sa desisyon ang CropLens, hindi garantisadong diagnosis o lunas.",
  "ipm.healthyBanner": "Walang nakitang sakit — ipagpatuloy ang regular na pag-check sa tanim",
  "ipm.chemicalWithheldHealthy": "Hindi kailangan ng kemikal — ipagpatuloy lang ang regular na pag-check at pag-aalaga.",
  "ipm.chemicalWithheldLowConfidence": "Hindi muna nagpapakita ng kemikal dahil mababa ang confidence — kumuha ulit ng photo sa mas maliwanag na ilaw o kumonsulta sa municipal agriculturist bago gumamit ng anumang kemikal.",
  "ipm.sanitationTitle": "Paglilinis at Pag-aalaga ng Pananim",
  "ipm.organicTitle": "Organic at Biological na Hakbang",
  "ipm.chemicalTitle": "Mga Chemical Option (Huling Opsyon)",
  "ipm.urgencyImmediate": "Step 1 · Cultural (Unang Hakbang)",
  "ipm.urgencyMedium": "Step 2 · Organic (Pangalawang Hakbang)",
  "ipm.urgencyControlled": "Step 3 · Chemical (Huling Opsyon)",
  "ipm.prioritisedTier": "Unahin Ito",
  "ipm.chemicalBadge": "I-check ang FPA Registration • Huling Opsyon",
  "ipm.safetyCautionLabel": "Paalala sa Safety",
  "ipm.ppeCaution": "Magsuot ng Personal Protective Equipment (PPE) tulad ng gloves at mask ayon sa FPA safety rules.",
  "ipm.chemicalEscalation": "Kumpirmahin muna sa inyong municipal agriculturist o DA Regional Field Office at i-check ang FPA registration ng produkto bago gamitin.",
  // Diagnostic Summary Card modal copy
  "rx.title": "Diagnostic Summary Card ng CropLens",
  "rx.subtitle": "Field Diagnosis Summary at Action Plan ng QCU Urban Farming",
  "rx.printButton": "I-print / I-save as PDF",
  "rx.confidenceScore": "Confidence Score",
  "rx.mostLikelyCondition": "Pinakaposibleng Kondisyon",
  "rx.primaryDiagnosis": "Pangunahing Diagnosis",
  "rx.confidenceBandHigh": "Mataas na Kumpiyansa (High)",
  "rx.confidenceBandModerate": "Katamtamang Kumpiyansa (Moderate)",
  "rx.confidenceBandLow": "Mababang Kumpiyansa (Low)",
  "rx.confidenceGuidanceHigh": "Malinaw na tugma sa reference profile.",
  "rx.confidenceGuidanceModerate": "Subukang kumuha ulit ng photo sa mas maliwanag na ilaw para sa mas malinaw na resulta.",
  "rx.confidenceGuidanceLow": "Mababa ang katiyakan — kumuha ulit ng photo o magkonsulta sa municipal agriculturist.",
  "rx.provenanceSpecimen": "Nakita sa dahon mo · AI estimate",
  "rx.provenanceStandard": "Karaniwang sintomas ng sakit · Curated reference",
  "rx.modelVerifier": "Paliwanag ng Cloud Verifier",
  "rx.notes": "Gabay lang sa desisyon ang CropLens, hindi garantisadong diagnosis o lunas.",
  "rx.standardAdvisory": "Standard guide",
  "rx.specimenAdvisory": "Specimen Advisory (Sariling Dahon)",
  "rx.cloudVerifierReviewed": "Sinuri ng Cloud Verifier",
  "rx.cropSpeciesLabel": "Uri ng Pananim",
  "rx.advisorySourceLabel": "Pinagmulan ng Gabay",
  "rx.clinicalDescription": "Paglalarawan ng Kondisyon",
  "rx.fieldPlotLabel": "Lokasyon ng Taniman",
  "rx.foliarSampleImage": "Larawan ng Dahon",
  "rx.inspectorSignOff": "Field Record at Pagsusuri ng Agronomist",
  "rx.signatureLine": "Lagda ng Agronomist / Field Inspector",
  "rx.signatureRole": "Awtorisadong Field Inspector / Extension Agronomist",
  "rx.dateSealLine": "Petsa at Selyo ng Pagsusuri",
  "rx.dateSealRole": "QCU Urban Agriculture Center Seal at Petsa",
  "rx.advisoryGenerating": "Gine-generate ang guide...",
  "rx.severityLabel": "Lala ng Sakit:",
  "rx.leafBladeAffected": "% ng dahon (visual estimate)",
  "rx.stageLabel": "Stage ng Sakit:",
  "rx.lesionDistributionLabel": "Kalat ng spots:",
  "rx.stageEarly": "Early / Simula",
  "rx.stageMid": "Mid / Katamtaman",
  "rx.stageLate": "Late / Malala",
  // Botanical condition vernacular titles (Everyday Taglish)
  "condition.Aphids": "Aphids sa Talong (Kuto sa Halaman)",
  "condition.Cercospora Leaf Spot": "Cercospora Leaf Spot sa Talong (Batik sa Dahon)",
  "condition.Flea Beetles": "Flea Beetles sa Talong (Butas-butas na Dahon)",
  "condition.Fresh Eggplant Leaf": "Healthy na Dahon ng Talong",
  "condition.Leaf Wilt": "Bacterial Wilt sa Talong (Pagkalanta ng Dahon)",
  "condition.Phytophthora Blight": "Phytophthora Blight sa Talong",
  "condition.Powdery Mildew": "Powdery Mildew sa Talong (Puting Amag)",
  "condition.Tobacco Mosaic Virus": "Tobacco Mosaic Virus sa Talong (TMV)",
  "condition.Alternaria Leaf Spot": "Alternaria Leaf Spot sa Okra",
  "condition.Downy Mildew": "Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)",
  "condition.Healthy": "Healthy na Dahon (Walang Sakit)",
  "condition.Leaf Curly Virus": "Leaf Curl Virus sa Okra (Kulot na Dahon)",
  "condition.Phyllosticta Leaf Spot": "Phyllosticta Leaf Spot sa Okra",
  "condition.Bacterial Spot": "Bacterial Spot sa Kamatis",
  "condition.Early Blight": "Early Blight sa Kamatis",
  "condition.Late Blight": "Late Blight sa Kamatis",
  "condition.Leaf Mold": "Leaf Mold sa Kamatis (Amag sa Dahon)",
  "condition.Mosaic Virus": "Tomato Mosaic Virus sa Kamatis (ToMV)",
  "condition.Septoria Leaf Spot": "Septoria Leaf Spot sa Kamatis",
  "condition.Spider Mites": "Spider Mites sa Kamatis",
  "condition.Target Spot": "Target Spot sa Kamatis",
  "condition.Yellow Leaf Curl Virus": "Yellow Leaf Curl Virus sa Kamatis (TYLCV / Kulot)",
  "condition.Out of Distribution / Non-Target Foliage": "Hindi Ma-recognize na Dahon o Bagay",
  // Normalized snake_case botanical keys
  "condition.aphids": "Aphids sa Talong (Kuto sa Halaman)",
  "condition.cercospora_leaf_spot": "Cercospora Leaf Spot sa Talong (Batik sa Dahon)",
  "condition.flea_beetles": "Flea Beetles sa Talong (Butas-butas na Dahon)",
  "condition.fresh_eggplant_leaf": "Healthy na Dahon ng Talong",
  "condition.leaf_wilt": "Bacterial Wilt sa Talong (Pagkalanta ng Dahon)",
  "condition.phytophthora_blight": "Phytophthora Blight sa Talong",
  "condition.powdery_mildew": "Powdery Mildew sa Talong (Puting Amag)",
  "condition.tobacco_mosaic_virus": "Tobacco Mosaic Virus sa Talong (TMV)",
  "condition.alternaria_leaf_spot": "Alternaria Leaf Spot sa Okra",
  "condition.downy_mildew": "Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)",
  "condition.healthy": "Healthy na Dahon (Walang Sakit)",
  "condition.leaf_curly_virus": "Leaf Curl Virus sa Okra (Kulot na Dahon)",
  "condition.phyllosticta_leaf_spot": "Phyllosticta Leaf Spot sa Okra",
  "condition.bacterial_spot": "Bacterial Spot sa Kamatis",
  "condition.early_blight": "Early Blight sa Kamatis",
  "condition.late_blight": "Late Blight sa Kamatis",
  "condition.leaf_mold": "Leaf Mold sa Kamatis (Amag sa Dahon)",
  "condition.mosaic_virus": "Tomato Mosaic Virus sa Kamatis (ToMV)",
  "condition.septoria_leaf_spot": "Septoria Leaf Spot sa Kamatis",
  "condition.spider_mites": "Spider Mites sa Kamatis",
  "condition.target_spot": "Target Spot sa Kamatis",
  "condition.yellow_leaf_curl_virus": "Yellow Leaf Curl Virus sa Kamatis (TYLCV / Kulot)",
  "condition.ood": "Hindi Ma-recognize na Dahon o Bagay",
  // Advisory Sources & Review section (ADR-0030)
  "sources.title": "Mga Sanggunian at Review (Sources)",
  "sources.referenceBasis": "Pinagbatayang sanggunian (Reference basis)",
  "sources.curatedReferences": "Mga pinagbatayang sanggunian",
  "sources.countSingular": "1 sanggunian",
  "sources.countPlural": "{count\u007D na sanggunian",
  "sources.pendingReviewBadge": "Naghihintay ng review",
  "sources.reviewedBadge": "Na-review na",
  "sources.reviewedByOn": "Na-review ni {reviewedBy\u007D noong {reviewedAt\u007D",
  "sources.reviewedByOnly": "Na-review ni {reviewedBy\u007D",
  "sources.pendingReview": "Tinipon ng CropLens team — naghihintay ng agronomist review",
  "sources.provenanceSpecimen": "AI-generated mula sa curated corpus",
  "sources.provenanceStandard": "Pinagbatayang curated reference",
  "sources.tierPhilippine": "Awtoridad sa Pilipinas",
  "sources.tierInternational": "Internasyonal na Sanggunian",
  "sources.noReferences": "Wala pang naka-attach na sanggunian para sa kondisyong ito.",
  // Common UI labels
  "common.language": "Wika (Language)",
  "common.english": "Ingles (English)",
  "common.filipino": "Filipino",
  "common.loading": "Naglo-load...",
  "common.analyzing": "Ini-scan ang dahon...",
  "common.retry": "I-scan Ulit",
  "common.close": "Isara",
  "common.cancel": "I-cancel",
  "common.offline": "Offline - Naka-queue locally",
  "common.online": "Online",
  // Backend degradation and offline recovery
  "error.backendUnavailableTitle": "Offline o Hindi Ma-reach ang Diagnostic Engine",
  "error.backendUnavailableDesc": "Kasalukuyang offline o nag-iinit pa ang backend. I-try na lang muna ang certified sample leaf.",
  "error.backendTimeoutTitle": "Nag-iinit Pa Lang ang Diagnostic Engine",
  "error.backendTimeoutDesc": "Nag-timeout ang diagnostic backend habang nagsa-start. I-try na lang muna ang certified sample leaf.",
  "error.loadDemoFallback": "I-try ang Sample Leaf",
  // ArcMargin Angular Separation Meter & Telemetry (Ticket #27)
  "telemetry.arcmarginTitle": "Anggular Separation ng ArcMargin (Δθ)",
  "telemetry.arcmarginSubtitle": "Layo ng top 1 at top 2 disease clusters sa hypersphere para makita kung malinaw ang pagkakaiba.",
  "telemetry.radians": "Radians Unit",
  "telemetry.degrees": "Degrees (°)",
  "telemetry.tierHigh": "High Separation (Malinaw)",
  "telemetry.tierModerate": "Moderate Separation (Katamtaman)",
  "telemetry.tierBorderline": "Borderline (Alanganin)",
  "telemetry.descHigh": "Malinaw na magkahiwalay ang disease cluster (>0.25 rad). Sure ang boundary ng diagnosis.",
  "telemetry.descModerate": "Clear ang diagnosis pero may magkaparehong symptoms sa ibang sakit (0.15–0.25 rad).",
  "telemetry.descBorderline": "Sobrang magkahawig (<0.15 rad). Mas mabuting i-check sa lab o microscope.",
  "telemetry.formulaLabel": "Geodesic Formula: Δθ = arccos(cosine_sim)",
  "telemetry.hypersphereSpace": "Projection sa Unit Hypersphere",
  "telemetry.confidenceArc": "Anggular na Confidence Arc",
  "telemetry.differentialTitle": "Top 3 Confidence Breakdown",
  "telemetry.differentialSubtitle": "Calibrated probabilities kasama ang scientific name at pangalang Taglish.",
  "telemetry.primaryCandidate": "Pangunahing Diagnosis",
  "telemetry.differentialCandidate": "Ibang Posibleng Sakit",
  "telemetry.evaluatedCount": "candidates na na-check",
  "telemetry.selectToInspect": "I-tap ang candidate para makita ang care guide",
  // Botanical Physical Symptom Profile (ADR-0024)
  "matrix.title": "Pisikal na Sintomas sa Dahon",
  "matrix.subtitle": "Mga actual na signs at itsura ng spots para sa na-detect na sakit.",
  "matrix.feature": "Pisikal na Sintomas",
  "matrix.observationHeader": "Nakita o Reference na Katangian",
  "matrix.provenanceSpecimen": "Nakita sa dahon mo · AI estimate",
  "matrix.provenanceStandard": "Karaniwang sintomas ng sakit · Curated reference",
  "matrix.notPresentPrefix": "Wala sa dahong ito:",
  "matrix.noObservedTraits": "Walang naitalang pisikal na sintomas para sa profile na ito.",
  "matrix.spotDiameter": "Laki ng Spot",
  "matrix.spotDiameterDesc": "Sukat ng spot at hugis ng gilid nito",
  "matrix.chloroticHalo": "Yellow Halo sa Gilid",
  "matrix.chloroticHaloDesc": "Paninilaw sa paligid ng patay na bahagi",
  "matrix.concentricRings": "Pabilog na Guhit",
  "matrix.concentricRingsDesc": "Parang target o bullseye na pabilog na guhit sa loob ng spot",
  "matrix.sporulation": "Spores o Amag",
  "matrix.sporulationDesc": "Nakikitang amag, itim na tuldok, o katas ng bacteria",
  "matrix.leafTexture": "Texture ng Dahon",
  "matrix.leafTextureDesc": "Itsura at pakiramdam ng dahon (basa, makunat, may bukol, o parang papel)",
  "dock.mobileSheetTitle": "Mga Resulta ng Scan at Care Guide",
  "dock.viewOutcomes": "Tingnan ang Resulta ng Scan",
  "dock.closeSheet": "Isara ang Results Sheet",
};

export type TranslationKey = keyof typeof en;

export const dictionaries: {
  en: Record<TranslationKey, string>;
  fil: Partial<Record<TranslationKey, string>>;
} = {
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
  if (lang === "fil" && (fil as Record<string, string>)[key]) {
    return (fil as Record<string, string>)[key];
  }
  if (key in en) {
    return (en as Record<string, string>)[key];
  }
  return fallback ?? key;
}

/**
 * Retrieve botanical vernacular title based on condition name and selected language.
 * Always preserves scientific taxonomy while presenting Tagalog or English vernacular.
 */
export function getVernacularTitle(condition: string, lang: Language = "fil"): string {
  // Direct dictionary lookup first
  const conditionKey = `condition.${condition}` as TranslationKey;
  if (lang === "fil" && fil[conditionKey]) {
    return fil[conditionKey]!;
  }
  if (conditionKey in en) {
    return (en as Record<string, string>)[conditionKey];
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

/**
 * Retrieve user-facing crop display name respecting Tagalog localization.
 * Prefers standardAdv.crop_fil if provided in Filipino mode, otherwise maps known crops
 * (Tomato -> Kamatis, Eggplant -> Talong, Okra -> Okra), and falls back to original crop name.
 */
export function getCropDisplayName(
  crop: string,
  lang: Language | string = "en",
  cropFil?: string | null
): string {
  const lower = (crop || "").toLowerCase().trim();
  if (lang === "fil") {
    if (cropFil && cropFil.trim().length > 0) {
      return cropFil;
    }
    if (lower === "tomato") return "Kamatis";
    if (lower === "eggplant") return "Talong";
    if (lower === "okra") return "Okra";
  }
  if (lower === "tomato") return "Tomato";
  if (lower === "eggplant") return "Eggplant";
  if (lower === "okra") return "Okra";
  return crop || "";
}

/**
 * Format crop mismatch explanation text naming both selected and detected crops.
 */
export function formatCropMismatchExplanation(
  selectedCrop: string,
  detectedCrop: string,
  lang: Language = "en"
): string {
  const sel = getCropDisplayName(selectedCrop, lang);
  const det = getCropDisplayName(detectedCrop, lang);
  const template = translate(
    "mismatch.explanationTemplate",
    lang,
    lang === "fil"
      ? "Pinili mo ang {selectedCrop}, pero mukhang {detectedCrop} ang dahon na ito."
      : "You selected {selectedCrop}, but this leaf appears to be {detectedCrop}."
  );
  return template.replace("{selectedCrop}", sel).replace("{detectedCrop}", det);
}

/**
 * Format primary 'Switch to <detected_crop> & Diagnose' action button label.
 */
export function formatSwitchAndDiagnoseButton(
  detectedCrop: string,
  lang: Language = "en"
): string {
  const det = getCropDisplayName(detectedCrop, lang);
  const template = translate(
    "mismatch.switchButtonTemplate",
    lang,
    lang === "fil"
      ? "Lumipat sa {detectedCrop} at I-scan"
      : "Switch to {detectedCrop} & Diagnose"
  );
  return template.replace("{detectedCrop}", det);
}
