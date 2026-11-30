/**
 * CropLens V2 - Zero-Reload Bilingual Localization System (Tagalog / Filipino & English)
 * 
 * Provides calibrated botanical translations, UI copy, viewfinder directives,
 * IPM remediation tiers, and vernacular condition maps with 100% key parity.
 */

import {
  CROP_FIL_NAMES,
  getScientificName as getTaxonomyScientificName,
  getTaxon,
  getVernacularTitle as getTaxonomyVernacularTitle,
  isAutoCropAlias,
  isOodCondition,
  normalizeCropName,
} from "./taxonomy";
import { normalizeRejectionReason, type RejectionReason } from "./specimen-integrity";

export type Language = "en" | "fil";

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
  "crop.tomato": "Tomato",
  "crop.eggplant": "Eggplant",
  "crop.okra": "Okra",
  "crop.selectPrompt": "Tap Tomato, Eggplant, or Okra above to analyze this leaf.",
  "crop.step2Prompt": "Tap Tomato, Eggplant, or Okra above, or snap a leaf photo below to start.",

  // Scan viewfinder copy & instructions
  "scan.title": "Scan a Leaf",
  "scan.subtitle": "Check tomato, eggplant, and okra leaves for diseases or pests and get practical 3-step IPM care.",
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
  "scan.geminiDisclosureGuest": "Leaf photos are checked by Google Gemini for image integrity and species verification.",
  "scan.geminiDisclosureSignedIn": "Leaf photos are checked by Google Gemini for image integrity, verification, and your Specimen Advisory.",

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
  "ood.checkUnedited": "Original, unedited single-leaf photo (no collages, drawn markers, or screenshots)",
  "ood.checkNoFruit": "Excludes fruits, blossoms, stems, and background soil",
  "ood.checkLighting": "Natural outdoor daylight without harsh glare or shadow",
  "ood.checkDistance": "Optimal camera distance (15–30 cm) with sharp lesion focus",
  "ood.closeDialog": "Dismiss & Review",
  "ood.matchQuality": "Foliage Pattern Unrecognized / Low Match Quality",
  "ood.summaryAdvice": "To prevent misdiagnosis and inappropriate chemical intervention, please consult the recapture quality checklist and photograph a clear single leaf blade in outdoor daylight.",
  "ood.inspectChecklist": "Inspect Recapture Checklist",
  "ood.confidenceTemplate": "Confidence: {pct\u007D%",
  "ood.nonLeafConfirmedTemplate": "Non-Leaf Confirmed: {pct\u007D%",
  "ood.lowConfidence": "Low Confidence",

  // Specimen Integrity Rejection copy (ADR-0036)
  "integrity.badge": "Specimen Integrity Check",
  "integrity.subtitle": "Photo failed specimen integrity screening before disease diagnosis.",
  "integrity.statusLabel": "Specimen Integrity Rejected",
  "integrity.composite_or_collage.badge": "Collage / Split Image",
  "integrity.composite_or_collage.title": "Collage or Combined Photo Detected",
  "integrity.composite_or_collage.reason": "This upload combines multiple frames, split panels, or stitched photos instead of one single leaf capture.",
  "integrity.composite_or_collage.advice": "Upload one original, uncombined photo showing a single Tomato, Eggplant, or Okra leaf.",
  "integrity.multi_species_frame.badge": "Multiple Crop Species",
  "integrity.multi_species_frame.title": "Multiple Crop Species in One Frame",
  "integrity.multi_species_frame.reason": "More than one crop species appears in the foreground, so symptoms cannot be tied reliably to one plant.",
  "integrity.multi_species_frame.advice": "Separate the leaves and take one photo per crop species (Tomato, Eggplant, or Okra).",
  "integrity.digitally_edited_or_annotated.badge": "Edited / Annotated Photo",
  "integrity.digitally_edited_or_annotated.title": "Edited or Marked-Up Photo Detected",
  "integrity.digitally_edited_or_annotated.reason": "Drawn markers, circles, arrows, text overlays, or digital edits can hide or imitate real leaf lesions.",
  "integrity.digitally_edited_or_annotated.advice": "Retake or upload the raw, unedited photo straight from your camera with no drawings or stickers.",
  "integrity.indirect_or_synthetic_media.badge": "Screen / Printed / AI Media",
  "integrity.indirect_or_synthetic_media.title": "Screenshot or Non-Camera Image Detected",
  "integrity.indirect_or_synthetic_media.reason": "Screenshots, photos of a screen, printed pictures, and illustrated or AI-generated leaves distort true foliar color and texture.",
  "integrity.indirect_or_synthetic_media.advice": "Take a fresh, direct photo of the real leaf outdoors instead of using a screenshot, screen photo, or print.",
  "integrity.insufficient_leaf_quality.badge": "Low Leaf Capture Quality",
  "integrity.insufficient_leaf_quality.title": "Leaf Photo Too Blurry or Unclear",
  "integrity.insufficient_leaf_quality.reason": "Heavy blur, harsh glare, deep shadow, or distant whole-plant framing hides the leaf surface needed for diagnosis.",
  "integrity.insufficient_leaf_quality.advice": "Hold the camera 15–30 cm from one leaf in bright outdoor daylight and wait for sharp focus before snapping.",

  // Crop Mismatch Alert copy
  "mismatch.title": "Crop Mismatch Detected",
  "mismatch.subtitle": "The photographed leaf does not match the target crop selected in Step 1.",
  "mismatch.explanationTemplate": "You selected {selectedCrop\u007D, but this leaf appears to be {detectedCrop\u007D.",
  "mismatch.switchButtonTemplate": "Switch to {detectedCrop\u007D & Diagnose",
  "mismatch.retake": "Retake Photo",
  "mismatch.advice": "To prevent misdiagnosis, switch to the detected crop or retake a photo of the intended plant.",
  "mismatch.matchPct": "{pct\u007D% match",
  "mismatch.taxonomicConflict": "Taxonomic Conflict",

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
  "rx.cloudVerified": "Cloud Verified",
  "rx.cloudVerifierReviewed": "Cloud Verifier Reviewed",
  "rx.foliarSeverityLabel": "Foliar Severity",
  "rx.diseaseStageLabel": "Disease Stage",
  "rx.lesionDistributionHeading": "Lesion Distribution",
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
  "rx.demoSpecimen": "Demo specimen",
  "rx.guestHintBody": "You're viewing the curated reference for this disease. Sign in for an AI assessment of your specific leaf.",
  "rx.guestSignInCta": "Sign in",
  "rx.scanAnotherLeaf": "Scan Another Leaf",
  "rx.generatingSpecimenAdvisory": "Generating Specimen Advisory...",
  "rx.leafSpecimenLabel": "Leaf Specimen",
  "rx.filipinoNameLabel": "Filipino:",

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

  // Philippine Sources section (ADR-0035)
  "sources.title": "Philippine Sources",
  "sources.attribution": "Grounded in official Philippine DA, FPA, DOST-PCAARRD, and state university publications.",
  "sources.referenceBasis": "Reference basis",
  "sources.curatedReferences": "Curated references",
  "sources.countSingular": "1 source",
  "sources.countPlural": "{count\u007D sources",
  "sources.provenanceSpecimen": "AI-generated from the curated corpus",
  "sources.provenanceSpecimenLive": "Grounded in live Philippine agricultural documents",
  "sources.provenanceStandard": "Curated reference",
  "sources.excerptPage": "p. {page\u007D",
  "sources.jumpToSourceAria": "Jump to source {index\u007D: {title\u007D",
  "sources.tierPhilippine": "Philippine Authority",
  "sources.kindGovernment": "Government Agency",
  "sources.kindExtension": "Extension Guide",
  "sources.kindAcademic": "State University",
  "sources.kindJournal": "PH Peer-Reviewed Journal",
  "sources.kindCompendium": "PH Compendium",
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
  "common.online": "Online",

  // Backend degradation and offline recovery
  "error.backendUnavailableTitle": "Diagnostic Engine Offline / Unreachable",
  "error.backendUnavailableDesc": "The inference backend is currently offline or warming up. Test with a verified demo specimen instead.",
  "error.backendTimeoutTitle": "Diagnostic Engine Cold-Starting",
  "error.backendTimeoutDesc": "The diagnostic backend timed out while starting up. Test with a verified demo specimen instead.",
  "error.loadDemoFallback": "Test with Demo Leaf Instead",
  "error.analyzerOfflineTitle": "Leaf Analyzer Server is Offline",
  "error.analyzerOfflineDesc": "Live leaf scanning is unavailable while the campus server is turned off. Try a verified sample leaf or browse the Guide while you wait.",
  "error.checkConnection": "Check Again",
  "error.checkingConnection": "Checking...",

  // History page
  "history.archiveEyebrow": "Saved Leaf Scans",
  "history.title": "Scan History",
  "history.subtitle": "Review your past leaf scans, disease details, and recommended care steps.",
  "history.filterCrop": "Crop Filter",
  "history.allCrops": "All Crops",
  "history.allCropsSub": "All Plots",
  "history.tomato": "Tomato",
  "history.tomatoSub": "Solanum lycopersicum",
  "history.eggplant": "Eggplant",
  "history.eggplantSub": "Solanum melongena",
  "history.okra": "Okra",
  "history.okraSub": "Abelmoschus esculentus",
  "history.emptyTitle": "No Saved Scans Yet",
  "history.emptyDesc": "You haven't scanned any crop foliage yet. Tap below to diagnose your first leaf.",
  "history.emptyFiltered": "No saved scans found for the selected crop.",
  "history.newScan": "New Scan",
  "history.myProfile": "My Profile",
  "history.inspect": "Inspect Diagnostic Record",
  "history.details": "Details",
  "history.delete": "Archive Scan",
  "history.deleteConfirm": "Archive this scan from your personal history? The leaf photo and campus record remain safely preserved.",
  "history.loading": "Loading saved leaf scans...",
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
  "history.recordsCount": "saved scans",
  "history.guestCalloutTitle": "Sign in to save Diagnostic Scan Records",
  "history.guestCalloutBody": "Guest scans on /scan are ephemeral and cleared after your session. Diagnostic Scan Records are saved per signed-in Urban Farmer account.",
  "history.guestSignInCta": "Sign In",
  "history.guestScanCta": "Scan a Leaf",
  "history.oodBadge": "Out-of-Distribution",
  "history.zoomBadge2x": "2x Zoom",
  "history.zoomBadge1x": "1x Fit",

  // Leaf Disease & Pest Guide (/classes)
  "classes.eyebrow": "QCU Urban Farming Guide • 24 Plant Conditions",
  "classes.title": "Leaf Disease & Pest Guide",
  "classes.subtitle": "Browse all 24 leaf diseases, pests, and healthy leaf guides across Tomato, Eggplant, and Okra — with real leaf photos, symptoms to look for, and practical 3-step care.",
  "classes.searchPlaceholder": "Search disease, pest, Filipino, or crop...",
  "classes.allCrops": "All Crops",
  "classes.allCategories": "All Categories",
  "classes.categoryFungal": "Fungal",
  "classes.categoryViralPests": "Viral & Pests",
  "classes.categoryBacterial": "Bacterial",
  "classes.categoryHealthy": "Healthy Leaves",
  "classes.showingCount": "Showing {shown\u007D of {total\u007D Plant Conditions",
  "classes.reset": "Reset",
  "classes.emptyTitle": "No matching conditions found",
  "classes.emptyDesc": "Try clearing your search or switching crop and category filters to browse all 24 plant conditions.",
  "classes.showAll": "Show All 24 Conditions",
  "classes.inspectCta": "View Symptoms & Care",
  "classes.dispatchTitle": "Checking a real leaf in your garden?",
  "classes.dispatchDesc": "Open the leaf scanner to snap or upload a leaf photo and get 3-step care guidance.",
  "classes.scanCropCta": "Scan {crop\u007D Leaf →",
  "classes.prev": "Prev",
  "classes.next": "Next",
  "classes.overviewHeading": "Condition Overview",
  "classes.allowlistHeading": "Permitted DA / FPA Active Ingredients",
  "classes.noChemicalAllowlist": "No synthetic chemical active ingredients required or registered for this condition.",
  "classes.fpaReviewed": "FPA Reviewed",
  "classes.toggleHint": "Switch condition details and care steps between English and Filipino",
  "classes.spotSizeLabel": "Spot Size:",
  "classes.leafTextureLabel": "Leaf Texture:",
  "classes.zoomStatus2x": "2x Zoom",
  "classes.zoomStatus1x": "1x Fit",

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
  "home.subheadline": "Instant leaf disease and pest checks with organic pest and disease remedies for QCU urban farms.",

  // 3-Step Botanical Value Ribbon (Practical Farmer Steps)
  "home.ribbon.step1Title": "1. Capture the Leaf",
  "home.ribbon.step1Desc": "Snap or upload a clear photo of the affected leaf in daylight.",
  "home.ribbon.step2Title": "2. Instant AI Diagnosis",
  "home.ribbon.step2Desc": "Detect 24 crop conditions across tomato, eggplant, and okra in seconds.",
  "home.ribbon.step3Title": "3. Targeted IPM Solutions",
  "home.ribbon.step3Desc": "Get cultural, organic, and DA-BAR approved treatments right away.",

  // Field Leaf Diagnostic Intake Console
  "home.console.title": "Check a Leaf",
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
  "home.photography.badge": "Photo Tips",
  "home.photography.title": "Photo Tips for Clear Leaf Scans",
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
  "home.crops.title": "Supported Crops",
  "home.crops.subtitle": "Built for Tomato, Eggplant, and Okra grown in Quezon City community plots.",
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
  "home.guarantees.organicDesc": "Philippine Bureau of Agricultural Research approved cultural care and safe organic treatments.",
  "home.guarantees.offlineTitle": "Dual-Stage AI Verification",
  "home.guarantees.offlineDesc": "Two-step AI leaf check that double-checks uncertain photos for reliable results.",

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
  "specimen.inspectAria": "Tap or click to open interactive lesion inspection lightbox",
  "specimen.inspectAffordance": "Inspect Lesion Details",
  "specimen.foliarSpecimen": "Foliar Specimen",
  "specimen.fieldSpecimen": "Field Specimen",
  "specimen.lightboxTitle": "Foliar Lesion Inspection",
  "specimen.lightboxDesc": "Examine lesion pycnidia, chlorotic halos, and tissue necrosis boundaries against physical leaves.",
  "specimen.zoomLevel": "Zoom",
  "specimen.zoomOut": "Zoom Out",
  "specimen.reset": "Reset",
  "specimen.resetZoom": "Reset Zoom",
  "specimen.zoomIn": "Zoom In",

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
  "telemetry.differentialSubtitle": "Calibrated softmax comparison displaying binomial taxonomy and Filipino vernacular names.",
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
  "matrix.spotDiameterDesc": "Size and shape of the spots",
  "matrix.chloroticHalo": "Chlorotic Halo",
  "matrix.chloroticHaloDesc": "Yellow ring around the dead spot",
  "matrix.concentricRings": "Concentric Rings",
  "matrix.concentricRingsDesc": "Target-like rings inside the spots",
  "matrix.sporulation": "Sporulation / Spores",
  "matrix.sporulationDesc": "Visible mold, tiny black dots, or sticky bacterial droplets",
  "matrix.leafTexture": "Leaf Texture",
  "matrix.leafTextureDesc": "Surface feel of the leaf (wet, leathery, raised, or dry and papery)",

  "dock.shutter": "Camera Shutter",
  "dock.home": "Home",
  "dock.scan": "Scan",
  "dock.history": "History",
  "dock.classes": "Classes",
  "dock.guide": "Classes",
  "dock.guidelines": "Guidelines",
  "dock.desktopWorkstation": "Desktop Workstation",
  "dock.mobileSheetTitle": "Diagnostic Outcomes & IPM Guidance",
  "dock.viewOutcomes": "View Diagnostic Outcomes",
  "dock.closeSheet": "Close Outcomes Sheet",

  // Authentication Suite (/auth/login and /auth/register)
  "auth.signInTitle": "Sign In to CropLens",
  "auth.signInSubtitle": "Sign in to save leaf scans and view your garden history",
  "auth.registerTitle": "Register Farmer Account",
  "auth.registerSubtitle": "Create a free account for QCU students, staff, and community urban farmers",
  "auth.emailLabel": "Email Address",
  "auth.emailPlaceholder": "farmer@qcu.edu.ph or personal email",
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
  "auth.institutionalSeal": "QCU Urban Farming Community",
  "auth.campusEyebrow": "QCU Urban Agriculture",
};

