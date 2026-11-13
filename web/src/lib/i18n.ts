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
  "rx.standardAdvisory": "Standard advisory",
  "rx.advisoryGenerating": "Advisory Generating...",
  "rx.severityLabel": "Severity:",
  "rx.leafBladeAffected": "% of leaf blade affected",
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
  "history.edgeResolved": "On-Device DINOv3",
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

  // Daylight Specimen Herbarium Tray
  "home.demo.title": "Daylight Specimen Herbarium Tray",
  "home.demo.subtitle": "Instant diagnostic demonstration with verified specimens from Quezon City community plots.",
  "home.demo.tag": "QC URBAN HERBARIUM SAMPLES",
  "home.demo.loading": "Loading Field Specimen...",
  "home.demo.tomatoBacterial": "Tomato Bacterial Spot",
  "home.demo.tomatoBacterialDesc": "Angular lesions with yellow chlorotic halos",
  "home.demo.tomatoSeptoria": "Tomato Septoria Leaf Spot",
  "home.demo.tomatoSeptoriaDesc": "Circular spots with dark borders and sunken centers",
  "home.demo.eggplantPhytophthora": "Eggplant Phytophthora Blight",
  "home.demo.eggplantPhytophthoraDesc": "Irregular necrotic patches with water-soaked margins",
  "home.demo.run": "Run Sample Diagnosis →",
  "home.demo.severityEarly": "Early Stage / Mild Lesions",
  "home.demo.severityWaterSoaked": "Water-Soaked Margins",
  "home.demo.severityConcentric": "Concentric Fungal Rings",
  "home.demo.confidenceHigh": "High Diagnostic Confidence",
  "home.demo.specimenVoucher": "Verified Voucher Specimen",
  "home.demo.previewReticleBadge": "LIVE RETICLE OVERLAY",
  "home.demo.previewImageAlt": "Tomato Bacterial Spot Sample Diagnosis Preview",
  "home.demo.previewReticlePrompt": "Foliar alignment locked • Xanthomonas perforans",
  "home.demo.previewDiagnosis": "Tomato Bacterial Spot • 96.4% Confidence",
  "home.demo.previewTier": "DA-BAR IPM TIER 2",
  "home.demo.previewHeading": "Tomato Bacterial Spot (Solanum lycopersicum)",
  "home.demo.previewPathogen": "Xanthomonas perforans",
  "home.demo.previewSymptoms": "Angular necrotic lesions with chlorotic halos",
  "home.demo.previewEmbedding": "DINOv3 ViT-B/16 Cosine Similarity Embedding",
  "home.demo.previewIpmHeader": "DA-BAR Organic IPM Remediation Excerpt",
  "home.demo.previewIpmExcerpt": "Apply copper hydroxide or copper sulfate sprays early in the morning. Prune and safely dispose of severely infected lower leaves; avoid overhead sprinkler irrigation to prevent splash dispersal.",
  "home.demo.trySampleAction": "Try This Sample in Workstation →",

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
  "home.telemetry.lossTitle": "Public Access",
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
  "matrix.subtitle": "Authoritative physical morphological markers and diagnostic field characteristics for confirmed pathology.",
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
  "crop.auto": "Awtomatiko",
  "crop.tomato": "Kamatis (Tomato)",
  "crop.eggplant": "Talong (Eggplant)",
  "crop.okra": "Okra (Lady's Finger)",
  "crop.selectPrompt": "Pumili ng target na pananim sa itaas (Kamatis, Talong, o Okra) upang masimulan ang pagsusuri ng dahon.",
  "crop.step2Prompt": "Pumili muna ng Kamatis, Talong, o Okra sa Hakbang 1 upang magamit ang kamera at pag-upload ng larawan ng dahon.",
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
  // Crop Mismatch Alert copy
  "mismatch.title": "Hindi Tugmang Pananim ang Natukoy",
  "mismatch.subtitle": "Ang nakuhang dahon ay hindi tumutugma sa napiling pananim sa Hakbang 1.",
  "mismatch.explanationTemplate": "Pinili mo ang {selectedCrop\u007D, ngunit ang dahong ito ay mukhang {detectedCrop\u007D.",
  "mismatch.switchButtonTemplate": "Lumipat sa {detectedCrop\u007D at Suriin",
  "mismatch.retake": "Kumuha Muli ng Larawan",
  "mismatch.advice": "Upang maiwasan ang maling diagnosis, lumipat sa natukoy na pananim o kumuha muli ng larawan ng tamang halaman.",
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
  "rx.standardAdvisory": "Karaniwang gabay",
  "rx.advisoryGenerating": "Bumubuo ng Gabay...",
  "rx.severityLabel": "Lala ng Sakit:",
  "rx.leafBladeAffected": "% ng dahon ang apektado",
  "rx.stageLabel": "Yugto:",
  "rx.lesionDistributionLabel": "Kalat ng sugat:",
  "rx.stageEarly": "Maaga",
  "rx.stageMid": "Katamtaman",
  "rx.stageLate": "Malubha",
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
  // Backend degradation and offline recovery
  "error.backendUnavailableTitle": "Offline o Hindi Maabot ang Diagnostic Engine",
  "error.backendUnavailableDesc": "Kasalukuyang offline o nag-iinit ang inference backend. Subukan ang isang sertipikadong specimen sa halip.",
  "error.backendTimeoutTitle": "Nagsisimula Pa Lamang ang Diagnostic Engine",
  "error.backendTimeoutDesc": "Nag-timeout ang diagnostic backend habang nagpapasimula. Subukan ang isang sertipikadong specimen sa halip.",
  "error.loadDemoFallback": "Subukan ang Sample Leaf",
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
  // Botanical Physical Symptom Profile (ADR-0024)
  "matrix.title": "Pisikal na Sintomas ng Sakit",
  "matrix.subtitle": "Opisyal na pisikal na katangian at obserbasyon sa sugat para sa kumpirmadong sakit.",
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
  "dock.mobileSheetTitle": "Mga Resulta ng Pagsusuri at Gabay sa IPM",
  "dock.viewOutcomes": "Tingnan ang Resulta ng Pagsusuri",
  "dock.closeSheet": "Isara ang Sheet ng Resulta",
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
      ? "Pinili mo ang {selectedCrop}, ngunit ang dahong ito ay mukhang {detectedCrop}."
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
      ? "Lumipat sa {detectedCrop} at Suriin"
      : "Switch to {detectedCrop} & Diagnose"
  );
  return template.replace("{detectedCrop}", det);
}