/**
 * Filipino / Tagalog Dictionary
 * Scoped strictly to foliar diagnostic outcomes, botanical physical symptoms, and Philippine IPM remediation (ADR 0025).
 * Non-diagnostic web app shell strings default to English.
 */
export const fil: Partial<Record<keyof typeof en, string>> = {
  // Crop species
  "crop.auto": "Auto-Detect ng Tanim",
  "crop.tomato": "Kamatis",
  "crop.eggplant": "Talong",
  "crop.okra": "Okra",
  "crop.selectPrompt": "I-tap ang Kamatis, Talong, o Okra sa itaas para ma-check ang dahon na ito.",
  "crop.step2Prompt": "I-tap ang Kamatis, Talong, o Okra sa itaas, o kumuha na ng photo ng dahon sa ibaba.",
  // Out-of-Distribution & error handling
  "ood.title": "Hindi Ma-recognize ang Dahon",
  "ood.subtitle": "Hindi match ang photo sa target na dahon o mababa ang confidence.",
  "ood.reason": "Baka malabo ang kuha, masyadong malayo, bunga o tangkay ang nakuhanan imbes na dahon, o may nakaharang.",
  "ood.recapture": "Kumuha Ulit ng Photo",
  "ood.tips": "I-center ang iisang dahon ng Kamatis, Talong, o Okra sa maliwanag at natural na ilaw.",
  "ood.checklistTitle": "Checklist para sa Tamang Kuha",
  "ood.checkSingleLeaf": "Iisang dahon lang ang naka-center sa loob ng oval guide",
  "ood.checkUnedited": "Original at hindi edited na photo ng iisang dahon (walang collage, guhit o marker, at screenshot)",
  "ood.checkNoFruit": "Walang kasamang bunga, bulaklak, tangkay, o lupa",
  "ood.checkLighting": "Natural na daylight sa labas nang walang matinding glare o anino",
  "ood.checkDistance": "Tamang distance ng camera (15–30 cm) at malinaw ang focus sa spots",
  "ood.closeDialog": "Isara at I-check",
  "ood.matchQuality": "Hindi Ma-recognize ang Dahon / Mababa ang Match",
  "ood.summaryAdvice": "Para iwas maling diagnosis at maling spray, i-check muna ang retake checklist at kuhanan nang malinaw ang iisang dahon sa natural na liwanag sa labas.",
  "ood.inspectChecklist": "Tingnan ang Checklist sa Pagkuha",
  "ood.confidenceTemplate": "Antas ng Confidence: {pct\u007D%",
  "ood.nonLeafConfirmedTemplate": "Kumpirmadong Hindi Dahon: {pct\u007D%",
  "ood.lowConfidence": "Mababa ang Confidence",
  // Specimen Integrity Rejection copy (ADR-0036)
  "integrity.badge": "Integrity Check ng Dahon",
  "integrity.subtitle": "Hindi pumasa ang photo sa integrity check bago ang diagnosis.",
  "integrity.statusLabel": "Na-reject ang Photo ng Dahon",
  "integrity.composite_or_collage.badge": "Collage o Pinagdugtong na Photo",
  "integrity.composite_or_collage.title": "May Nakitang Collage o Pinagsamang Photo",
  "integrity.composite_or_collage.reason": "Pinagsama-sama o split-screen ang mga photo sa upload mo imbes na isang buong kuha lang ng dahon.",
  "integrity.composite_or_collage.advice": "Mag-upload ng isang original at hindi pinagdugtong na photo ng iisang dahon ng Kamatis, Talong, o Okra.",
  "integrity.multi_species_frame.badge": "Magkaibang Tanim sa Frame",
  "integrity.multi_species_frame.title": "Higit sa Isang Uri ng Tanim sa Photo",
  "integrity.multi_species_frame.reason": "May nakitang magkaibang tanim na magkasama sa harap ng camera kaya hindi sigurado kung aling dahon ang may sintomas.",
  "integrity.multi_species_frame.advice": "Paghiwalayin muna ang mga dahon at kuhanan nang isa-isa bawat tanim (Kamatis, Talong, o Okra).",
  "integrity.digitally_edited_or_annotated.badge": "Edited o May Guhit ang Photo",
  "integrity.digitally_edited_or_annotated.title": "May Nakitang Edit o Guhit sa Photo",
  "integrity.digitally_edited_or_annotated.reason": "May guhit ng marker, bilog, arrow, text, o digital edit sa dahon na pwedeng mapagkamalang sakit o makatakip sa sintomas.",
  "integrity.digitally_edited_or_annotated.advice": "Kumuha ulit o i-upload ang raw at hindi edited na photo mula sa camera nang walang guhit, text, o sticker.",
  "integrity.indirect_or_synthetic_media.badge": "Screenshot, Print, o AI Media",
  "integrity.indirect_or_synthetic_media.title": "Screenshot o Hindi Direktang Kuha ang Photo",
  "integrity.indirect_or_synthetic_media.reason": "Nagbabago ang totoong kulay at texture ng dahon kapag screenshot, kuha sa screen, naka-print na picture, o AI/drawing ang in-upload.",
  "integrity.indirect_or_synthetic_media.advice": "Direktang kuhanan ng bagong photo ang totoong dahon sa labas imbes na screenshot, kuha sa monitor, o naka-print na larawan.",
  "integrity.insufficient_leaf_quality.badge": "Malabo o Kulang ang Detalye",
  "integrity.insufficient_leaf_quality.title": "Masyadong Malabo o Hindi Malinaw ang Dahon",
  "integrity.insufficient_leaf_quality.reason": "Masyadong malabo, sobrang silaw o madilim, o sobrang layo ng kuha kaya hindi makita nang malinaw ang mga spots sa dahon.",
  "integrity.insufficient_leaf_quality.advice": "Itapat ang camera nang 15–30 cm mula sa iisang dahon sa maliwanag na daylight at hintaying mag-focus bago mag-snap.",
  // Crop Mismatch Alert copy
  "mismatch.title": "Hindi Tugmang Crop ang Na-detect",
  "mismatch.subtitle": "Hindi match ang nakuhang dahon sa pinili mong tanim sa Step 1.",
  "mismatch.explanationTemplate": "Pinili mo ang {selectedCrop\u007D, pero mukhang {detectedCrop\u007D ang dahon na ito.",
  "mismatch.switchButtonTemplate": "Lumipat sa {detectedCrop\u007D at I-scan",
  "mismatch.retake": "Kumuha Ulit ng Photo",
  "mismatch.advice": "Para iwas maling diagnosis, lumipat sa na-detect na tanim o kumuha ulit ng photo ng tamang tanim.",
  "mismatch.matchPct": "{pct\u007D% tugma",
  "mismatch.taxonomicConflict": "Magkaibang Uri ng Tanim",
  // Phased IPM Remediation headers & status
  "ipm.heading": "Mga Pwedeng Gawin",
  "ipm.ladderInstruction": "Simulan sa Step 1; lumipat lang sa susunod na step kung tuloy pa rin ang pagkalat ng sintomas.",
  "ipm.disclaimer": "Gabay lang sa desisyon ang CropLens, hindi garantisadong diagnosis o lunas.",
  "ipm.healthyBanner": "Walang nakitang sakit — ituloy lang ang regular na pag-check sa tanim",
  "ipm.chemicalWithheldHealthy": "Hindi kailangan ng chemical spray — ituloy lang ang regular na pag-check at pag-aalaga.",
  "ipm.chemicalWithheldLowConfidence": "Hindi muna nagpapakita ng chemical spray dahil mababa ang confidence — kumuha ulit ng photo sa mas maliwanag na ilaw o magtanong muna sa municipal agriculturist bago mag-spray.",
  "ipm.sanitationTitle": "Paglilinis at Pag-aalaga ng Tanim",
  "ipm.organicTitle": "Organic at Natural na Paraan",
  "ipm.chemicalTitle": "Chemical Spray (Huling Opsyon)",
  "ipm.urgencyImmediate": "Step 1 · Kalinisan",
  "ipm.urgencyMedium": "Step 2 · Organic na Paraan",
  "ipm.urgencyControlled": "Step 3 · Chemical (Huling Opsyon)",
  "ipm.prioritisedTier": "Unahin Ito",
  "ipm.chemicalBadge": "I-check ang FPA Registration • Huling Opsyon",
  "ipm.safetyCautionLabel": "Paalala sa Safety",
  "ipm.ppeCaution": "Magsuot ng Personal Protective Equipment (PPE) tulad ng gloves at mask ayon sa FPA safety rules.",
  "ipm.chemicalEscalation": "I-confirm muna sa municipal agriculturist o DA Regional Field Office mo at i-check ang FPA registration ng produkto bago gamitin.",
  // Diagnostic Summary Card modal copy
  "rx.title": "Diagnostic Summary Card ng CropLens",
  "rx.subtitle": "Field Diagnosis Summary at Action Plan ng QCU Urban Farming",
  "rx.printButton": "I-print / I-save as PDF",
  "rx.confidenceScore": "Antas ng Confidence",
  "rx.mostLikelyCondition": "Posibleng Resulta",
  "rx.primaryDiagnosis": "Pangunahing Diagnosis",
  "rx.confidenceBandHigh": "Mataas ang Confidence",
  "rx.confidenceBandModerate": "Katamtaman ang Confidence",
  "rx.confidenceBandLow": "Mababa ang Confidence",
  "rx.confidenceGuidanceHigh": "Malinaw na match sa reference profile.",
  "rx.confidenceGuidanceModerate": "Subukang kumuha ulit ng photo sa mas maliwanag na ilaw para sa mas malinaw na resulta.",
  "rx.confidenceGuidanceLow": "Mababa ang confidence — kumuha ulit ng photo o magtanong sa municipal agriculturist.",
  "rx.provenanceSpecimen": "Nakita sa dahon mo · AI estimate",
  "rx.provenanceStandard": "Karaniwang sintomas ng sakit · Curated reference",
  "rx.modelVerifier": "Paliwanag ng Cloud Verifier",
  "rx.notes": "Gabay lang sa desisyon ang CropLens, hindi garantisadong diagnosis o lunas.",
  "rx.standardAdvisory": "Standard guide",
  "rx.specimenAdvisory": "Specimen Advisory (Sariling Dahon)",
  "rx.cloudVerified": "Na-check ng Cloud Verifier",
  "rx.cloudVerifierReviewed": "Na-check ng Cloud Verifier",
  "rx.foliarSeverityLabel": "Lala ng Damage sa Dahon",
  "rx.diseaseStageLabel": "Stage ng Sakit",
  "rx.lesionDistributionHeading": "Kalat ng Spots",
  "rx.cropSpeciesLabel": "Uri ng Tanim",
  "rx.advisorySourceLabel": "Pinagmulan ng Guide",
  "rx.clinicalDescription": "Detalye ng Kondisyon",
  "rx.fieldPlotLabel": "Lokasyon ng Taniman",
  "rx.foliarSampleImage": "Photo ng Dahon",
  "rx.inspectorSignOff": "Field Record at Check ng Agronomist",
  "rx.signatureLine": "Pirma ng Agronomist / Field Inspector",
  "rx.signatureRole": "Awtorisadong Field Inspector / Extension Agronomist",
  "rx.dateSealLine": "Petsa at Selyo",
  "rx.dateSealRole": "QCU Urban Agriculture Center Seal at Petsa",
  "rx.advisoryGenerating": "Gine-generate ang guide...",
  "rx.severityLabel": "Lala ng Damage:",
  "rx.leafBladeAffected": "% ng dahon (visual estimate)",
  "rx.stageLabel": "Stage ng Sakit:",
  "rx.lesionDistributionLabel": "Kalat ng spots:",
  "rx.stageEarly": "Maaga pa",
  "rx.stageMid": "Katamtaman",
  "rx.stageLate": "Malala na",
  "rx.demoSpecimen": "Halimbawang Dahon",
  "rx.guestHintBody": "Curated reference pa lang ang nakikita mo para sa sakit na ito. Mag-sign in para ma-check ng AI ang mismong dahon mo.",
  "rx.guestSignInCta": "Mag-sign in",
  "rx.scanAnotherLeaf": "Mag-scan ng Ibang Dahon",
  "rx.generatingSpecimenAdvisory": "Gine-generate ang Specimen Advisory...",
  "rx.leafSpecimenLabel": "Sample ng Dahon",
  "rx.filipinoNameLabel": "Pangalang Filipino:",
  // Botanical condition vernacular titles (Everyday Taglish)
  "condition.Aphids": "Aphids sa Talong (Kuto sa Halaman)",
  "condition.Cercospora Leaf Spot": "Cercospora Leaf Spot sa Talong",
  "condition.Flea Beetles": "Flea Beetles sa Talong (Butas-butas na Dahon)",
  "condition.Fresh Eggplant Leaf": "Healthy na Dahon ng Talong",
  "condition.Leaf Wilt": "Bacterial Wilt sa Talong",
  "condition.Phytophthora Blight": "Phytophthora Blight sa Talong",
  "condition.Powdery Mildew": "Powdery Mildew sa Talong (Puting Amag)",
  "condition.Tobacco Mosaic Virus": "Tobacco Mosaic Virus sa Talong (TMV)",
  "condition.Alternaria Leaf Spot": "Alternaria Leaf Spot sa Okra",
  "condition.Downy Mildew": "Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)",
  "condition.Healthy": "Healthy na Dahon",
  "condition.Leaf Curly Virus": "Leaf Curl Virus sa Okra (Kulot na Dahon)",
  "condition.Phyllosticta Leaf Spot": "Phyllosticta Leaf Spot sa Okra",
  "condition.Bacterial Spot": "Bacterial Spot sa Kamatis",
  "condition.Early Blight": "Early Blight sa Kamatis",
  "condition.Late Blight": "Late Blight sa Kamatis",
  "condition.Leaf Mold": "Leaf Mold sa Kamatis",
  "condition.Mosaic Virus": "Tomato Mosaic Virus sa Kamatis (ToMV)",
  "condition.Septoria Leaf Spot": "Septoria Leaf Spot sa Kamatis",
  "condition.Spider Mites": "Spider Mites sa Kamatis",
  "condition.Target Spot": "Target Spot sa Kamatis",
  "condition.Yellow Leaf Curl Virus": "Yellow Leaf Curl Virus sa Kamatis (TYLCV)",
  "condition.Out of Distribution / Non-Target Foliage": "Hindi Ma-recognize ang Dahon",
  // Normalized snake_case botanical keys
  "condition.aphids": "Aphids sa Talong (Kuto sa Halaman)",
  "condition.cercospora_leaf_spot": "Cercospora Leaf Spot sa Talong",
  "condition.flea_beetles": "Flea Beetles sa Talong (Butas-butas na Dahon)",
  "condition.fresh_eggplant_leaf": "Healthy na Dahon ng Talong",
  "condition.leaf_wilt": "Bacterial Wilt sa Talong",
  "condition.phytophthora_blight": "Phytophthora Blight sa Talong",
  "condition.powdery_mildew": "Powdery Mildew sa Talong (Puting Amag)",
  "condition.tobacco_mosaic_virus": "Tobacco Mosaic Virus sa Talong (TMV)",
  "condition.alternaria_leaf_spot": "Alternaria Leaf Spot sa Okra",
  "condition.downy_mildew": "Downy Mildew sa Okra (Amag sa Ilalim ng Dahon)",
  "condition.healthy": "Healthy na Dahon",
  "condition.leaf_curly_virus": "Leaf Curl Virus sa Okra (Kulot na Dahon)",
  "condition.phyllosticta_leaf_spot": "Phyllosticta Leaf Spot sa Okra",
  "condition.bacterial_spot": "Bacterial Spot sa Kamatis",
  "condition.early_blight": "Early Blight sa Kamatis",
  "condition.late_blight": "Late Blight sa Kamatis",
  "condition.leaf_mold": "Leaf Mold sa Kamatis",
  "condition.mosaic_virus": "Tomato Mosaic Virus sa Kamatis (ToMV)",
  "condition.septoria_leaf_spot": "Septoria Leaf Spot sa Kamatis",
  "condition.spider_mites": "Spider Mites sa Kamatis",
  "condition.target_spot": "Target Spot sa Kamatis",
  "condition.yellow_leaf_curl_virus": "Yellow Leaf Curl Virus sa Kamatis (TYLCV)",
  "condition.ood": "Hindi Ma-recognize ang Dahon",
  // Philippine Sources section (ADR-0035)
  "sources.title": "Mga Sanggunian",
  "sources.attribution": "Base sa mga opisyal na gabay ng DA, FPA, DOST-PCAARRD, at mga state university sa Pilipinas.",
  "sources.referenceBasis": "Mga Pinagbatayang Source",
  "sources.curatedReferences": "Mga curated na source",
  "sources.countSingular": "Isang source",
  "sources.countPlural": "{count\u007D na source",
  "sources.provenanceSpecimen": "AI-generated mula sa curated corpus",
  "sources.provenanceSpecimenLive": "Base sa mga opisyal na dokumentong pang-agrikultura ng Pilipinas",
  "sources.provenanceStandard": "Pinagbasehang curated reference",
  "sources.excerptPage": "pahina {page\u007D",
  "sources.jumpToSourceAria": "Pumunta sa source {index\u007D: {title\u007D",
  "sources.tierPhilippine": "Opisyal na Source sa Pilipinas",
  "sources.kindGovernment": "Ahensya ng Gobyerno",
  "sources.kindExtension": "Gabay sa Pagsasaka",
  "sources.kindAcademic": "Unibersidad sa Pilipinas",
  "sources.kindJournal": "Journal sa Pilipinas",
  "sources.kindCompendium": "Kompendyum sa Pilipinas",
  "sources.noReferences": "Wala pang naka-attach na source para sa kondisyong ito.",
  // Common UI labels
  "common.language": "Wika",
  "common.english": "Ingles",
  "common.filipino": "Filipino",
  "common.loading": "Naglo-load...",
  "common.analyzing": "Ini-scan ang dahon...",
  "common.retry": "I-scan Ulit",
  "common.close": "Isara",
  "common.cancel": "I-cancel",
  "common.online": "Online",
  // Backend degradation and offline recovery
  "error.backendUnavailableTitle": "Offline o Hindi Ma-reach ang Scanner",
  "error.backendUnavailableDesc": "Offline pa o nagbu-boot up pa ang backend. I-try na lang muna ang verified sample leaf.",
  "error.backendTimeoutTitle": "Nagbu-boot up pa ang Scanner",
  "error.backendTimeoutDesc": "Nag-timeout ang scanner habang nagsa-start. I-try na lang muna ang verified sample leaf.",
  "error.loadDemoFallback": "I-try ang Sample Leaf",
  "error.analyzerOfflineTitle": "Offline Ngayon ang Leaf Analyzer Server",
  "error.analyzerOfflineDesc": "Hindi muna magagamit ang live leaf scan habang naka-off ang campus server. Pwedeng i-try ang sample leaf o tingnan ang Guide habang naghihintay.",
  "error.checkConnection": "I-check Ulit",
  "error.checkingConnection": "Chine-check...",
  // ArcMargin Angular Separation Meter & Telemetry (Ticket #27)
  "telemetry.arcmarginTitle": "ArcMargin Separation (Δθ)",
  "telemetry.arcmarginSubtitle": "Layo ng top 1 at top 2 disease clusters sa hypersphere para makita kung malinaw ang pagitan.",
  "telemetry.radians": "Radians Unit",
  "telemetry.degrees": "Degrees (°)",
  "telemetry.tierHigh": "Malinaw ang Pagitan",
  "telemetry.tierModerate": "Katamtaman ang Pagitan",
  "telemetry.tierBorderline": "Alanganin ang Pagitan",
  "telemetry.descHigh": "Malinaw na magkahiwalay ang disease cluster (>0.25 rad). Sure ang boundary ng diagnosis.",
  "telemetry.descModerate": "Clear ang diagnosis pero may magkaparehong symptoms sa ibang sakit (0.15–0.25 rad).",
  "telemetry.descBorderline": "Sobrang magkahawig (<0.15 rad). Mas mabuting i-check sa lab o microscope.",
  "telemetry.formulaLabel": "Geodesic Formula: Δθ = arccos(cosine_sim)",
  "telemetry.hypersphereSpace": "Projection sa Unit Hypersphere",
  "telemetry.confidenceArc": "Confidence Arc ng Resulta",
  "telemetry.differentialTitle": "Top 3 Confidence Breakdown",
  "telemetry.differentialSubtitle": "Calibrated probabilities kasama ang scientific name at pangalang Filipino.",
  "telemetry.primaryCandidate": "Pangunahing Diagnosis",
  "telemetry.differentialCandidate": "Ibang Posibleng Sakit",
  "telemetry.evaluatedCount": "candidates na na-check",
  "telemetry.selectToInspect": "I-tap ang candidate para makita ang care guide",
  // Botanical Physical Symptom Profile (ADR-0024)
  "matrix.title": "Mga Sintomas sa Dahon",
  "matrix.subtitle": "Mga nakikitang sintomas at itsura ng spots sa dahon.",
  "matrix.feature": "Sintomas sa Dahon",
  "matrix.observationHeader": "Nakita o Reference na Katangian",
  "matrix.provenanceSpecimen": "Nakita sa dahon mo · AI estimate",
  "matrix.provenanceStandard": "Karaniwang sintomas ng sakit · Curated reference",
  "matrix.notPresentPrefix": "Wala sa dahong ito:",
  "matrix.noObservedTraits": "Walang naka-record na sintomas para sa profile na ito.",
  "matrix.spotDiameter": "Laki at Hugis ng Spots",
  "matrix.spotDiameterDesc": "Laki at hugis ng mga spots sa dahon",
  "matrix.chloroticHalo": "Dilaw na Gilid",
  "matrix.chloroticHaloDesc": "Dilaw na bilog sa paligid ng tuyong spots",
  "matrix.concentricRings": "Parang Target na Guhit",
  "matrix.concentricRingsDesc": "Parang target na bilog-bilog na guhit sa loob ng spots",
  "matrix.sporulation": "Amag o Itim na Tuldok",
  "matrix.sporulationDesc": "Nakikitang amag, maliliit na itim na tuldok, o malagkit na patak ng bacteria",
  "matrix.leafTexture": "Texture ng Dahon",
  "matrix.leafTextureDesc": "Itsura at hipo ng dahon (basa, makunat, nakaumbok, o tuyot na parang papel)",
  // History page
  "history.archiveEyebrow": "Mga Naka-save na Scan",
  "history.title": "History ng Pag-scan",
  "history.subtitle": "Balikan ang mga na-scan na dahon, detalye ng sakit, at mga pwedeng gawin sa pag-aalaga.",
  "history.filterCrop": "Piliin ang Tanim",
  "history.allCrops": "Lahat ng Tanim",
  "history.allCropsSub": "Lahat ng Taniman",
  "history.tomato": "Kamatis",
  "history.eggplant": "Talong",
  "history.okra": "Okra",
  "history.emptyTitle": "Wala Pang Naka-save na Scan",
  "history.emptyDesc": "Wala ka pang na-scan na dahon. I-tap sa ibaba para mag-scan ng unang dahon.",
  "history.emptyFiltered": "Walang naka-save na scan para sa napiling tanim.",
  "history.newScan": "Mag-scan ng Dahon",
  "history.myProfile": "Profile Ko",
  "history.inspect": "Tingnan ang Detalye",
  "history.details": "Detalye",
  "history.delete": "I-archive ang Scan",
  "history.deleteConfirm": "I-archive ba ang scan na ito mula sa history mo? Mananatiling naka-save ang photo ng dahon at campus record.",
  "history.loading": "Nilo-load ang mga naka-save na scan...",
  "history.cloudVerified": "Na-check ng Cloud Verifier",
  "history.edgeResolved": "DINOv3 sa Device",
  "history.zoomImage": "I-zoom ang Photo",
  "history.zoomIn": "I-zoom 2x",
  "history.zoomOut": "Ibalik sa 1x",
  "history.highResPreview": "Photo ng Dahon",
  "history.confidenceMeter": "Antas ng Confidence",
  "history.verifierRationale": "Paliwanag ng Cloud Verifier",
  "history.phasedIpmSummary": "Mga Pwedeng Gawin",
  "history.noRationale": "Malinaw ang resulta ng local model; hindi na kinailangan i-escalate.",
  "history.recordsCount": "naka-save na scan",
  "history.guestCalloutTitle": "Mag-sign in para ma-save ang mga Scan",
  "history.guestCalloutBody": "Pansamantala lang ang mga guest scan sa /scan at mawawala pagkatapos ng session mo. Naka-save ang mga Diagnostic Scan Record sa bawat naka-sign in na Urban Farmer account.",
  "history.guestSignInCta": "Mag-sign In",
  "history.guestScanCta": "Mag-scan ng Dahon",
  "history.oodBadge": "Hindi Ma-recognize (OOD)",
  "history.zoomBadge2x": "2x na Zoom",
  "history.zoomBadge1x": "1x na Fit",
  // Leaf Disease & Pest Guide (/classes)
  "classes.eyebrow": "QCU Urban Farming Guide • 24 Kondisyon ng Halaman",
  "classes.title": "Gabay sa Sakit at Peste sa Dahon",
  "classes.subtitle": "Tingnan ang lahat ng 24 sakit sa dahon, peste, at healthy na dahon sa Kamatis, Talong, at Okra — may totoong photo, mga sintomas sa dahon, at 3-step na pag-aalaga.",
  "classes.searchPlaceholder": "Maghanap ng sakit, peste, Filipino, o tanim...",
  "classes.allCrops": "Lahat ng Tanim",
  "classes.allCategories": "Lahat ng Uri",
  "classes.categoryFungal": "Fungal (Amag)",
  "classes.categoryViralPests": "Virus at Peste",
  "classes.categoryBacterial": "Bacteria",
  "classes.categoryHealthy": "Healthy na Dahon",
  "classes.showingCount": "{shown\u007D sa {total\u007D na kondisyon",
  "classes.reset": "I-reset",
  "classes.emptyTitle": "Walang nakitang tugmang kondisyon",
  "classes.emptyDesc": "I-clear ang search o palitan ang filter ng tanim at uri para makita ang lahat ng 24 kondisyon.",
  "classes.showAll": "Ipakita ang Lahat ng 24 Kondisyon",
  "classes.inspectCta": "Tingnan ang Sintomas at Pag-aalaga",
  "classes.dispatchTitle": "May hawak kang dahon mula sa taniman?",
  "classes.dispatchDesc": "Buksan ang leaf scanner para kuhanan o i-upload ang photo ng dahon at makakuha ng 3-step na care guide.",
  "classes.scanCropCta": "I-scan ang Dahon ng {crop\u007D →",
  "classes.prev": "Bumalik",
  "classes.next": "Susunod",
  "classes.overviewHeading": "Tungkol sa Sakit o Peste",
  "classes.allowlistHeading": "Mga Pinapayagang Active Ingredients (DA / FPA)",
  "classes.noChemicalAllowlist": "Hindi kailangan ng chemical pesticide o fungicide para sa kondisyong ito.",
  "classes.fpaReviewed": "Na-review ng FPA",
  "classes.toggleHint": "Palitan ang detalye at care steps sa English o Filipino",
  "classes.spotSizeLabel": "Laki ng Spots:",
  "classes.leafTextureLabel": "Texture ng Dahon:",
  "classes.zoomStatus2x": "2x na Zoom",
  "classes.zoomStatus1x": "1x na Fit",
  "dock.mobileSheetTitle": "Mga Resulta ng Scan at Care Guide",
  "dock.viewOutcomes": "Tingnan ang Resulta ng Scan",
  "dock.closeSheet": "Isara ang Results Sheet",
  // Leaf Specimen Preview (ADR 0024)
  "specimen.title": "Sample ng Dahon sa Taniman",
  "specimen.verified": "Nakuha na",
  "specimen.inspectAria": "I-tap o i-click para buksan at i-zoom ang photo ng dahon",
  "specimen.inspectAffordance": "I-zoom at Tingnan ang Spots",
  "specimen.foliarSpecimen": "Dahon ng Tanim",
  "specimen.fieldSpecimen": "Kuha sa Taniman",
  "specimen.lightboxTitle": "Malapitang Pag-check ng Spots",
  "specimen.lightboxDesc": "Tingnan nang malapitan ang mga spots, dilaw na gilid, at tuyong bahagi sa totoong dahon.",
  "specimen.zoomLevel": "Laki ng Zoom",
  "specimen.zoomOut": "I-zoom Out",
  "specimen.reset": "I-reset",
  "specimen.resetZoom": "I-reset ang Zoom",
  "specimen.zoomIn": "I-zoom In",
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
 * Retrieve botanical vernacular title based on condition name, selected language, and optional crop.
 * Checks (crop, condition) via unified taxonomy first when crop is provided so shared condition
 * names (e.g. Cercospora Leaf Spot, Healthy) never collide across crops.
 */
export function getVernacularTitle(
  condition: string,
  lang: Language = "fil",
  crop?: string | null
): string {
  if (isOodCondition(condition)) {
    return getTaxonomyVernacularTitle(condition, lang, crop);
  }

  const hasExplicitCrop =
    typeof crop === "string" &&
    crop.trim().length > 0 &&
    !isAutoCropAlias(crop) &&
    crop.trim().toLowerCase() !== "unknown";

  if (hasExplicitCrop) {
    const taxon = getTaxon(crop, condition);
    if (taxon) {
      return lang === "fil" ? taxon.condition_fil : taxon.condition_en;
    }
    return condition;
  }

  // Resolve via corpus-backed taxonomy first when crop is omitted
  const taxon = getTaxon(crop, condition);
  if (taxon) {
    return lang === "fil" ? taxon.condition_fil : taxon.condition_en;
  }

  // Legacy/non-corpus fallback to scoped dictionaries only when not in taxonomy.ts
  const conditionKey = `condition.${condition}` as TranslationKey;
  if (lang === "fil" && fil[conditionKey]) {
    return fil[conditionKey]!;
  }
  if (conditionKey in en) {
    return (en as Record<string, string>)[conditionKey];
  }

  return getTaxonomyVernacularTitle(condition, lang);
}


/**
 * Retrieve scientific binomial taxon name for a recognized condition (and optional crop).
 */
export function getScientificName(condition: string, crop?: string | null): string {
  return getTaxonomyScientificName(condition, crop);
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
  if (lang === "fil" && cropFil && cropFil.trim().length > 0) {
    return cropFil;
  }
  const canonical = normalizeCropName(crop);
  if (canonical) {
    return lang === "fil" ? CROP_FIL_NAMES[canonical] : canonical;
  }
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

export interface SpecimenIntegrityCopy {
  reasonCode: RejectionReason;
  badge: string;
  title: string;
  subtitle: string;
  statusLabel: string;
  reason: string;
  advice: string;
}

/**
 * Retrieve localized Specimen Integrity Rejection copy for a canonical `rejection_reason`
 * code, or `null` when absent/unrecognized so callers can fall back to generic OOD copy.
 */
export function getSpecimenIntegrityCopy(
  rejectionReason: string | null | undefined,
  lang: Language = "en"
): SpecimenIntegrityCopy | null {
  const reasonCode = normalizeRejectionReason(rejectionReason);
  if (!reasonCode) {
    return null;
  }

  return {
    reasonCode,
    badge: translate(`integrity.${reasonCode}.badge`, lang),
    title: translate(`integrity.${reasonCode}.title`, lang),
    subtitle: translate("integrity.subtitle", lang),
    statusLabel: translate("integrity.statusLabel", lang),
    reason: translate(`integrity.${reasonCode}.reason`, lang),
    advice: translate(`integrity.${reasonCode}.advice`, lang),
  };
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
